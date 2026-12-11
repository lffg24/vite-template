// Programas con cronograma de la empresa de la sesión (el CORE, para cualquier módulo).
import { api } from "@/lib/apiClient";
import { pedir } from "@/lib/pedir";

export type EstadoMes = "programada" | "hecha" | "atrasada";
export type Razon = { valor: number | null; n: number };

export type Bloque = {
  programadas: number;
  hechas: number;
  atrasadas: number;
  por_hacer: number;
  cumplimiento_a_la_fecha: Razon;
};
export type Corte = Bloque & { nombre: string };
export type CortePorMes = Bloque & { mes: number };
export type MetricasPrograma = Bloque & {
  anio: number;
  cumplimiento_del_anio: Razon;
  puntualidad: Razon;
  por_mes: CortePorMes[];
  por_ciclo: Corte[];
  por_responsable: Corte[];
  /** Por número de estándar de la Resolución 0312 al que sirve cada actividad. */
  por_estandar: Corte[];
};

export type IndicadorCodigo = "cumplimiento_a_la_fecha" | "cumplimiento_del_anio" | "puntualidad";
export type Indicador = { codigo: IndicadorCodigo; nombre: string; descripcion: string };

export type ProgramaResumen = {
  id: string;
  clave: string;
  nombre: string;
  anio: number;
  objetivo: string | null;
  /** Meta en porcentaje entero (1 a 100) y la cifra con la que se mide. */
  meta_porcentaje: number | null;
  indicador_codigo: IndicadorCodigo | null;
  indicador_nombre: string | null;
  metricas: MetricasPrograma;
};

/** Lo que la fuente vinculada ya registró en un mes aún sin marcar. Solo una sugerencia. */
export type Sugerida = { fecha: string; cantidad: number };
export type MesActividad = { estado: EstadoMes; ejecutado_en: string | null; observacion: string | null; sugerida?: Sugerida };
/** `consultado` falso = no se pudo consultar la fuente; no significa que no se hizo. */
export type VinculoActividad = { modulo: string; clave: string; nombre: string; ruta: string | null; consultado: boolean };
export type FuenteVinculable = {
  modulo: string;
  nombre: string;
  ruta: string;
  consultado: boolean;
  opciones: { clave: string; nombre: string }[];
};
export type ActividadPrograma = {
  id: string;
  nombre: string;
  ciclo: string | null;
  responsable: string | null;
  recursos: string | null;
  evidencia: string | null;
  estandar: string | null;
  vinculo: VinculoActividad | null;
  /** Clave: mes 1 a 12. Si falta, ese mes no se programó. */
  meses: Record<string, MesActividad>;
};
export type ProgramaDetalle = Omit<ProgramaResumen, "metricas"> & {
  actividades: ActividadPrograma[];
  metricas: MetricasPrograma;
};

export type PlantillaPrograma = { codigo: string; nombre: string; descripcion: string; actividades: number };
export type PermisosProgramas = { gestionar: boolean; ejecutar: boolean };

export type NuevoPrograma = {
  clave: string;
  anio: number;
  nombre: string;
  objetivo?: string | null;
  meta_porcentaje?: number | null;
  indicador_codigo?: IndicadorCodigo | null;
  plantilla?: string | null;
};
export type DatosActividad = {
  nombre: string;
  ciclo?: string | null;
  responsable?: string | null;
  recursos?: string | null;
  evidencia?: string | null;
  estandar?: string | null;
  vinculo_modulo?: string | null;
  vinculo_clave?: string | null;
  meses: number[];
};

const BASE = "/programas";

export const obtenerPermisosProgramas = () =>
  pedir<PermisosProgramas>(api.get(`${BASE}/permisos`), "No se pudieron consultar los permisos.");
export const listarVinculos = () =>
  pedir<FuenteVinculable[]>(api.get(`${BASE}/vinculos`), "No se pudieron cargar las fuentes.");
export const listarPlantillas = () =>
  pedir<PlantillaPrograma[]>(api.get(`${BASE}/plantillas`), "No se pudieron cargar las plantillas.");
export const listarProgramas = (anio: number) =>
  pedir<ProgramaResumen[]>(api.get(BASE, { params: { anio } }), "No se pudieron cargar los programas.");
export const obtenerPrograma = (id: string) =>
  pedir<ProgramaDetalle>(api.get(`${BASE}/${id}`), "No se pudo cargar el programa.");
export type EstandarPrograma = { codigo: string; nombre: string };
export const listarEstandares = () =>
  pedir<EstandarPrograma[]>(api.get(`${BASE}/estandares`), "No se pudieron cargar los estándares.");
export const listarIndicadores = () =>
  pedir<Indicador[]>(api.get(`${BASE}/indicadores`), "No se pudieron cargar los indicadores.");
export const crearPrograma = (datos: NuevoPrograma) =>
  pedir<{ id: string }>(api.post(BASE, datos), "No se pudo crear el programa.");
export const editarPrograma = (id: string, datos: Pick<NuevoPrograma, "nombre" | "objetivo" | "meta_porcentaje" | "indicador_codigo">) =>
  pedir<void>(api.put(`${BASE}/${id}`, datos), "No se pudo guardar el programa.");
export const crearActividad = (programa: string, datos: DatosActividad) =>
  pedir<{ id: string }>(api.post(`${BASE}/${programa}/actividades`, datos), "No se pudo crear la actividad.");
export const editarActividad = (programa: string, actividad: string, datos: DatosActividad) =>
  pedir<void>(api.put(`${BASE}/${programa}/actividades/${actividad}`, datos), "No se pudo guardar la actividad.");
export const retirarActividad = (programa: string, actividad: string) =>
  pedir<void>(api.delete(`${BASE}/${programa}/actividades/${actividad}`), "No se pudo retirar la actividad.");
export const registrarEjecucion = (programa: string, actividad: string, mes: number, fecha: string | null, observacion?: string) =>
  pedir<void>(
    api.put(`${BASE}/${programa}/actividades/${actividad}/meses/${mes}`, { fecha, observacion: observacion || null }),
    "No se pudo registrar la ejecución.",
  );
