// Distribuciones persistidas por aspecto: diferencia comentarios y valoraciones.
import { Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { Panel } from "@/shared/ui/Panel";
import { ComposicionBarra } from "@/shared/ui/reporte/ComposicionBarra";
import type { AnaliticaComentarios } from "@/services/cxComentariosService";
import { NOMBRES_TONO, COLOR_TONO } from "./comentariosPresentacion";

export function AspectosComentarios({ aspectos, minimo, limite = 200, alElegir }: {
  aspectos: AnaliticaComentarios["aspectos"]; minimo: number; limite?: number;
  alElegir: (id: string, nombre: string) => void;
}) {
  return <Panel titulo="Valoración por aspectos (ABSA)" descripcion="Valoraciones por aspecto, con su base de comentarios." icono={Layers}>
    {!aspectos?.length ? <EstadoVacio escena="ninguna" titulo="Aún no hay distribuciones por aspecto" descripcion="Se mostrarán cuando existan análisis completados con aspectos y evidencia." />
      : <ul className="divide-y divide-rel-border" aria-label="Aspectos valorados">{aspectos.slice(0, limite).map(a => {
        const valido = a.n_comentarios >= minimo && a.n_valoraciones > 0 && a.tonos.length > 0
          && a.tonos.every(t => t.porcentaje !== null) && a.tonos.reduce((total, t) => total + t.n, 0) === a.n_valoraciones;
        return <li key={a.id} className="min-w-0 space-y-2 py-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0"><h3 className="break-words font-semibold text-rel-dark">{a.nombre}</h3>
              <p className="text-xs text-rel-muted">{a.n_comentarios} comentarios · {a.n_valoraciones} valoraciones · mínimo {minimo} comentarios</p></div>
            <Button variant="relGhost" size="sm" className="min-h-11" onClick={() => alElegir(a.id, a.nombre)} aria-label={`Ver evidencia de ${a.nombre}`}>Ver evidencia</Button>
          </div>
          {valido ? <ComposicionBarra compacta etiqueta={`Valoraciones de ${a.nombre}`} segmentos={a.tonos.map(t => ({
            clave: t.tono, etiqueta: NOMBRES_TONO[t.tono], valor: t.n, tono: COLOR_TONO[t.tono],
          }))} /> : <p className="rounded-rel-control bg-rel-surface-subtle px-3 py-2 text-xs text-rel-muted">{a.n_comentarios < minimo ? "Sin muestra suficiente" : "Distribución no disponible"}</p>}
        </li>;
      })}</ul>}
    {aspectos && aspectos.length > limite && <p className="mt-3 text-xs text-rel-muted">Mostrando {limite} de {aspectos.length} aspectos. Consulta la vista Aspectos para ver el corte completo.</p>}
  </Panel>;
}
