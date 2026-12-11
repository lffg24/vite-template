// Una sola presentación de preguntas para captura pública y simulación del editor.
// Las peticiones, autorizaciones y envíos pertenecen al adaptador, nunca a esta vista.
import type { Ref, KeyboardEventHandler, PointerEventHandler } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BarraAccionesMovil } from "@/shared/ui/BotonAccion";
import { CampoTexto } from "@/shared/ui/CampoTexto";
import { POLITICA_TRATAMIENTO_DATOS_URL } from "@/lib/enlacesInstitucionales";
import { ScoreRail } from "@/shared/ui/ScoreRail";
import { FocusProgress, FocusQuestion } from "@/shared/ui/FocusExperience";
import { Caja } from "@/shared/ui/Caja";
import { Illustration } from "@/shared/ui/illustration/Illustration";
import { IllustrationSurface } from "@/shared/ui/illustration/IllustrationSurface";
import { BotonPrincipal, BotonSecundario, Panel, ParticipanteLayout } from "@/features/participacion/ParticipanteLayout";
import type { FormularioCalificacion, PreguntaCalificacion } from "@/services/cxPublicoService";

function escala(tipo: PreguntaCalificacion["tipo"]): number[] {
  if (tipo.startsWith("NPS_")) return Array.from({ length: 11 }, (_, indice) => indice);
  if (tipo === "CES") return [1, 2, 3, 4, 5, 6, 7];
  return [1, 2, 3, 4, 5];
}

function ayudaEscala(tipo: PreguntaCalificacion["tipo"]): [string, string] {
  if (tipo.startsWith("NPS_")) return ["Nada probable", "Muy probable"];
  if (tipo === "CES") return ["Muy difícil", "Muy fácil"];
  if (tipo === "FACTOR") return ["Valor mínimo", "Valor máximo"];
  return ["Muy insatisfecho", "Muy satisfecho"];
}

export function VistaPreguntasCalificacion({ formulario, indice, respuestas, seleccionarRespuesta, continuar, anterior,
  errorPregunta = false, errorEnvio = false, errorContacto = "", enviando = false, transicionPregunta = false,
  comentario = "", alCambiarComentario = () => {}, tituloPregunta, onKeyDown, onKeyUp, onPointerDown, contactoHabilitado = Boolean(formulario.contacto) }: {
  formulario: Pick<FormularioCalificacion, "titulo" | "preguntas" | "contacto" | "pregunta_texto" | "marca_empresa">;
  contactoHabilitado?: boolean; comentario?: string; alCambiarComentario?: (valor: string) => void;
  indice: number; respuestas: Record<string, number>;
  seleccionarRespuesta: (valor: number) => void; continuar: () => void | Promise<void>; anterior: () => void;
  errorPregunta?: boolean; errorEnvio?: boolean; errorContacto?: string; enviando?: boolean; transicionPregunta?: boolean;
  tituloPregunta?: Ref<HTMLLegendElement>; onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
  onKeyUp?: KeyboardEventHandler<HTMLInputElement>; onPointerDown?: PointerEventHandler<HTMLInputElement>;
}) {
  const abierta = indice === formulario.preguntas.length ? formulario.pregunta_texto : null;
  const pregunta = formulario.preguntas[indice] ?? (abierta ? { ...abierta, tipo: "CSAT" as const, obligatorio: false } : undefined);
  const total = formulario.preguntas.length + (formulario.pregunta_texto ? 1 : 0);
  if (!pregunta) return null;
  const valores = escala(pregunta.tipo);
  const [minimo, maximo] = ayudaEscala(pregunta.tipo);

  return (
    <ParticipanteLayout ancho="compacto" contexto="Encuesta" marcaEmpresa={formulario.marca_empresa}>
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col pb-5">
        <div className="mb-5 flex items-center gap-4 sm:mb-6 sm:gap-6">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-widest text-rel-primary">Tu opinión cuenta</p>
            <h1 className="mt-2 break-words font-rel-heading text-base font-semibold text-rel-dark sm:text-xl">{formulario.titulo}</h1>
            <p className="mt-2 text-sm leading-relaxed text-rel-muted">Responde según tu experiencia.</p>
          </div>
          <IllustrationSurface tone="neutral" className="hidden h-28 w-28 shrink-0 border-0 lg:block">
            <Illustration name="feedbackRating" size="full" className="h-full" priority />
          </IllustrationSurface>
        </div>

        <Panel className={`p-5 transition-[opacity,translate] duration-rel-panel motion-reduce:transition-none motion-reduce:translate-x-0 sm:p-8 ${transicionPregunta ? "translate-x-2 opacity-0" : "translate-x-0 opacity-100"}`}>
          <FocusProgress actual={indice} total={total} respondidas={Object.keys(respuestas).length + (comentario.trim() ? 1 : 0)} />
          <FocusQuestion key={pregunta.id}>
          <fieldset className="min-w-0" aria-describedby={abierta ? undefined : `ayuda-${pregunta.id}${errorPregunta ? ` error-${pregunta.id}` : ""}`}>
            <legend id={`titulo-${pregunta.id}`} ref={tituloPregunta} tabIndex={-1} className="rounded-sm font-rel-heading text-xl font-bold leading-snug text-rel-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-rel-primary sm:text-2xl">
              {pregunta.enunciado}{pregunta.obligatorio && <span className="ml-1 text-rel-danger" aria-label="obligatoria">*</span>}
            </legend>
            {abierta ? <div className="mt-5 space-y-3">
              <CampoTexto id={`comentario-${abierta.id}`} etiqueta="Tu comentario (opcional)" valor={comentario}
                alCambiar={alCambiarComentario} maxCaracteres={abierta.max_caracteres} deshabilitado={enviando}
                ayuda={`Evita incluir datos personales o sensibles. ${abierta.retencion_dias > 0 ? `El comentario estará disponible durante ${abierta.retencion_dias} días.` : "La retención se define al publicar."}`} />
              <a href={POLITICA_TRATAMIENTO_DATOS_URL} target="_blank" rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center text-sm text-rel-primary underline focus-visible:outline focus-visible:outline-2">
                Leer la política de tratamiento de datos<span className="sr-only"> (nueva pestaña)</span>
              </a>
            </div> : <>
            <p id={`ayuda-${pregunta.id}`} className="mt-2 text-sm text-rel-muted">Selecciona un número de la escala.</p>
            <div className="mt-6">
              <ScoreRail nombre={`pregunta-${pregunta.id}`} valores={valores}
                valor={respuestas[pregunta.id] ?? null} alCambiar={seleccionarRespuesta}
                minimo={minimo} maximo={maximo} labelledBy={`titulo-${pregunta.id}`}
                describedBy={`ayuda-${pregunta.id}${errorPregunta ? ` error-${pregunta.id}` : ""}`}
                obligatorio={pregunta.obligatorio} invalido={errorPregunta}
                deshabilitado={enviando || transicionPregunta}
                presentacion={import.meta.env.DEV || import.meta.env.VITE_FOCUS_EXPERIENCE === "1" ? "auto" : "tarjetas"}
                onKeyDown={onKeyDown}
                onKeyUp={onKeyUp}
                onPointerDown={onPointerDown} />
            </div>
            </>}
            {errorPregunta && !abierta && <p id={`error-${pregunta.id}`} className="mt-4 text-sm font-semibold text-rel-danger" role="alert">Selecciona una respuesta para continuar.</p>}
          </fieldset>
          </FocusQuestion>
        </Panel>

        {errorEnvio && <Caja como="p" tono="peligro" className="mt-4 text-sm text-rel-danger" role="alert">No pudimos guardar tu calificación. Inténtalo otra vez; tus respuestas siguen aquí.</Caja>}
        {errorContacto && <Caja como="p" tono="peligro" className="mt-4 text-sm text-rel-danger" role="alert">{errorContacto}</Caja>}

        <BarraAccionesMovil className="lg:mt-6">
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            {indice > 0 && <BotonSecundario className="sm:w-auto" onClick={anterior} disabled={enviando}><ArrowLeft className="h-5 w-5" aria-hidden="true" />Anterior</BotonSecundario>}
            <BotonPrincipal className="sm:flex-1" onClick={() => void continuar()} disabled={enviando || Boolean(abierta && Array.from(comentario).length > abierta.max_caracteres)}>
              {enviando ? "Guardando…" : indice < total - 1 ? "Siguiente" : contactoHabilitado ? "Continuar" : "Enviar calificación"}
              {!enviando && <ArrowRight className="h-5 w-5" aria-hidden="true" />}
            </BotonPrincipal>
          </div>
        </BarraAccionesMovil>
      </div>
    </ParticipanteLayout>
  );
}
