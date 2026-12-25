// Vencimientos de la empresa activa: cada fuente responde en vivo y dice si pudo.
import { api } from "@/lib/apiClient";
import { pedir } from "@/lib/pedir";

export type EstadoVencimiento = "vencido" | "por_vencer";
export type Situacion = "consultada" | "sin_consultar" | "sin_permiso" | "apagada";
export type Vencimiento = {
  fuente: string;
  fuente_nombre: string;
  ruta: string;
  referencia: string;
  titulo: string;
  detalle: string;
  fecha: string;
  responsable: string | null;
  estado: EstadoVencimiento;
};
export type ResumenFuente = {
  fuente: string;
  nombre: string;
  ruta: string;
  situacion: Situacion;
  dias_anticipacion: number;
  vencidos: number | null;
  por_vencer: number | null;
};
export type PaginaVencimientos = { total: number; elementos: Vencimiento[]; fuentes: ResumenFuente[] };
export type ParametroFuente = { fuente: string; nombre: string; dias_anticipacion: number; activo: boolean };

const base = "/vencimientos";
const fallo = "No pudimos consultar los vencimientos.";

export const listarVencimientos = (filtros: { fuente: string; estado: string; pagina: number; tamano: number }) =>
  pedir<PaginaVencimientos>(
    api.get(base, { params: { ...filtros, fuente: filtros.fuente || undefined, estado: filtros.estado || undefined } }),
    fallo,
  );
export const obtenerPermisosVencimientos = () => pedir<{ configurar: boolean }>(api.get(`${base}/permisos`), fallo);
export const listarParametros = () => pedir<ParametroFuente[]>(api.get(`${base}/parametros`), fallo);
export const guardarParametro = (p: ParametroFuente) =>
  pedir<unknown>(
    api.put(`${base}/parametros/${p.fuente}`, { dias_anticipacion: p.dias_anticipacion, activo: p.activo }),
    "No pudimos guardar el ajuste.",
  );
