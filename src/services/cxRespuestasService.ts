import { api } from "@/lib/apiClient";
import { pedir } from "@/lib/pedir";
import type { ComentarioCx } from "@/services/cxComentariosService";
import type { FiltrosResultadoCx } from "@/types/cxResultados";
import type { TipoItemCx } from "@/types/cxEncuestas";

export type RespuestaCx = { id: string; enviado_en: string; encuesta_id: string; campana_id: string;
  version: number; encuesta: string; campana: string; tiene_contacto: boolean; tiene_comentario: boolean };
export type PaginaRespuestasCx = { items: RespuestaCx[]; siguiente_cursor: string | null };
export type DetalleRespuestaCx = RespuestaCx & { preguntas: { orden: number; tipo: TipoItemCx;
  enunciado: string; obligatorio: boolean; valor: number | null }[]; puede_ver_contacto: boolean; puede_ver_comentario: boolean };
export type ContactoRespuestaCx = { nombre: string; correo: string; telefono: string | null; creado_en: string };

export function listarRespuestasCx(filtros: FiltrosResultadoCx, cursor: string | null): Promise<PaginaRespuestasCx> {
  return pedir(api.get("/cx/respuestas", { params: { ...filtros, cursor: cursor ?? undefined } }),
    "No pudimos cargar las respuestas. Verifica tu permiso de consulta de respuestas en esta empresa.");
}
export function obtenerRespuestaCx(id: string): Promise<DetalleRespuestaCx> {
  return pedir(api.get(`/cx/respuestas/${id}`), "No pudimos abrir esta respuesta.");
}
export function revelarContactoCx(id: string): Promise<ContactoRespuestaCx> {
  return pedir(api.get(`/cx/respuestas/${id}/contacto`), "No pudimos registrar y completar la consulta del contacto.");
}
export function leerComentarioRespuestaCx(id: string): Promise<ComentarioCx> {
  return pedir(api.get(`/cx/respuestas/${id}/comentario`), "No pudimos leer el comentario de esta respuesta.");
}
