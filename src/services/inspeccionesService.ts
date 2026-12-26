// Inspecciones de la empresa activa (el motor es del CORE; cada módulo aporta sus listas).
import { api } from "@/lib/apiClient";
import { pedir } from "@/lib/pedir";

export type EstadoInspeccion = "BORRADOR" | "ENVIADA" | "VALIDADA" | "ANULADA";
export type CampoLista = {
  codigo: string;
  tipo: string;
  etiqueta: string;
  requerido?: boolean;
  opciones?: string[];
  hallazgo_en?: (string | boolean)[];
  no_aplica_en?: (string | boolean)[];
};
export type Esquema = { exige_observacion?: boolean; campos: CampoLista[] };
export type Plantilla = {
  id: string;
  codigo: string;
  nombre: string;
  version: number;
  estado: "BORRADOR" | "PUBLICADA" | "RETIRADA";
  origen: "EMPRESA" | "PLATAFORMA";
  esquema: Esquema;
};
export type Inspeccion = {
  id: string;
  plantilla: string;
  version: number;
  lugar: string;
  fecha: string;
  estado: EstadoInspeccion;
  cumplimiento: number | null;
  hallazgos: number;
  casos: number;
};
export type Respuestas = Record<string, string | boolean>;
export type DetalleInspeccion = Inspeccion & {
  participantes: string | null;
  esquema: Esquema;
  respuestas: Respuestas;
  observaciones: Record<string, string>;
  motivo_anulacion: string | null;
  hallazgos_en: string[];
  casos_por_campo: Record<string, string>;
};
export type PermisosInspecciones = { diligenciar: boolean; enviar: boolean; validar: boolean; plantillas: boolean };
export type ResumenInspecciones = {
  desde: string;
  hasta: string;
  enviadas: number;
  borradores: number;
  cumplimiento: number | null;
  respuestas_calificadas: number;
  hallazgos: number;
  hallazgos_sin_caso: number;
};
export type Avance = {
  respuestas: Respuestas;
  observaciones: Record<string, string>;
  lugar: string;
  fecha: string;
  participantes: string | null;
};

const base = "/inspecciones";
const fallo = "No pudimos completar la acción.";

export const obtenerPermisosInspecciones = () => pedir<PermisosInspecciones>(api.get(`${base}/permisos`), fallo);
export const resumenInspecciones = () => pedir<ResumenInspecciones>(api.get(`${base}/resumen`), fallo);
export const listarInspecciones = (pagina: number, tamano: number) =>
  pedir<{ total: number; elementos: Inspeccion[] }>(api.get(base, { params: { pagina, tamano } }), fallo);
export const obtenerInspeccion = (id: string) => pedir<DetalleInspeccion>(api.get(`${base}/${id}`), fallo);
export const crearInspeccion = (datos: {
  plantilla_id: string; lugar: string; fecha: string; participantes: string | null; clave_operacion: string;
}) => pedir<{ id: string }>(api.post(base, datos), fallo);
export const guardarInspeccion = (id: string, avance: Avance) => pedir<unknown>(api.put(`${base}/${id}`, avance), fallo);
export const enviarInspeccion = (id: string) => pedir<unknown>(api.post(`${base}/${id}/enviar`), fallo);
export const validarInspeccion = (id: string) => pedir<unknown>(api.post(`${base}/${id}/validar`), fallo);
export const anularInspeccion = (id: string, motivo: string) =>
  pedir<unknown>(api.post(`${base}/${id}/anular`, { motivo }), fallo);
export const abrirCasoDeHallazgo = (id: string, campo: string) =>
  pedir<{ caso_id: string }>(api.post(`${base}/${id}/casos/${campo}`), fallo);

export const listarPlantillas = () => pedir<Plantilla[]>(api.get(`${base}/plantillas`), fallo);
export const crearPlantilla = (datos: { codigo: string; nombre: string; esquema: Esquema }) =>
  pedir<{ id: string }>(api.post(`${base}/plantillas`, datos), fallo);
export const editarPlantilla = (id: string, datos: { nombre: string; esquema: Esquema }) =>
  pedir<unknown>(api.put(`${base}/plantillas/${id}`, datos), fallo);
export const accionDePlantilla = (id: string, accion: "copiar" | "nueva-version" | "publicar" | "retirar") =>
  pedir<{ id: string }>(api.post(`${base}/plantillas/${id}/${accion}`), fallo);
