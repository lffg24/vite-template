// Parametría y estructura organizacional de la empresa de la sesión.
// La empresa nunca viaja en la petición: la toma el servidor.
import { api } from "@/lib/apiClient";
import { pedir } from "@/lib/pedir";

export type ValorCatalogo = {
  id: string;
  codigo: string;
  etiqueta: string;
  orden: number;
  vigente_desde: string;
  vigente_hasta: string | null;
  propio: boolean;
  vigente: boolean;
};

export type Centro = {
  id: string;
  codigo: string;
  nombre: string;
  activo: boolean;
  tipo_valor_id: string;
  tipo_etiqueta: string;
  clase_riesgo_valor_id: string;
  clase_riesgo_etiqueta: string;
  municipio_id: number | null;
  direccion: string | null;
};

export type Proceso = {
  id: string;
  codigo: string;
  nombre: string;
  activo: boolean;
  tipo_valor_id: string;
  tipo_etiqueta: string;
  padre_id: string | null;
  subprocesos: number | null;
};

export type AreaUbicada = {
  area_id: number;
  nombre: string;
  activo: boolean;
  centro_trabajo_id: string | null;
  centro_trabajo: string | null;
  proceso_id: string | null;
  proceso: string | null;
};

export type Pagina<T, C = string> = { items: T[]; siguiente_cursor: C | null };

export type DatosCentro = {
  codigo: string;
  nombre: string;
  tipo_valor_id: string;
  clase_riesgo_valor_id: string;
  municipio_id: number | null;
  direccion: string | null;
};

export type DatosProceso = { codigo: string; nombre: string; tipo_valor_id: string; padre_id: string | null };

const BASE = "/estructura";

export const listarValores = (catalogo: string, incluirDeprecados = false) =>
  pedir(
    api.get<ValorCatalogo[]>(`${BASE}/catalogos/${catalogo}/valores`, {
      params: { incluir_deprecados: incluirDeprecados || undefined },
    }),
    "No pudimos cargar el catálogo.",
  );

export const crearValor = (catalogo: string, datos: { codigo: string; etiqueta: string }) =>
  pedir(api.post<ValorCatalogo>(`${BASE}/catalogos/${catalogo}/valores`, datos), "No pudimos crear el valor.");

export const editarValor = (id: string, cambios: { etiqueta?: string; vigente_hasta?: string | null }) =>
  pedir(api.patch<ValorCatalogo>(`${BASE}/valores/${id}`, cambios), "No pudimos guardar el valor.");

type Filtros = { buscar?: string; activo?: boolean | null; cursor?: string | null; padre_id?: string | null };

const parametros = ({ buscar, activo, cursor, padre_id }: Filtros) => ({
  buscar: buscar || undefined,
  activo: activo ?? undefined,
  cursor: cursor ?? undefined,
  padre_id: padre_id ?? undefined,
});

export const listarCentros = (filtros: Filtros = {}) =>
  pedir(api.get<Pagina<Centro>>(`${BASE}/centros`, { params: parametros(filtros) }), "No pudimos cargar los centros.");

export function guardarCentro(id: string | null, datos: DatosCentro) {
  if (id === null) return pedir(api.post<Centro>(`${BASE}/centros`, datos), "No pudimos crear el centro.");
  // El código no cambia: el servidor rechaza que se envíe al editar.
  const { codigo: _, ...cambios } = datos;
  return pedir(api.put<Centro>(`${BASE}/centros/${id}`, cambios), "No pudimos guardar el centro.");
}

export const listarProcesos = (filtros: Filtros = {}) =>
  pedir(api.get<Pagina<Proceso>>(`${BASE}/procesos`, { params: parametros(filtros) }), "No pudimos cargar los procesos.");

export function guardarProceso(id: string | null, datos: DatosProceso) {
  if (id === null) return pedir(api.post<Proceso>(`${BASE}/procesos`, datos), "No pudimos crear el proceso.");
  const { codigo: _, ...cambios } = datos;
  return pedir(api.put<Proceso>(`${BASE}/procesos/${id}`, cambios), "No pudimos guardar el proceso.");
}

export const cambiarEstado = (tipo: "centros" | "procesos", id: string, activo: boolean) =>
  pedir(api.patch(`${BASE}/${tipo}/${id}/estado`, { activo }), "No pudimos cambiar el estado.");

export const listarAreas = (cursor: number | null = null) =>
  pedir(
    api.get<Pagina<AreaUbicada, number>>(`${BASE}/areas`, { params: { cursor: cursor ?? undefined } }),
    "No pudimos cargar las áreas.",
  );

export const ubicarArea = (areaId: number, datos: { centro_trabajo_id: string | null; proceso_id: string | null }) =>
  pedir(api.put<AreaUbicada>(`${BASE}/areas/${areaId}`, datos), "No pudimos ubicar el área.");

// Cargos y áreas: maestras de la plataforma que el módulo gestiona con su propio permiso.
export type TipoMaestra = "cargos" | "areas";
export type Maestra = { id: number; nombre: string; detalle: string | null; activo: boolean; area_id?: number | null };

export const listarMaestra = (tipo: TipoMaestra, filtros: { buscar?: string; activo?: boolean | null; cursor?: number | null } = {}) =>
  pedir(
    api.get<Pagina<Maestra, number>>(`${BASE}/maestras/${tipo}`, {
      params: { buscar: filtros.buscar || undefined, activo: filtros.activo ?? undefined, cursor: filtros.cursor ?? undefined },
    }),
    tipo === "cargos" ? "No pudimos cargar los cargos." : "No pudimos cargar las áreas.",
  );

export function guardarMaestra(tipo: TipoMaestra, id: number | null, datos: { nombre: string; detalle: string | null; area_id?: number | null }) {
  const que = tipo === "cargos" ? "el cargo" : "el área";
  if (id === null) return pedir(api.post<Maestra>(`${BASE}/maestras/${tipo}`, datos), `No pudimos crear ${que}.`);
  return pedir(api.put<Maestra>(`${BASE}/maestras/${tipo}/${id}`, datos), `No pudimos guardar ${que}.`);
}

export const cambiarEstadoMaestra = (tipo: TipoMaestra, id: number, activo: boolean) =>
  pedir(api.patch<Maestra>(`${BASE}/maestras/${tipo}/${id}/estado`, { activo }), "No pudimos cambiar el estado.");

/** Qué puede hacer quien mira: el servidor decide; la pantalla solo evita ofrecer lo que va a negar. */
export const obtenerPermisosEstructura = () =>
  pedir(api.get<{ gestionar: boolean }>(`${BASE}/permisos`), "No pudimos consultar los permisos.");
