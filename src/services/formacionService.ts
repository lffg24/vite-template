// Formación por cargo de la empresa de la sesión: qué exige cada cargo y quién lo tiene vigente.
//
// Lo que viene de Capacitaciones lo trae el servidor por su puerto; aquí solo se lee. Una celda
// `sin_fuente` quiere decir «no se pudo consultar con tu rol», no «falta».
import { api } from "@/lib/apiClient";
import { pedir } from "@/lib/pedir";

export type EstadoFormacion = "vigente" | "por_vencer" | "vencido" | "en_curso" | "convocado" | "falta" | "sin_fuente";
export type Estados = Record<EstadoFormacion, number>;
export type Cobertura = { valor: number | null; n: number; cumplen: number };
export type EstadoCapacitaciones = { registrada: boolean; disponible: boolean; ruta: string | null };

export type Cargo = { cargo_id: number; cargo: string; personas: number };
export type CatalogosFormacion = { estados: EstadoFormacion[]; por_vencer_dias: number; max_requisitos: number; cargos: Cargo[] };
export type Curso = { id: string; titulo: string; categoria: string; vigencia_meses: number | null };
export type Fuentes = { capacitaciones: EstadoCapacitaciones & { nombre?: string; cursos: Curso[] } };

export type ResumenFormacion = {
  hoy: string;
  celdas: number;
  estados: Estados;
  cobertura: Cobertura;
  por_cargo: { cargo_id: number; cargo: string; personas: number; requisitos: number; estados: Estados; cobertura: Cobertura }[];
  cargos_sin_requisitos: Cargo[];
  capacitaciones: EstadoCapacitaciones;
};

export type Requisito = {
  id: string;
  cargo_id: number;
  cargo: string;
  fuente: "CAPACITACIONES" | "MANUAL";
  curso_id: string | null;
  nombre: string;
  vigencia_meses: number | null;
};
export type Celda = { estado: EstadoFormacion; vence_el: string | null; origen: "manual" | null };
export type FilaMatriz = {
  empleado_id: number;
  cedula: string | null;
  nombre: string;
  cargo_id: number;
  celdas: Record<string, Celda>;
  cumplidas: number;
  aplicables: number;
};
export type Matriz = {
  cargo: string;
  cargo_id: number;
  requisitos: Requisito[];
  filas: FilaMatriz[];
  total: number;
  pagina: number;
  tamano: number;
  estados: Estados;
  cobertura: Cobertura;
  capacitaciones: EstadoCapacitaciones;
};
export type RegistroManual = { id: string; fecha: string; vence_el: string | null; soporte_url: string | null };

const BASE = "/formacion";

export const obtenerPermisosFormacion = () => pedir(api.get<{ gestionar: boolean }>(`${BASE}/permisos`), "No pudimos cargar tus permisos.");
export const obtenerCatalogosFormacion = () => pedir(api.get<CatalogosFormacion>(`${BASE}/catalogos`), "No pudimos cargar los cargos.");
export const obtenerFuentesFormacion = () => pedir(api.get<Fuentes>(`${BASE}/fuentes`), "No pudimos consultar Capacitaciones.");
export const obtenerResumenFormacion = () => pedir(api.get<ResumenFormacion>(`${BASE}/resumen`), "No pudimos cargar el resumen.");
export const obtenerMatrizFormacion = (f: { cargo_id: number; q?: string; estado?: string; pagina: number; tamano: number }) =>
  pedir(api.get<Matriz>(`${BASE}/matriz`, { params: f }), "No pudimos cargar la matriz.");
export const crearRequisito = (d: { cargo_id: number; fuente: "CAPACITACIONES" | "MANUAL"; curso_id?: string; nombre?: string; vigencia_meses?: number | null }) =>
  pedir<{ id: string }>(api.post(`${BASE}/requisitos`, d), "No se pudo guardar el requisito.");
export const eliminarRequisito = (id: string) => pedir<void>(api.delete(`${BASE}/requisitos/${id}`), "No se pudo quitar el requisito.");
export const listarRegistrosFormacion = (requisito_id: string, empleado_id: number) =>
  pedir(api.get<RegistroManual[]>(`${BASE}/registros`, { params: { requisito_id, empleado_id } }), "No pudimos cargar el historial.");
export const crearRegistroFormacion = (d: { requisito_id: string; empleado_id: number; fecha: string; vence_el?: string | null; soporte_url?: string | null }) =>
  pedir<{ id: string }>(api.post(`${BASE}/registros`, d), "No se pudo guardar el registro.");
export const eliminarRegistroFormacion = (id: string) => pedir<void>(api.delete(`${BASE}/registros/${id}`), "No se pudo quitar el registro.");
export const listarRequisitos = () => pedir(api.get<Requisito[]>(`${BASE}/requisitos`), "No pudimos cargar los requisitos.");
