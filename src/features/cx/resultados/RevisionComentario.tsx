// Detalle automático de solo lectura. Consultar nunca dispara inferencia ni gasto.
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Aviso } from "@/shared/ui/Aviso";
import { Pill } from "@/shared/ui/Pill";
import { Panel } from "@/shared/ui/Panel";
import { Cargando } from "@/features/participacion/Estados";
import { NOMBRES_TONO } from "./AnalisisComentarios";
import { obtenerAnalisisComentario, errorRevisionComentario, type DetalleAnalisisIa } from "@/services/cxComentariosService";

export function RevisionComentario({ id }: { id: string; alGuardar?: () => void }) {
  const [consulta, setConsulta] = useState<{ id: string; datos?: DetalleAnalisisIa; error?: string } | null>(null);
  const [recarga, setRecarga] = useState(0);
  useEffect(() => {
    let vigente = true;
    setConsulta(null);
    obtenerAnalisisComentario(id).then(datos => { if (vigente) setConsulta({ id, datos }); })
      .catch(error => { if (vigente) setConsulta({ id, error: errorRevisionComentario(error) }); });
    return () => { vigente = false; };
  }, [id, recarga]);
  if (!consulta || consulta.id !== id) return <Cargando etiqueta="Consultando el análisis…" />;
  if (consulta.error) return <Aviso tono="atencion" titulo="Análisis no disponible" acciones={<Button variant="relOutline" onClick={() => setRecarga(n => n + 1)}>Reintentar consulta</Button>}>{consulta.error}</Aviso>;
  const d = consulta.datos!;
  const r = d.estado === "COMPLETADO" ? d.resultado : null;
  const mensaje = d.modo === "SIN_CONFIGURAR" ? "El análisis automático aún no está habilitado para esta empresa."
    : d.modo === "FREE_SYNTHETIC" && !d.sintetico ? "El piloto gratuito procesa únicamente comentarios sintéticos autorizados. Este comentario conserva su información sin enviarse a Google."
    : d.estado === "AGOTADO" ? "Se alcanzó el límite de consumo. La calificación y el comentario siguen guardados."
    : d.estado === "ERROR" ? "No se completó el análisis. La información original sigue guardada; el equipo puede revisar el estado del procesamiento."
    : d.estado === "VENCIDO" ? "El texto ya no está disponible por retención."
    : "El comentario se procesará en segundo plano. No necesitas clasificarlo manualmente.";
  return <section className="mt-6 min-w-0 space-y-4 border-t border-rel-border pt-5" aria-label="Análisis automático del comentario">
    <div className="flex flex-wrap items-center gap-2"><h3 className="font-heading text-base font-bold text-rel-dark">Análisis automático</h3><Pill tono="info">{r ? "Gemini" : "Pendiente de análisis"}</Pill></div>
    {!r ? <Aviso tono={d.estado === "ERROR" || d.estado === "AGOTADO" ? "atencion" : "info"} titulo={d.estado === "ERROR" ? "Procesamiento no completado" : "Estado del análisis"}
      acciones={<Button variant="relOutline" onClick={() => setRecarga(n => n + 1)}>Actualizar estado</Button>}>{mensaje}</Aviso> : <>
      {d.sintetico && <p className="text-xs text-rel-muted">Ejemplo sintético de QA. No representa resultados de un cliente.</p>}
      <Panel titulo={`Tono general · ${NOMBRES_TONO[r.tono]}`}><blockquote className="whitespace-pre-wrap break-words border-l-2 border-rel-border pl-3 text-sm text-rel-muted">{r.evidencia_tono}</blockquote></Panel>
      <div className="space-y-3"><h4 className="font-semibold text-rel-dark">Aspectos identificados</h4>{r.aspectos.length ? r.aspectos.map((a, i) => <Panel key={i} titulo={a.tema}>
        <Pill tono={a.tono === "NEGATIVO" ? "peligro" : a.tono === "POSITIVO" ? "exito" : "neutro"}>{NOMBRES_TONO[a.tono]}</Pill>
        <blockquote className="mt-3 whitespace-pre-wrap break-words text-sm text-rel-muted">«{a.evidencia}»</blockquote>
      </Panel>) : <p className="text-sm text-rel-muted">No se identificaron aspectos con evidencia suficiente.</p>}</div>
      {r.intenciones.length > 0 && <div className="flex flex-wrap gap-2" aria-label="Intenciones expresadas">{r.intenciones.map(i => <Pill key={i} tono="neutro">{i.toLocaleLowerCase("es-CO")}</Pill>)}</div>}
      {r.sugerencia_explicita && <Panel titulo="Sugerencia de quien respondió"><blockquote className="whitespace-pre-wrap break-words text-sm text-rel-dark">{r.sugerencia_explicita}</blockquote></Panel>}
      {r.oportunidades.length > 0 && <Panel titulo="Oportunidades para evaluar" descripcion="Propuestas generadas por IA. No son causas demostradas ni decisiones ejecutadas.">
        <ul className="space-y-4">{r.oportunidades.map((o, i) => <li key={i}><p className="break-words text-sm font-semibold text-rel-dark">{o.propuesta}</p><blockquote className="mt-2 whitespace-pre-wrap break-words text-sm text-rel-muted">Evidencia: «{o.evidencia}»</blockquote></li>)}</ul>
      </Panel>}
      <p className="break-words text-xs text-rel-muted">{d.modelo} · {d.politica}{d.analizado_en ? ` · ${new Date(d.analizado_en).toLocaleString("es-CO")}` : ""}. La interpretación automática puede contener errores.</p>
    </>}
  </section>;
}
