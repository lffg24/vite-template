// Indicadores de la empresa activa. Las cifras salen del servidor: aquí no se calcula nada.
import { api } from "@/lib/apiClient";
import { pedir } from "@/lib/pedir";

export type EstadoIndicador = "cumple" | "fuera" | "sin_dato";
export type FichaIndicador = {
  nombre: string;
  grupo: "estructura" | "proceso" | "resultado";
  formula: string;
  fuente: string;
  calculo: string | null;
  requisito: string | null;
  unidad: string;
  constante: number;
  periodicidad: "mensual" | "anual";
  meta: number;
  sentido: "maximo" | "minimo";
  responde: string;
  recibe: string;
  activo: boolean;
};
export type Indicador = FichaIndicador & {
  id: string;
  estado: EstadoIndicador;
  serie: { periodo: string; valor: number | null }[];
};
export type Medicion = {
  periodo: string;
  version: number;
  valor: number;
  numerador: number;
  adicional: number;
  denominador: number;
  meta: number;
  analisis: string;
  motivo_correccion: string | null;
  cerrado_el: string;
};
export type PorCerrar = {
  periodo: string;
  version: number;
  numerador: number | null;
  denominador: number | null;
  numerador_calculado: boolean;
  denominador_calculado: boolean;
  nombre_denominador: string;
  nombre_adicional: string | null;
};
export type DetalleIndicador = Indicador & { mediciones: Medicion[]; por_cerrar: PorCerrar };
export type FichaBase = Pick<
  FichaIndicador, "nombre" | "grupo" | "formula" | "fuente" | "calculo" | "unidad" | "constante" | "periodicidad" | "sentido"
> & { clave: string; estandar: string };
export type Cierre = {
  periodo: string;
  version_vista: number;
  numerador?: number;
  denominador?: number;
  adicional?: number;
  analisis: string;
  motivo?: string;
};
export type PermisosIndicadores = { gestionar: boolean; cerrar: boolean };

const base = "/indicadores";
const fallo = "No pudimos consultar los indicadores.";
const noGuardo = "No pudimos guardar el cambio.";

export const listarIndicadores = () => pedir<Indicador[]>(api.get(base), fallo);
export const obtenerPermisosIndicadores = () => pedir<PermisosIndicadores>(api.get(`${base}/permisos`), fallo);
export const listarFichasBase = () => pedir<FichaBase[]>(api.get(`${base}/base`), fallo);
export const obtenerIndicador = (id: string) => pedir<DetalleIndicador>(api.get(`${base}/${id}`), fallo);
export const guardarFicha = (ficha: FichaIndicador, id?: string) =>
  pedir<{ id: string }>(id ? api.put(`${base}/${id}`, ficha) : api.post(base, ficha), noGuardo);
export const cerrarPeriodo = (id: string, cierre: Cierre) =>
  pedir<{ version: number }>(api.post(`${base}/${id}/cerrar`, cierre), noGuardo);
