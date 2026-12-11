import { VistaPreguntasCalificacion } from "@/features/cx/VistaPreguntasCalificacion";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, RefreshCw } from "lucide-react";
import { useParams } from "react-router-dom";

import { BarraAccionesMovil } from "@/shared/ui/BotonAccion";
import { BotonPrincipal, BotonSecundario, Panel, ParticipanteLayout } from "@/features/participacion/ParticipanteLayout";
import { Cargando } from "@/features/participacion/Estados";
import { Illustration } from "@/shared/ui/illustration/Illustration";
import { IllustrationSurface } from "@/shared/ui/illustration/IllustrationSurface";
import { Caja } from "@/shared/ui/Caja";
import { Casilla } from "@/shared/ui/Casilla";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { POLITICA_TRATAMIENTO_DATOS_URL } from "@/lib/enlacesInstitucionales";
import {
  abrirCalificacion,
  enviarCalificacion,
  errorCalificacion,
  type ContactoCalificacion,
  type FormularioCalificacion,
} from "@/services/cxPublicoService";

type Fase = "cargando" | "lista" | "enviando" | "confirmada" | "no_disponible" | "error" | "caducada";

const SIN_DATOS = { nombre: "", correo: "", telefono: "" };

export default function CalificacionPublicaPage() {
  const { token = "" } = useParams<{ token: string }>();
  const [fase, setFase] = useState<Fase>("cargando");
  const [formulario, setFormulario] = useState<FormularioCalificacion | null>(null);
  const [comentario, setComentario] = useState("");
  const [indice, setIndice] = useState(0);
  const [respuestas, setRespuestas] = useState<Record<string, number>>({});
  const [errorPregunta, setErrorPregunta] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState(false);
  // El paso de contacto va DESPUÉS de la última pregunta: la calificación es
  // lo que se vino a dar. Si la versión pide contacto, este paso es requerido.
  const [enContacto, setEnContacto] = useState(false);
  const [datos, setDatos] = useState(SIN_DATOS);
  // Arranca en falso y sin premarcar: el consentimiento se otorga, no se
  // hereda de un valor por defecto.
  const [consiente, setConsiente] = useState(false);
  const [errorContacto, setErrorContacto] = useState("");
  const intento = useRef<{ huella: string; clave: string } | null>(null);
  const avanceAutomatico = useRef<number | null>(null);
  const tiempoTransicion = useRef<number | null>(null);
  const seleccionConFlechas = useRef(false);
  const tituloPregunta = useRef<HTMLLegendElement>(null);
  const [transicionPregunta, setTransicionPregunta] = useState(false);

  function cancelarAvanceAutomatico() {
    if (avanceAutomatico.current !== null) {
      window.clearTimeout(avanceAutomatico.current);
      avanceAutomatico.current = null;
    }
  }

  function cambiarPregunta(siguiente: number) {
    cancelarAvanceAutomatico();
    if (tiempoTransicion.current !== null) window.clearTimeout(tiempoTransicion.current);
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setIndice(siguiente); setTransicionPregunta(false); return;
    }
    setTransicionPregunta(true);
    tiempoTransicion.current = window.setTimeout(() => {
      setIndice(siguiente);
      tiempoTransicion.current = window.setTimeout(() => {
        tiempoTransicion.current = null;
        setTransicionPregunta(false);
      }, 30);
    }, 150);
  }

  useEffect(() => () => {
    cancelarAvanceAutomatico();
    if (tiempoTransicion.current !== null) window.clearTimeout(tiempoTransicion.current);
  }, []);
  useEffect(() => { tituloPregunta.current?.focus(); }, [indice]);

  const cargar = useCallback(async (signal?: AbortSignal) => {
    setFase("cargando");
    setFormulario(null);
    setErrorEnvio(false);
    try {
      const datos = await abrirCalificacion(token, signal);
      if (signal?.aborted) return;
      if (!datos.preguntas.length) {
        setFase("no_disponible");
        return;
      }
      setFormulario(datos);
      setIndice(0);
      setRespuestas({});
      setComentario("");
      setEnContacto(false);
      setDatos(SIN_DATOS);
      setConsiente(false);
      setErrorContacto("");
      intento.current = null;
      setFase("lista");
    } catch (error) {
      if (signal?.aborted) return;
      setFase(errorCalificacion(error).status === 404 ? "no_disponible" : "error");
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    void cargar(controller.signal);
    return () => controller.abort();
  }, [cargar]);

  const pregunta = formulario?.preguntas[indice];
  const total = (formulario?.preguntas.length ?? 0) + (formulario?.pregunta_texto ? 1 : 0);
  const enTexto = Boolean(formulario?.pregunta_texto && indice === formulario.preguntas.length);

  async function continuar() {
    if (!formulario || (!pregunta && !enTexto) || fase === "enviando") return;
    if (enTexto && Array.from(comentario).length > formulario.pregunta_texto!.max_caracteres) return;
    if (pregunta?.obligatorio && respuestas[pregunta.id] === undefined) {
      setErrorPregunta(true);
      return;
    }
    setErrorPregunta(false);
    setErrorEnvio(false);
    if (indice < total - 1) {
      cambiarPregunta(indice + 1);
      return;
    }

    // Esta versión pide contacto: hay un paso más antes de enviar.
    if (formulario.contacto) {
      setEnContacto(true);
      return;
    }
    await enviar(null);
  }

  function seleccionarRespuesta(valor: number) {
    setRespuestas((actuales) => ({ ...actuales, [pregunta!.id]: valor }));
    setErrorPregunta(false);
    setErrorEnvio(false);
    cancelarAvanceAutomatico();

    // Las flechas forman parte del patrón de teclado de un radio: permiten
    // explorar la escala antes de confirmar el paso con el botón Siguiente.
    if (seleccionConFlechas.current || indice >= total - 1) return;
    avanceAutomatico.current = window.setTimeout(() => {
      avanceAutomatico.current = null;
      cambiarPregunta(indice + 1);
    }, 420);
  }

  /** Envía según la configuración publicada: solo una versión sin contacto
   *  admite datos a null. El comentario sigue siendo opcional en ambas. */
  async function enviar(contacto: ContactoCalificacion | null) {
    if (!formulario || fase === "enviando") return;
    const valores = formulario.preguntas
      .filter((item) => respuestas[item.id] !== undefined)
      .map((item) => ({ item_id: item.id, valor: respuestas[item.id] }));
    if (!valores.length) {
      setEnContacto(false);
      setErrorPregunta(true);
      return;
    }
    // Un fallo de red conserva la clave del mismo contenido. Si la persona
    // cambia una respuesta después, ese nuevo intento recibe otra clave.
    //
    // El contacto NO entra en la huella: la clave identifica un intento de
    // calificación, y meterlo aquí haría que reenviar con el correo corregido
    // creara un envío nuevo, contando dos veces la misma opinión.
    const huella = JSON.stringify([formulario.presentacion, valores, comentario]);
    if (intento.current?.huella !== huella) intento.current = { huella, clave: crypto.randomUUID() };
    setErrorEnvio(false);
    setErrorContacto("");
    setFase("enviando");
    try {
      await enviarCalificacion(token, {
        presentacion: formulario.presentacion,
        idempotency_key: intento.current.clave,
        respuestas: valores,
        comentario: formulario.pregunta_texto ? { pregunta_id: formulario.pregunta_texto.id, texto: comentario } : null,
        contacto,
      });
      setFase("confirmada");
    } catch (error) {
      const fallo = errorCalificacion(error);
      if (fallo.motivo === "presentacion_vencida" || fallo.motivo === "autorizacion_actualizada") {
        // La autorización se republicó mientras la persona diligenciaba. No se
        // registra ninguna de las dos redacciones: hay que presentarla de nuevo.
        setFase("caducada");
      } else if (fallo.status === 404) {
        setFase("no_disponible");
      } else if ((fallo.motivo === "contacto_invalido" || fallo.motivo === "comentario_invalido") || fallo.motivo === "respuesta_invalida") {
        // Rechazos que la persona puede corregir: se queda donde está, con el
        // mensaje del servidor y sus datos intactos.
        setErrorContacto(fallo.mensaje || "Revisa los datos antes de enviar.");
        setFase("lista");
      } else {
        setErrorEnvio(true);
        setFase("lista");
      }
    }
  }

  function enviarConContacto() {
    const autorizacion = formulario?.contacto?.autorizacion;
    if (!autorizacion) return;
    if (!consiente) {
      setErrorContacto("Marca la autorización de tratamiento de datos para dejar tus datos.");
      return;
    }
    const nombre = datos.nombre.trim();
    const correo = datos.correo.trim();
    if (!nombre || !correo) {
      setErrorContacto("El nombre y el correo son obligatorios para que podamos contactarte.");
      return;
    }
    const telefono = datos.telefono.trim();
    void enviar({
      nombre,
      correo,
      // Solo viaja si esta versión lo pidió; el servidor rechaza un campo que
      // la persona no vio que se le pedía.
      telefono: formulario?.contacto?.pide_telefono && telefono ? telefono : null,
      consentimiento: true,
      texto_id_presentado: autorizacion.texto_id,
    });
  }

  if (fase === "cargando") return <ParticipanteLayout contexto="Encuesta" marcaEmpresa={formulario?.marca_empresa} ancho="compacto"><Cargando etiqueta="Preparando tu calificación…" /></ParticipanteLayout>;

  if (fase === "confirmada") return (
    <ParticipanteLayout contexto="Encuesta" marcaEmpresa={formulario?.marca_empresa} ancho="compacto" progreso={1} progresoEtiqueta="Avance de la calificación">
      <div className="flex flex-1 items-center justify-center py-10 text-center" role="status" aria-live="polite">
        <Panel className="w-full max-w-xl py-10 sm:py-14">
          <IllustrationSurface tone="positive" className="mx-auto h-44 w-44 border-0 sm:h-52 sm:w-52">
            <Illustration name="satisfactorio" size="full" className="h-full" priority />
          </IllustrationSurface>
          <h1 className="mt-5 font-rel-heading text-3xl font-black text-rel-dark">Gracias por tu calificación</h1>
          <p className="mt-3 text-rel-muted">Tu respuesta quedó registrada. Ya puedes cerrar esta ventana.</p>
        </Panel>
      </div>
    </ParticipanteLayout>
  );

  if (fase === "no_disponible" || fase === "error" || fase === "caducada") return (
    <ParticipanteLayout contexto="Encuesta" marcaEmpresa={formulario?.marca_empresa} ancho="compacto">
      <div className="flex flex-1 items-center justify-center py-10 text-center">
        <Panel className="w-full max-w-xl py-10 sm:py-14">
          <Illustration name={fase === "no_disponible" ? "link-fallido" : "alerta"} size="lg" className="mx-auto" />
          <h1 className="mt-5 font-rel-heading text-2xl font-black text-rel-dark">
            {fase === "no_disponible" ? "Esta calificación no está disponible" : fase === "caducada" ? "Actualiza el formulario" : "No pudimos abrir el formulario"}
          </h1>
          <p className="mt-3 text-rel-muted">
            {fase === "no_disponible" ? "Consulta con quien compartió el enlace." : fase === "caducada" ? "La sesión del formulario terminó. Ábrelo de nuevo para ver las preguntas vigentes." : "Revisa tu conexión e inténtalo otra vez."}
          </p>
          {fase !== "no_disponible" && <div className="mx-auto mt-7 max-w-xs"><BotonSecundario onClick={() => void cargar()}><RefreshCw className="h-5 w-5" aria-hidden="true" />Volver a abrir</BotonSecundario></div>}
        </Panel>
      </div>
    </ParticipanteLayout>
  );

  // Paso de contacto. Va aparte y no dentro del recorrido de preguntas: no es
  // una pregunta más: recoge los datos y la autorización que exige la versión.
  if (enContacto && formulario?.contacto) {
    const { pide_telefono: pideTelefono, autorizacion } = formulario.contacto;
    return (
      <ParticipanteLayout contexto="Encuesta" marcaEmpresa={formulario?.marca_empresa} ancho="compacto" progreso={1} progresoEtiqueta="Avance de la calificación">
        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col pb-5">
          <div className="mb-6 sm:mb-8">
            <p className="text-xs font-bold uppercase tracking-widest text-rel-primary">Último paso</p>
            <h1 className="mt-2 font-rel-heading text-2xl font-black text-rel-dark sm:text-3xl">Completa tus datos de contacto</h1>
            <p className="mt-2 text-sm leading-relaxed text-rel-muted">Para enviar esta calificación, la empresa solicita tu nombre, correo y autorización para tratar estos datos.</p>
          </div>

          <Panel className="p-5 sm:p-8">
            <div className="grid gap-4">
              <div>
                <label htmlFor="cx-contacto-nombre" className="block text-sm font-bold text-rel-dark">Nombre <span className="text-rel-danger" aria-label="obligatorio">*</span></label>
                <Input id="cx-contacto-nombre" type="text" autoComplete="name" maxLength={160} value={datos.nombre}
                  onChange={(e) => { setDatos((a) => ({ ...a, nombre: e.target.value })); setErrorContacto(""); }}
                  disabled={fase === "enviando"}
                  className="mt-2 min-h-12" />
              </div>
              <div>
                <label htmlFor="cx-contacto-correo" className="block text-sm font-bold text-rel-dark">Correo electrónico <span className="text-rel-danger" aria-label="obligatorio">*</span></label>
                <Input id="cx-contacto-correo" type="email" inputMode="email" autoComplete="email" maxLength={200} value={datos.correo}
                  onChange={(e) => { setDatos((a) => ({ ...a, correo: e.target.value })); setErrorContacto(""); }}
                  disabled={fase === "enviando"}
                  className="mt-2 min-h-12" />
              </div>
              {pideTelefono ? <div>
                <label htmlFor="cx-contacto-telefono" className="block text-sm font-bold text-rel-dark">Teléfono <small className="font-normal text-rel-muted">(opcional)</small></label>
                <Input id="cx-contacto-telefono" type="tel" inputMode="tel" autoComplete="tel" maxLength={40} value={datos.telefono}
                  onChange={(e) => { setDatos((a) => ({ ...a, telefono: e.target.value })); setErrorContacto(""); }}
                  disabled={fase === "enviando"}
                  className="mt-2 min-h-12" />
              </div> : null}
            </div>

            <div className="mt-6 border-t border-rel-border pt-6">
              {autorizacion.finalidad ? <p className="text-sm text-rel-dark"><strong className="font-bold">Para qué los usamos:</strong> {autorizacion.finalidad}</p> : null}
              <Casilla className="mt-4" marcada={consiente} deshabilitada={fase === "enviando"}
                alCambiar={(marcada) => { setConsiente(marcada); setErrorContacto(""); }}
                etiqueta={<>Autorizo el tratamiento de mis datos personales según la política de tratamiento de datos. <span className="text-rel-danger" aria-label="obligatorio">*</span></>} />
              <Button asChild variant="relOutline" className="mt-3 h-auto min-h-11 w-full whitespace-normal text-left">
                <a href={POLITICA_TRATAMIENTO_DATOS_URL} target="_blank" rel="noopener noreferrer">
                  Leer la política de tratamiento de datos<span className="sr-only"> (se abre en una nueva pestaña)</span>
                </a>
              </Button>
              <Caja como="details" tono="hundida" className="mt-3">
                <summary className="cursor-pointer text-sm font-semibold text-rel-primary">Leer la autorización de esta encuesta</summary>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-rel-muted">{autorizacion.contenido}</p>
              </Caja>
            </div>

            {errorContacto ? <p className="mt-5 text-sm font-semibold text-rel-danger" role="alert">{errorContacto}</p> : null}
          </Panel>

          {errorEnvio && <Caja como="p" tono="peligro" className="mt-4 text-sm text-rel-danger" role="alert">No pudimos guardar tu calificación. Inténtalo otra vez; tus respuestas siguen aquí.</Caja>}

          <BarraAccionesMovil className="lg:mt-6">
            <div className="flex flex-col gap-3">
              <BotonPrincipal onClick={enviarConContacto} disabled={fase === "enviando"}>
                {fase === "enviando" ? "Enviando…" : "Enviar con mis datos"}
                {fase !== "enviando" && <ArrowRight className="h-5 w-5" aria-hidden="true" />}
              </BotonPrincipal>
              <Button type="button" variant="relGhost" onClick={() => { setEnContacto(false); setErrorContacto(""); }} disabled={fase === "enviando"}
                className="self-center">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />Volver a mis respuestas
              </Button>
            </div>
          </BarraAccionesMovil>
        </div>
      </ParticipanteLayout>
    );
  }

  if (!formulario || (!pregunta && !enTexto)) return null;
  return <VistaPreguntasCalificacion comentario={comentario} alCambiarComentario={setComentario} formulario={formulario} indice={indice} respuestas={respuestas}
    seleccionarRespuesta={seleccionarRespuesta} continuar={continuar} anterior={() => { cancelarAvanceAutomatico(); setIndice(indice - 1); setErrorPregunta(false); }}
    errorPregunta={errorPregunta} errorEnvio={errorEnvio} errorContacto={errorContacto} enviando={fase === "enviando"}
    transicionPregunta={transicionPregunta} tituloPregunta={tituloPregunta}
    onKeyDown={evento => { seleccionConFlechas.current = evento.key.startsWith("Arrow"); }}
    onKeyUp={() => { seleccionConFlechas.current = false; }} onPointerDown={() => { seleccionConFlechas.current = false; }} />;
}
