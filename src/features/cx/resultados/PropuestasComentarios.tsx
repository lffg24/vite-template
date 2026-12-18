// Propuestas existentes con evidencia: no consolida ni prioriza acciones con IA.
import { Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { Panel } from "@/shared/ui/Panel";
import type { AnaliticaComentarios } from "@/services/cxComentariosService";

export function PropuestasComentarios({ datos, limite = 10, alAbrir }: {
  datos: AnaliticaComentarios; limite?: number; alAbrir?: (id: string) => void;
}) {
  const filas = datos.propuestas_recientes ?? [];
  return <Panel titulo="Propuestas de mejora recientes" descripcion={`${datos.oportunidades} comentarios · ${datos.propuestas_total ?? "Sin dato de"} propuestas registradas; pueden repetirse.`} icono={Lightbulb}>
    {filas.length ? <ol className="divide-y divide-rel-border">{filas.slice(0, limite).map(p => <li key={`${p.envio_id}:${p.numero}`} className="space-y-2 py-3">
      <p className="break-words text-sm font-semibold text-rel-dark">{p.propuesta}</p>
      <blockquote className="whitespace-pre-wrap break-words border-l-2 border-rel-border pl-3 text-sm text-rel-muted">«{p.evidencia}»</blockquote>
      <div className="flex flex-wrap items-center justify-between gap-2"><time dateTime={p.enviado_en} className="text-xs text-rel-muted">{new Date(p.enviado_en).toLocaleDateString("es-CO")}</time>
        {alAbrir && <Button variant="relGhost" size="sm" className="min-h-11" onClick={() => alAbrir(p.comentario_id)}>Abrir análisis y evidencia</Button>}
      </div>
    </li>)}</ol> : <EstadoVacio escena="ninguna" titulo="Aún no hay propuestas disponibles en este corte" descripcion="Las propuestas aparecerán con el fragmento que las sustenta cuando el análisis esté completado." />}
    {filas.length > 0 && <p className="mt-3 border-t border-rel-border pt-3 text-xs text-rel-muted">Mostrando {Math.min(limite, filas.length)} propuestas recientes de {datos.propuestas_total ?? filas.length} registradas. Las sugerencias literales del cliente se muestran por separado en el detalle.</p>}
  </Panel>;
}
