// Tableros de cifras (el CORE): el de la empresa de la sesión, sus cifras y su personalización.
import { api } from "@/lib/apiClient";
import { pedir } from "@/lib/pedir";

export type TipoCifra = "kpi" | "tendencia" | "composicion" | "ranking";
export type FormaMetrica = "valor" | "serie" | "desglose";
export type UnidadMetrica = "conteo" | "porcentaje" | "dias";
export type MetaCifra = { valor: number; sentido: "minimo" | "maximo" };

export type FichaMetrica = {
  clave: string;
  nombre: string;
  descripcion: string;
  grupo: string;
  unidad: UnidadMetrica;
  formas: FormaMetrica[];
  ruta: string | null;
  sentido: "mas_es_mejor" | "menos_es_mejor" | null;
};

export type DefinicionCifra = {
  id: string;
  tipo: TipoCifra;
  metrica: string;
  titulo: string | null;
  ancho: number;
  meta: MetaCifra | null;
};
export type DefinicionTablero = { version: number; widgets: DefinicionCifra[] };
export type Tablero = { clave: string; nombre: string; definicion: DefinicionTablero; personalizado: boolean };

export type PuntoSerie = { mes: number; clave: string; etiqueta: string; valor: number | null; n: number };
export type ParteDesglose = { clave: string; etiqueta: string; valor: number; tono: "marca" | "exito" | "atencion" | "peligro" | "info" | "neutro" };

/** Una cifra ya calculada por el servidor. `valor` nulo es «sin dato», nunca cero. */
export type CifraCalculada = Omit<DefinicionCifra, "metrica"> & {
  metrica: FichaMetrica | null;
  anio: number;
  estado: "ok" | "sin_datos" | "sin_permiso" | "error";
  valor?: number | null;
  n?: number;
  serie?: PuntoSerie[] | null;
  desglose?: ParteDesglose[] | null;
  contexto?: string | null;
  mensaje?: string;
};

const BASE = "/tableros";

export const obtenerPermisosTableros = () =>
  pedir<{ configurar: boolean }>(api.get(`${BASE}/permisos`), "No se pudieron consultar los permisos.");
export const listarMetricas = () => pedir<FichaMetrica[]>(api.get(`${BASE}/metricas`), "No se pudieron cargar las cifras.");
export const obtenerTablero = (clave: string) => pedir<Tablero>(api.get(`${BASE}/${clave}`), "No se pudo cargar el tablero.");
export const calcularTablero = (clave: string, anio: number) =>
  pedir<{ anio: number; widgets: CifraCalculada[] }>(api.get(`${BASE}/${clave}/datos`, { params: { anio } }), "No se pudieron calcular las cifras.");
export const guardarTablero = (clave: string, nombre: string | null, definicion: DefinicionTablero) =>
  pedir<Tablero>(api.put(`${BASE}/${clave}`, { nombre, definicion }), "No se pudo guardar el tablero.");
export const restaurarTablero = (clave: string) => pedir<void>(api.delete(`${BASE}/${clave}`), "No se pudo restaurar el tablero.");
