// Casos con seguimiento de la empresa de la sesión (el CORE; el SG-SST declara los tipos).
import { api } from "@/lib/apiClient";
import { pedir } from "@/lib/pedir";

export type EstadoCaso = "abierto" | "cerrado" | "anulado";
export type CampoCaso = {
  clave: string;
  etiqueta: string;
  tipo: "texto" | "numero" | "fecha" | "opcion";
  ayuda: string;
  opciones: { valor: string; etiqueta: string }[];
};
export type TipoCaso = {
  clave: string;
  nombre: string;
  descripcion: string;
  estandar: string;
  pide_persona: boolean;
  pasos: { clave: string; etiqueta: string }[];
  campos: CampoCaso[];
  soportes: { clave: string; etiqueta: string }[];
  plazos: { clave: string; etiqueta: string; dias: number; fuente: string; validado: boolean }[];
};
/** `oculta`: hay una persona afectada, pero esta persona no tiene permiso para verla. */
export type PersonaCaso = { oculta: boolean; empleado_id?: number | null; nombre?: string | null };

export type CasoFila = {
  id: string;
  numero: number;
  tipo: string;
  tipo_nombre: string;
  titulo: string;
  ocurrio_el: string;
  lugar: string | null;
  paso: string;
  paso_etiqueta: string;
  estado: EstadoCaso;
  responsable: string | null;
  persona: PersonaCaso | null;
  plazo_vencido: boolean;
};
export type PaginaCasos = { total: number; pagina: number; tamano: number; items: CasoFila[] };

export type PlazoCaso = {
  clave: string;
  etiqueta: string;
  vence_el: string;
  estado: "vigente" | "vencido" | "cumplido" | "cumplido_tarde";
  dias_restantes: number | null;
  fuente: string;
  validado: boolean;
};
export type FaltaCaso = { tipo: "campo" | "soporte"; clave: string; etiqueta: string };
export type CasoDetalle = CasoFila & {
  descripcion: string | null;
  datos: Record<string, string | number>;
  anulado_motivo: string | null;
  plazos: PlazoCaso[];
  siguiente: { clave: string; etiqueta: string; faltan: FaltaCaso[] } | null;
  soportes: { id: string; clave: string; titulo: string; url: string }[];
  eventos: { accion: "creado" | "editado" | "avanzo" | "anulado"; de_paso: string | null; a_paso: string | null; nota: string | null; en: string }[];
};

export type ResumenCasos = {
  anio: number;
  total: number;
  abiertos: number;
  cerrados: number;
  anulados: number;
  plazos_vencidos: number;
  por_tipo: { tipo: string; nombre: string; total: number; abiertos: number; cerrados: number }[];
  por_mes: number[];
  dias_incapacidad: { casos_con_dato: number; total: number };
};

export type DatosCaso = {
  tipo?: string;
  titulo: string;
  descripcion?: string | null;
  ocurrio_el: string;
  lugar?: string | null;
  responsable?: string | null;
  /** Se omiten si quien guarda no puede ver a la persona: así no se borra la que ya estaba. */
  empleado_id?: number | null;
  persona_libre?: string | null;
  datos: Record<string, string | number>;
};

const BASE = "/casos";

export const obtenerPermisosCasos = () =>
  pedir<{ gestionar: boolean; personas: boolean }>(api.get(`${BASE}/permisos`), "No se pudieron consultar los permisos.");
export const listarTiposCaso = () => pedir<TipoCaso[]>(api.get(`${BASE}/tipos`), "No se pudieron cargar los tipos de caso.");
export const resumenCasos = (anio: number) =>
  pedir<ResumenCasos>(api.get(`${BASE}/resumen`, { params: { anio } }), "No se pudo cargar el resumen.");
export const listarCasos = (p: { tipo?: string; estado?: string; anio?: number; q?: string; pagina: number; tamano: number }) =>
  pedir<PaginaCasos>(api.get(BASE, { params: { ...p, tipo: p.tipo || undefined, estado: p.estado || undefined, q: p.q || undefined } }), "No se pudieron cargar los casos.");
export const obtenerCaso = (id: string) => pedir<CasoDetalle>(api.get(`${BASE}/${id}`), "No se pudo cargar el caso.");
export const crearCaso = (d: DatosCaso) => pedir<{ id: string; numero: number }>(api.post(BASE, d), "No se pudo registrar el caso.");
export const editarCaso = (id: string, d: DatosCaso) => pedir<void>(api.put(`${BASE}/${id}`, d), "No se pudo guardar el caso.");
export const avanzarCaso = (id: string, nota: string | null) =>
  pedir<{ paso: string }>(api.post(`${BASE}/${id}/avanzar`, { nota }), "No se pudo avanzar el caso.");
export const anularCaso = (id: string, motivo: string) =>
  pedir<void>(api.post(`${BASE}/${id}/anular`, { motivo }), "No se pudo anular el caso.");
export const agregarSoporteCaso = (id: string, s: { clave: string; titulo: string; url: string }) =>
  pedir<{ id: string }>(api.post(`${BASE}/${id}/soportes`, s), "No se pudo agregar el soporte.");
export const quitarSoporteCaso = (id: string, soporteId: string) =>
  pedir<void>(api.delete(`${BASE}/${id}/soportes/${soporteId}`), "No se pudo retirar el soporte.");
export const buscarPersonasCaso = (q: string) =>
  pedir<{ id: number; nombre: string }[]>(api.get(`${BASE}/personas`, { params: { q: q || undefined } }), "No se pudo buscar.");
