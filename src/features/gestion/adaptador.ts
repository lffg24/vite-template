import type { ColumnaTablero, PrioridadTarea, TareaVista } from "@/shared/ui/tablero";
import { iconoDeTipo } from "./iconosTipo";
import type { DefinicionGestion, IssueGestion } from "./types";

const PRIORIDAD: Record<IssueGestion["prioridad"], PrioridadTarea> = {
  BAJA: "baja", MEDIA: "media", ALTA: "alta", CRITICA: "critica",
};

const TONO_POR_CATEGORIA: Record<string, NonNullable<ColumnaTablero["tono"]>> = {
  POR_HACER: "neutro", EN_CURSO: "info", HECHO: "exito",
};

export function adaptarIssueATarea(
  issue: IssueGestion, esSubtarea = issue.padre_issue_id !== null,
): TareaVista<IssueGestion> {
  return {
    id: issue.id,
    clave: issue.clave,
    titulo: issue.titulo,
    icono: iconoDeTipo(issue.tipo_codigo, esSubtarea),
    ...(issue.fecha_vencimiento ? { vence: issue.fecha_vencimiento } : {}),
    columna: issue.estado_codigo,
    prioridad: PRIORIDAD[issue.prioridad],
    etiquetas: [{ texto: issue.tipo_nombre, tono: "marca" }],
    // El padre se destaca y la subtarea se atenúa: se distinguen sin abrirlos.
    nivel: esSubtarea ? "secundaria" : "principal",
    ...(issue.padre_clave ? { pertenece: issue.padre_clave } : {}),
    ...(issue.subtareas_total ? { avance: { hechas: issue.subtareas_cerradas ?? 0, total: issue.subtareas_total } } : {}),
    origen: issue,
  };
}

/** Une estados por código para que la vista compartida represente el flujo. */
export function columnasDeGestion(definicion: DefinicionGestion): ColumnaTablero[] {
  const estados = new Map<string, ColumnaTablero>();
  for (const flujo of definicion.flujos) {
    for (const estado of flujo.estados) {
      if (!estados.has(estado.codigo)) {
        estados.set(estado.codigo, {
          id: estado.codigo,
          titulo: estado.nombre,
          tono: TONO_POR_CATEGORIA[estado.categoria] ?? "neutro",
        });
      }
    }
  }
  return [...estados.values()];
}

export function transicionPermitida(
  definicion: DefinicionGestion, issue: IssueGestion, destino: string,
): boolean {
  const flujo = definicion.flujos.find((item) => item.tipo === issue.tipo_codigo);
  return Boolean(flujo?.transiciones.some((item) =>
    item.desde === issue.estado_codigo && item.hacia === destino,
  ));
}
