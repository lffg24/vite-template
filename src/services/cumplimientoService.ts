// Mapa de cumplimiento de la empresa de la sesión (el CORE; cada módulo lo monta
// en su propia ruta y con su marco de requisitos).
import { api } from "@/lib/apiClient";
import { pedir } from "@/lib/pedir";

export type EstadoMarca = "listo" | "pendiente" | "no_aplica";
/** Documento del sistema que sirve de soporte; `vigente` se lee hoy, no al agregarlo. */
export type DocumentoSoporte = { id: string; codigo: string; titulo: string | null; version: number | null; vigente: boolean };
/** Un soporte es un enlace (`url`) o un documento del sistema (`documento`), nunca los dos. */
export type Soporte = { id: string; titulo: string; url: string | null; documento: DocumentoSoporte | null; creado_en: string };
export type DocumentoVigente = { id: string; codigo: string; titulo: string; version: number };

export type RequisitoMapa = {
  codigo: string;
  titulo: string;
  se_demuestra_con: string;
  fase: string;
  componente: string;
  /** Tipo de pantalla que lo gestiona; `null` si se declara con una marca. */
  gestion: string | null;
  perfiles: string[];
  /** Estado que el servidor lee de la pantalla que lo gestiona (solo año en curso). */
  derivado?: { estado: "listo" | "pendiente"; detalle: string; ruta: string } | null;
  estado: EstadoMarca;
  justificacion: string | null;
  marcado_por: string | null;
  marcado_en: string | null;
  soportes: Soporte[];
  soportes_anteriores: Soporte[];
};

export type MapaCumplimiento = {
  marco: string;
  nombre: string;
  anio: number;
  anio_actual: number;
  puede_marcar: boolean;
  fases: { codigo: string; nombre: string }[];
  componentes: string[];
  perfiles: { codigo: string; nombre: string }[];
  requisitos: RequisitoMapa[];
};

export type HechoHistorial = {
  hecho: EstadoMarca | "soporte_agregado" | "soporte_retirado";
  detalle: string | null;
  cuando: string;
  autor: string;
};

const requisito = (base: string, codigo: string) => `${base}/requisitos/${encodeURIComponent(codigo)}`;

export const obtenerMapa = (base: string, anio?: number) =>
  pedir(api.get<MapaCumplimiento>(base, { params: { anio } }), "No pudimos cargar el mapa.");

export const obtenerHistorial = (base: string, codigo: string, anio: number) =>
  pedir(api.get<HechoHistorial[]>(`${requisito(base, codigo)}/historial`, { params: { anio } }), "No pudimos cargar el historial.");

export const guardarMarca = (base: string, codigo: string, anio: number, estado: EstadoMarca, justificacion?: string) =>
  pedir(api.put<void>(`${requisito(base, codigo)}/marca`, { anio, estado, justificacion }), "No pudimos guardar la marca.");

export const agregarSoporte = (base: string, codigo: string, anio: number, titulo: string, url: string) =>
  pedir(api.post<void>(`${requisito(base, codigo)}/soportes`, { anio, titulo, url }), "No pudimos guardar el enlace.");

export const retirarSoporte = (base: string, soporteId: string) =>
  pedir(api.delete<void>(`${base}/soportes/${soporteId}`), "No pudimos retirar el enlace.");

export const listarDocumentosVigentes = (base: string) =>
  pedir(api.get<DocumentoVigente[]>(`${base}/documentos-vigentes`), "No pudimos cargar los documentos vigentes.");

export const agregarSoporteDocumento = (base: string, codigo: string, anio: number, titulo: string, documentoId: string) =>
  pedir(api.post<void>(`${requisito(base, codigo)}/soportes`, { anio, titulo, documento_id: documentoId }), "No pudimos guardar el documento.");
