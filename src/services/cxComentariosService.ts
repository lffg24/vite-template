import { api } from "@/lib/apiClient";
import type { FiltrosResultadoCx } from "@/types/cxResultados";

export type ComentarioCx = { id: string; enviado_en: string; enunciado: string; texto: string | null; vencido: boolean };
export type PaginaComentariosCx = { items: ComentarioCx[]; siguiente_cursor: string | null;
  ofrecidos: number; con_comentario: number; participacion: number | null; n_minimo: number };

export async function obtenerComentariosCx(filtros: FiltrosResultadoCx, cursor: string | null, temaId?: string): Promise<PaginaComentariosCx> {
  try {
    return (await api.get<PaginaComentariosCx>("/cx/resultados/comentarios", { params: { ...filtros, cursor: cursor ?? undefined, tema_id: temaId } })).data;
  } catch (error) {
    const respuesta = (error as { response?: { status?: number; data?: { detail?: unknown } } }).response;
    throw new Error(respuesta?.status === 403 ? "Necesitas el permiso de consulta de comentarios en esta empresa. Los indicadores numéricos siguen disponibles."
      : typeof respuesta?.data?.detail === "string" ? respuesta.data.detail : "No pudimos cargar los comentarios. Intenta de nuevo.");
  }
}

export type TonoComentario = "POSITIVO" | "NEGATIVO" | "NEUTRO" | "MIXTO" | "NO_CONCLUYENTE";
export type IntencionComentario = "SUGERENCIA" | "INCONFORMIDAD" | "FELICITACION" | "SOLICITUD" | "OTRA";
export type AspectoComentario = { tema: string; tono: TonoComentario; evidencia: string };
export type RevisionComentario = { revision_esperada: number; tono: TonoComentario; aspectos: AspectoComentario[];
  intenciones: IntencionComentario[]; sugerencia_explicita: string | null };
export type DetalleRevision = RevisionComentario & { puede_revisar: boolean; metodo: "REVISION_HUMANA" };
export type DetalleAnalisisIa = { metodo: "GEMINI" | "PENDIENTE"; estado: "PENDIENTE" | "PROCESANDO" | "COMPLETADO" | "ERROR" | "AGOTADO" | "VENCIDO";
  motivo: string | null; modelo: string | null; politica: string | null; analizado_en: string | null;
  modo: "FREE_SYNTHETIC" | "PAID_STANDARD" | "SIN_CONFIGURAR"; sintetico: boolean;
  resultado: { tono: TonoComentario; evidencia_tono: string; aspectos: AspectoComentario[]; intenciones: IntencionComentario[];
    sugerencia_explicita: string | null; oportunidades: { propuesta: string; evidencia: string }[] } | null };
export async function obtenerAnalisisComentario(id: string): Promise<DetalleAnalisisIa> {
  return (await api.get<DetalleAnalisisIa>(`/cx/resultados/comentarios/${id}/analisis`)).data;
}
export type AnaliticaComentarios = { metodo: "GEMINI"; ia_habilitada: boolean; modo: DetalleAnalisisIa["modo"]; errores: number; agotados: number; oportunidades: number; recibidos: number;
  elegibles: number; caducados: number; revisados: number; pendientes: number; cobertura: number | null;
  sugerencias: number; n_minimo: number;
  tonos: { tono: TonoComentario; n: number; porcentaje: number | null }[];
  temas: { id: string; nombre: string; n: number; negativos: number; porcentaje: number | null }[];
  intenciones: { intencion: IntencionComentario; n: number }[];
  aspectos?: { id: string; nombre: string; n_comentarios: number; n_valoraciones: number;
    tonos: { tono: TonoComentario; n: number; porcentaje: number | null }[] }[];
  propuestas_total?: number;
  analizados_sinteticos?: number;
  propuestas_recientes?: { comentario_id: string; envio_id: string; numero: number; enviado_en: string; propuesta: string; evidencia: string }[];
  mensual: { mes: string; comentarios: number; revisados: number; negativos: number; porcentaje_negativo: number | null;
    tonos?: { tono: TonoComentario; n: number; porcentaje: number | null }[] }[] };

export async function obtenerAnaliticaComentarios(filtros: FiltrosResultadoCx): Promise<AnaliticaComentarios> {
  return (await api.get<AnaliticaComentarios>("/cx/resultados/comentarios/analitica", { params: filtros })).data;
}
export async function obtenerRevisionComentario(id: string): Promise<DetalleRevision> {
  return (await api.get<DetalleRevision>(`/cx/resultados/comentarios/${id}/revision`)).data;
}
export async function guardarRevisionComentario(id: string, revision: RevisionComentario): Promise<void> {
  await api.put(`/cx/resultados/comentarios/${id}/revision`, revision);
}
export function errorRevisionComentario(error: unknown): string {
  const respuesta = (error as { response?: { status?: number; data?: { detail?: unknown } } }).response;
  if (typeof respuesta?.data?.detail === "string") return respuesta.data.detail;
  return "No pudimos completar esta operación. Reintenta sin cerrar el comentario.";
}
