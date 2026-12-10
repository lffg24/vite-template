// Adaptador de simulación: mismo renderer público, estado en memoria y ningún servicio de escritura.
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Caja } from "@/shared/ui/Caja";
import { VistaPreviaDispositivo } from "@/shared/ui/VistaPreviaDispositivo";
import { ParticipanteLayout } from "@/features/participacion/ParticipanteLayout";
import { VistaPreguntasCalificacion } from "./VistaPreguntasCalificacion";
import type { PreguntaTextoPublica, PreguntaCalificacion } from "@/services/cxPublicoService";

export function VistaPreviaCalificacion({ titulo, preguntas, contactoHabilitado = false, preguntaTexto = null }: { titulo: string; preguntas: PreguntaCalificacion[]; contactoHabilitado?: boolean; preguntaTexto?: PreguntaTextoPublica | null }) {
  const [comentario, setComentario] = useState("");
  const total = preguntas.length + (preguntaTexto ? 1 : 0);
  const [indice, setIndice] = useState(0);
  const [respuestas, setRespuestas] = useState<Record<string, number>>({});
  const [error, setError] = useState(false);
  const [fin, setFin] = useState(false);
  const teclado = useRef(false);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firma = preguntas.map(p => `${p.id}:${p.tipo}`).join("|") + (preguntaTexto?.id ?? "");
  function cancelar() { if (temporizador.current !== null) clearTimeout(temporizador.current); }
  function reiniciar() { cancelar(); setIndice(0); setRespuestas({}); setComentario(""); setError(false); setFin(false); }
  useEffect(() => { reiniciar(); return cancelar; }, [firma]);
  function siguiente() {
    cancelar();
    const pregunta = preguntas[indice];
    if (pregunta?.obligatorio && respuestas[pregunta.id] === undefined) { setError(true); return; }
    setError(false);
    if (indice === total - 1) setFin(true);
    else setIndice(i => i + 1);
  }
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-rel-muted">
      <span>Simulación · ancho real de 390 px</span>
      <Button type="button" variant="relGhost" size="sm" onClick={reiniciar}>Reiniciar vista previa</Button>
    </div>
    <VistaPreviaDispositivo>
      {!preguntas.length || fin ? <ParticipanteLayout ancho="compacto"><Caja aire="amplio" className="my-auto text-center">
        <h1 className="font-rel-heading text-xl font-bold">{fin ? "Fin de la vista previa" : "Añade una pregunta"}</h1>
        <p className="mt-3 text-sm text-rel-muted">Esta simulación no registra respuestas.{fin && contactoHabilitado ? " En el enlace publicado sigue el paso de contacto con la autorización vigente." : ""}</p>
        <Button type="button" variant="relOutline" className="mt-4" onClick={reiniciar}>Volver a probar</Button>
      </Caja></ParticipanteLayout> : <VistaPreguntasCalificacion formulario={{ titulo: titulo || "Título de la encuesta", preguntas, contacto: null, pregunta_texto: preguntaTexto }}
        comentario={comentario} alCambiarComentario={setComentario} contactoHabilitado={contactoHabilitado} indice={indice} respuestas={respuestas} errorPregunta={error} continuar={siguiente}
        anterior={() => { cancelar(); setIndice(i => Math.max(0, i - 1)); setError(false); }}
        seleccionarRespuesta={valor => {
          cancelar(); setRespuestas(r => ({ ...r, [preguntas[indice].id]: valor })); setError(false);
          if (!teclado.current && indice < total - 1) temporizador.current = setTimeout(() => setIndice(indice + 1), 420);
        }} onKeyDown={evento => { teclado.current = evento.key.startsWith("Arrow"); }}
        onKeyUp={() => { teclado.current = false; }} onPointerDown={() => { teclado.current = false; }} />}
    </VistaPreviaDispositivo>
    <p className="text-xs leading-relaxed text-rel-muted">Mismos componentes y estilos del formulario público. Puedes recorrer las preguntas sin guardar calificaciones. La autorización de contacto se presenta en el enlace publicado con su texto vigente.</p>
  </div>;
}
