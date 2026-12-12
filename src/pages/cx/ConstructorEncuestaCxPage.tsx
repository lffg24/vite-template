import { GrupoSeccionesPlegables, SeccionPlegable } from "@/shared/ui/SeccionPlegable";
import { useClavesEditoriales } from "@/shared/ui/useClavesEditoriales";
import { BotonVolver } from "@/shared/ui/BotonVolver";
import { VistaPreviaCalificacion } from "@/features/cx/VistaPreviaCalificacion";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { DialogoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import { EsqueletoLista, ZonaCargando } from "@/shared/ui/Esqueleto";
import { useParams } from "react-router-dom";
import { ClipboardList, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Casilla } from "@/shared/ui/Casilla";
import { PageHeader } from "@/shared/ui/PageHeader";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { Panel } from "@/shared/ui/Panel";
import { clonarVersionCx, editarEncuestaCx, obtenerEncuestaCx, publicarEncuestaCx } from "@/services/cxEncuestasService";
import type { PreguntaTextoCx, ContactoCx, EncuestaCx, ItemCx, TipoItemCx } from "@/types/cxEncuestas";
import { listarCatalogoCx } from "@/services/cxPuntosFactoresService";
import type { FactorCx } from "@/types/cxPuntosFactores";
import { Desplegable } from "@/shared/ui/Desplegable";
import { Caja } from "@/shared/ui/Caja";
import { Aviso } from "@/shared/ui/Aviso";

const inicio: ItemCx = { tipo: "CSAT", enunciado: "¿Qué tan satisfecho estás con la experiencia?", obligatorio: true };
const nombres: Record<TipoItemCx, string> = { NPS_RELACIONAL: "NPS relacional · 0 a 10", NPS_EXPERIENCIA: "NPS experiencia · 0 a 10", CSAT: "CSAT · 1 a 5", CES: "CES · 1 a 7", FACTOR: "Factor · 1 a 5" };

export default function ConstructorEncuestaCxPage() {
  const { claveDe, conservarClave } = useClavesEditoriales<ItemCx>();
  const { id } = useParams<{ id: string }>();
  const [encuesta, setEncuesta] = useState<EncuestaCx | null>(null);
  const [titulo, setTitulo] = useState("");
  const [items, setItems] = useState<ItemCx[]>([]);
  const [seccionAbierta, setSeccionAbierta] = useState<string | null>(null);
  // `null` es encuesta anónima, y es el estado en que nace cualquier encuesta.
  const [preguntaTexto, setPreguntaTexto] = useState<PreguntaTextoCx | null>(null);
  const [contacto, setContacto] = useState<ContactoCx | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [errorAccion, setErrorAccion] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [sucio, setSucio] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [revision, setRevision] = useState(0);
  const [factores, setFactores] = useState<FactorCx[]>([]);
  const [cursorFactores, setCursorFactores] = useState<string | null>(null);
  const [errorFactores, setErrorFactores] = useState("");
  const [cargandoFactores, setCargandoFactores] = useState(false);

  const cargarFactores = useCallback(async (cursor?: string | null) => {
    setCargandoFactores(true); setErrorFactores("");
    try {
      const pagina = await listarCatalogoCx<FactorCx>("factores", { activo: true, limite: 50, cursor });
      setFactores((actuales) => cursor ? [...actuales, ...pagina.items] : pagina.items);
      setCursorFactores(pagina.siguiente_cursor);
    } catch (e) { setErrorFactores((e as Error).message); }
    finally { setCargandoFactores(false); }
  }, []);
  useEffect(() => { void cargarFactores(); }, [cargarFactores]);

  const aplicar = useCallback((dato: EncuestaCx) => {
    setEncuesta(dato); setTitulo(dato.titulo); setItems(dato.borrador);
    const primera = dato.borrador[0] ?? dato.versiones[0]?.items[0];
    setSeccionAbierta(primera ? claveDe(primera) : null);
    setPreguntaTexto(dato.pregunta_texto ?? null);
    setContacto(dato.contacto); setSucio(false);
  }, []);
  useEffect(() => {
    if (!id) return;
    let vigente = true;
    setCargando(true); setError("");
    obtenerEncuestaCx(id).then((dato) => { if (vigente) aplicar(dato); })
      .catch((e: Error) => { if (vigente) setError(e.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [id, revision, aplicar]);

  function actualizar(indice: number, parcial: Partial<ItemCx>) {
    setItems((actuales) => actuales.map((item, n) => n === indice ? conservarClave(item, { ...item, ...parcial }) : item));
    setSucio(true); setMensaje("");
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (!id) return;
    setErrorAccion(""); setMensaje("");
    if (!titulo.trim() || (preguntaTexto && !preguntaTexto.enunciado.trim()) || items.some((i) => !i.enunciado.trim() || (i.tipo === "FACTOR" && !i.factor_id))) {
      setErrorAccion("Completa el título, los enunciados y el factor de cada pregunta."); return;
    }
    setOcupado(true);
    try { aplicar(await editarEncuestaCx(id, { titulo: titulo.trim(), items, contacto, pregunta_texto: preguntaTexto })); setMensaje("Borrador guardado."); }
    catch (error) { setErrorAccion((error as Error).message); }
    finally { setOcupado(false); }
  }

  async function clonar() {
    if (!id) return;
    setOcupado(true); setErrorAccion(""); setMensaje("");
    try { aplicar(await clonarVersionCx(id)); setMensaje("Borrador creado desde la última versión. Puedes editarlo sin alterar la versión publicada."); }
    catch (error) { setErrorAccion((error as Error).message); }
    finally { setOcupado(false); }
  }

  async function publicar() {
    if (!id) return;
    setOcupado(true); setErrorAccion(""); setMensaje("");
    try { aplicar(await publicarEncuestaCx(id)); setMensaje("Nueva versión publicada. Las versiones anteriores conservan sus preguntas y respuestas."); setConfirmar(false); }
    catch (error) { setErrorAccion((error as Error).message); setConfirmar(false); }
    finally { setOcupado(false); }
  }

  const volver = <BotonVolver a="/cx/encuestas">Volver a encuestas</BotonVolver>;

  if (cargando)
    return (
      <div className="space-y-5">
        {volver}
        <ZonaCargando cargando etiqueta="Cargando constructor" esqueleto={<EsqueletoLista fichas={4} className="p-6" />}>
          <span />
        </ZonaCargando>
      </div>
    );
  if (error || !encuesta) return <div className="space-y-5">{volver}<div role="alert" className="p-6 text-rel-danger">{error || "Encuesta no disponible."}<Button variant="relOutline" className="ml-3" onClick={() => setRevision((n) => n + 1)}>Reintentar</Button></div></div>;

  const principalValido = items.length > 0 && items[0].tipo !== "FACTOR" && items[0].obligatorio;
  const publicable = (!preguntaTexto || Boolean(preguntaTexto.enunciado.trim())) && !sucio && principalValido && items.every((i) => i.enunciado.trim() && (i.tipo !== "FACTOR" || i.factor_id)) && !ocupado;
  const ultima = encuesta.versiones[0];
  const vistaPublicada = items.length === 0 && !sucio ? ultima : undefined;
  const itemsVistaPrevia = vistaPublicada?.items ?? items;
  const textoVistaPrevia = vistaPublicada ? vistaPublicada.pregunta_texto : preguntaTexto;
  const contactoVistaPrevia = vistaPublicada ? vistaPublicada.contacto : contacto;

  return <div className="space-y-5">
    {volver}
    <PageHeader antetitulo={`Encuesta · ${encuesta.codigo}`} titulo="Constructor de encuesta" descripcion="Define una medición corta, guarda el borrador y publica una versión verificable." icono={ClipboardList} />
    {mensaje ? <Caja role="status" como="p" tono="hundida" className="text-rel-dark">{mensaje}</Caja> : null}
    {errorAccion ? <p role="alert" className="rounded-rel-card border border-rel-danger p-4 text-rel-danger">{errorAccion}</p> : null}
    <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(17rem,0.75fr)]">
      <GrupoSeccionesPlegables valor={seccionAbierta} alCambiar={setSeccionAbierta}>
      <form onSubmit={guardar} className="min-w-0 space-y-5">
        <Panel titulo={vistaPublicada ? "Última versión publicada" : "Borrador editable"}>
          <div><Label htmlFor="cx-titulo-editor">Título *</Label><Input id="cx-titulo-editor" value={titulo} maxLength={200} disabled={ocupado || Boolean(vistaPublicada)} onChange={(e) => { setTitulo(e.target.value); setSucio(true); }} /></div>
          {vistaPublicada ? <Aviso tono="info" className="mt-5" titulo={`La versión ${vistaPublicada.numero} está publicada`}
            acciones={<Button type="button" variant="rel" disabled={ocupado} onClick={() => void clonar()}>Crear versión {vistaPublicada.numero + 1} desde la última</Button>}>
            Consulta sus {vistaPublicada.items.length} preguntas y su configuración. Para editar, crea un nuevo borrador.
          </Aviso> : items.length === 0 ? <EstadoVacio escena="cxSurveyDesign" className="mt-5" titulo="El borrador está vacío"
            descripcion="Empieza por el indicador principal; los factores se añaden después, hasta once."
            accion={<Button type="button" variant="relOutline" disabled={ocupado} onClick={() => { setItems([inicio]); setSeccionAbierta(claveDe(inicio)); setSucio(true); }}>Agregar indicador principal</Button>} /> : null}
          <ol className="mt-5 space-y-4">{itemsVistaPrevia.map((item, indice) => <li key={claveDe(item)}><SeccionPlegable idGrupo={claveDe(item)} titulo={indice === 0 ? "Indicador principal" : `Factor ${indice}`} descripcion={item.enunciado || "Escribe la pregunta"} accion={indice > 0 && !vistaPublicada ? <Button type="button" variant="relOutline" size="sm" disabled={ocupado} aria-label={`Quitar factor ${indice}`} onClick={() => { setItems((actuales) => actuales.filter((_, n) => n !== indice)); setSucio(true); }}><Trash2 className="h-4 w-4" aria-hidden="true" /></Button> : undefined}>{vistaPublicada ? <dl className="space-y-3 text-sm"><div><dt className="text-rel-muted">Escala</dt><dd className="font-semibold text-rel-dark">{nombres[item.tipo]}</dd></div><div><dt className="text-rel-muted">Pregunta</dt><dd className="break-words text-rel-dark">{item.enunciado}</dd></div><div><dt className="text-rel-muted">Respuesta</dt><dd className="text-rel-dark">{item.obligatorio ? "Obligatoria" : "Opcional"}</dd></div></dl> : <div className="grid gap-3"><div><Label htmlFor={`tipo-${indice}`}>Escala</Label><Desplegable id={`tipo-${indice}`} value={item.tipo} disabled={ocupado || indice > 0} onChange={(e) => actualizar(indice, { tipo: e.target.value as TipoItemCx })}>{indice === 0 ? Object.entries(nombres).filter(([tipo]) => tipo !== "FACTOR").map(([tipo, nombre]) => <option key={tipo} value={tipo}>{nombre}</option>) : <option value="FACTOR">{nombres.FACTOR}</option>}</Desplegable></div>{indice > 0 ? <div><Label htmlFor={`factor-${indice}`}>Factor del catálogo *</Label><Desplegable id={`factor-${indice}`} value={item.factor_id || ""} disabled={ocupado || cargandoFactores} onChange={(e) => actualizar(indice, { factor_id: e.target.value || null })}><option value="">Selecciona un factor</option>{item.factor_id && !factores.some((factor) => factor.id === item.factor_id) ? <option value={item.factor_id}>Factor de una versión anterior</option> : null}{factores.map((factor) => <option key={factor.id} value={factor.id}>{factor.nombre}</option>)}</Desplegable>{errorFactores ? <p role="alert" className="mt-1 text-sm text-rel-danger">{errorFactores}</p> : null}{cursorFactores ? <Button type="button" variant="relGhost" size="sm" disabled={cargandoFactores} onClick={() => void cargarFactores(cursorFactores)}>Cargar más factores</Button> : null}</div> : null}<div><Label htmlFor={`enunciado-${indice}`}>Pregunta *</Label><Input id={`enunciado-${indice}`} value={item.enunciado} maxLength={500} disabled={ocupado} onChange={(e) => actualizar(indice, { enunciado: e.target.value })} /></div><Casilla marcada={item.obligatorio} deshabilitada={ocupado || indice === 0} alCambiar={(obligatorio) => actualizar(indice, { obligatorio })} etiqueta={`Respuesta obligatoria${indice === 0 ? " para el indicador" : ""}`} /></div>}</SeccionPlegable></li>)}</ol>
          <div className="mt-5 flex flex-wrap gap-2">{items.length > 0 && items.length < 12 ? <Button type="button" variant="relOutline" disabled={ocupado} onClick={() => { const nuevo: ItemCx = { tipo: "FACTOR", enunciado: "", obligatorio: false }; setItems((actuales) => [...actuales, nuevo]); setSeccionAbierta(claveDe(nuevo)); setSucio(true); }}><Plus className="mr-2 h-4 w-4" aria-hidden="true" />Agregar factor</Button> : null}</div>
        </Panel>
        {vistaPublicada ? <Panel titulo="Configuración de la versión"><dl className="space-y-4 text-sm">
          <div><dt className="font-semibold text-rel-dark">Comentario opcional</dt><dd className="mt-1 break-words text-rel-muted">{textoVistaPrevia?.enunciado || "Sin pregunta abierta"}</dd></div>
          <div><dt className="font-semibold text-rel-dark">Datos de contacto</dt><dd className="mt-1 text-rel-muted">{contactoVistaPrevia ? `Nombre y correo requeridos con consentimiento${contactoVistaPrevia.pide_telefono ? "; teléfono opcional" : ""}.` : "Encuesta anónima"}</dd></div>
        </dl></Panel> : <><SeccionPlegable idGrupo="texto-libre" titulo="Pregunta abierta opcional" descripcion={preguntaTexto ? "Comentario al final de las calificaciones" : "Sin comentario"}>
          <Casilla marcada={preguntaTexto !== null} deshabilitada={ocupado} etiqueta="Permitir un comentario al final"
            alCambiar={marcada => { setPreguntaTexto(marcada ? { enunciado: "¿Qué influyó más en tu calificación?" } : null); setSucio(true); }} />
          {preguntaTexto && <div className="mt-4 space-y-3">
            <Label htmlFor="cx-pregunta-texto">Enunciado de la pregunta abierta</Label>
            <Input id="cx-pregunta-texto" required maxLength={500} value={preguntaTexto.enunciado} disabled={ocupado}
              onChange={e => { setPreguntaTexto({ enunciado: e.target.value }); setSucio(true); }} />
            <p className="text-sm text-rel-muted">Siempre opcional, hasta 1.000 caracteres. La retención debe estar configurada en el servidor antes de publicar. El comentario puede contener datos personales aunque no se pida contacto.</p>
          </div>}
        </SeccionPlegable>
        <SeccionPlegable idGrupo="privacidad" titulo="Datos de contacto del encuestado" descripcion={contacto ? "Contacto requerido habilitado" : "Encuesta anónima"}>
          <p className="text-sm text-rel-muted">Por omisión la encuesta es anónima y no pide ningún dato personal. Activarlo convierte la medición en tratamiento de datos personales (Ley 1581 de 2012).</p>
          <Casilla className="mt-4" marcada={contacto !== null} deshabilitada={ocupado} alCambiar={(marcada) => { setContacto(marcada ? { pide_telefono: false } : null); setSucio(true); setMensaje(""); }} etiqueta="Pedir datos de contacto al final de la encuesta" descripcion="Habilitarlo exige nombre, correo y autorización para enviar la calificación, también en las versiones publicadas que ya pidan contacto. El teléfono sigue siendo opcional." />
          {contacto !== null ? <div className="mt-4 border-t border-rel-border pt-4">
            <Casilla marcada={contacto.pide_telefono} deshabilitada={ocupado} alCambiar={(marcada) => { setContacto({ pide_telefono: marcada }); setSucio(true); setMensaje(""); }} etiqueta="Pedir también el teléfono" descripcion="Opcional para quien responde; es el único campo que puede quedar en blanco." />
            <Caja como="p" tono="hundida" className="mt-4 text-sm text-rel-dark">Para publicar esta versión hace falta un texto vigente de autorización de tratamiento de datos. Si no existe, la publicación se rechaza.</Caja>
          </div> : null}
        </SeccionPlegable></>}
        <Panel><div className="flex flex-col gap-3 sm:flex-row"><Button type="submit" variant="rel" disabled={ocupado || !sucio} className="w-full sm:w-auto">{ocupado ? "Guardando…" : "Guardar borrador"}</Button><Button type="button" variant="relOutline" disabled={!publicable} onClick={() => setConfirmar(true)} className="w-full sm:w-auto">Publicar versión</Button></div><p className="mt-3 text-sm text-rel-muted">{items.length === 0 && ultima ? `La versión ${ultima.numero} publicada es inmutable; editar crea la versión ${ultima.numero + 1}.` : sucio ? "Guarda los cambios antes de publicar." : !principalValido ? "Añade un indicador principal obligatorio para publicar." : "La publicación fija las preguntas y su escala. Una edición posterior crea otra versión."}</p></Panel>
      </form>
      </GrupoSeccionesPlegables>
      <div className="min-w-0 space-y-5"><Panel titulo="Vista previa móvil">
        <p className="mb-3 text-sm text-rel-muted">{vistaPublicada ? `Versión ${vistaPublicada.numero} publicada · simulación sin registrar respuestas` : "Borrador local · simulación sin registrar respuestas"}</p>
        <VistaPreviaCalificacion preguntaTexto={textoVistaPrevia ? { ...textoVistaPrevia, id: "vista-previa-texto", max_caracteres: 1000, retencion_dias: 0 } : null} contactoHabilitado={contactoVistaPrevia !== null} titulo={titulo} preguntas={itemsVistaPrevia.map((item, indice) => ({ ...item, id: claveDe(item), orden: indice + 1 }))} />
      </Panel><Panel titulo="Historial publicado">{encuesta.versiones.length ? <ul className="space-y-3">{encuesta.versiones.map((v) => <li key={v.id} className="flex items-center justify-between gap-2 border-b border-rel-border pb-3"><span>Versión {v.numero}<small className="block text-rel-muted">{v.items.length} preguntas · {nombres[v.items[0].tipo]}</small><small className="block text-rel-muted">{v.pregunta_texto ? "Incluye comentario opcional · " : ""}{v.contacto ? `Pide contacto${v.contacto.pide_telefono ? " y teléfono" : ""}` : "Anónima"}</small></span><Badge variant="relSuccess">Publicada</Badge></li>)}</ul> : <EstadoVacio escena="ninguna" titulo="Sin versiones publicadas" descripcion="La primera publicación fija las preguntas y su escala; el enlace de campaña solo muestra versiones publicadas." />}</Panel></div>
    </div>
    <DialogoConfirmacion
      abierto={confirmar}
      alCerrar={() => setConfirmar(false)}
      tono="atencion"
      titulo="Publicar versión"
      descripcion={`Las preguntas, las escalas y la captura de contacto quedarán inmutables. Para cambiarlas después crearás una versión nueva; los QR impresos seguirán ligados al enlace de campaña. ${contacto !== null ? "Esta versión pedirá nombre y correo con autorización expresa de tratamiento de datos." : "Esta versión será anónima: no pedirá ningún dato personal."}`}
      etiquetaConfirmar="Publicar"
      etiquetaOcupado="Publicando…"
      ocupado={ocupado}
      alConfirmar={() => void publicar()}
    />
  </div>;
}
