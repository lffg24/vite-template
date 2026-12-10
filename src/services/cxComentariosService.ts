import { api } from "@/lib/apiClient";
import type { FiltrosResultadoCx } from "@/types/cxResultados";

export type ComentarioCx = { id: string; enviado_en: string; enunciado: string; texto: string | null; vencido: boolean };
export type PaginaComentariosCx = { items: ComentarioCx[]; siguiente_cursor: string | null;
  ofrecidos: number; con_comentario: number; participacion: number | null; n_minimo: number };

export async function obtenerComentariosCx(filtros: FiltrosResultadoCx, cursor: string | null): Promise<PaginaComentariosCx> {
  try {
    return (await api.get<PaginaComentariosCx>("/cx/resultados/comentarios", { params: { ...filtros, cursor: cursor ?? undefined } })).data;
  } catch (error) {
    const respuesta = (error as { response?: { status?: number; data?: { detail?: unknown } } }).response;
    throw new Error(respuesta?.status === 403 ? "Necesitas el permiso de consulta de comentarios en esta empresa. Los indicadores numéricos siguen disponibles."
      : typeof respuesta?.data?.detail === "string" ? respuesta.data.detail : "No pudimos cargar los comentarios. Intenta de nuevo.");
  }
}
