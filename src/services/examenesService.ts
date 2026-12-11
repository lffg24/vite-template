// Exámenes médicos ocupacionales de la empresa de la sesión.
//
// Son datos de salud: el servidor pide un permiso propio y el listado nunca trae
// el texto de las restricciones (solo la ficha de una persona, que queda auditada).
import { api } from "@/lib/apiClient";
import { pedir } from "@/lib/pedir";

export type EstadoExamen = "vigente" | "por_vencer" | "vencido" | "sin_examen";
export type Opcion = { valor: string; etiqueta: string };
export type CatalogosExamenes = {
  tipos: Opcion[];
  conceptos: Opcion[];
  enfasis: Opcion[];
  periodicidad_por_defecto: number;
  por_vencer_dias: number;
};

export type PersonaExamen = {
  empleado_id: number;
  cedula: string | null;
  nombre: string;
  cargo_id: number | null;
  cargo: string | null;
  estado: EstadoExamen;
  tipo_evaluacion: string | null;
  fecha_examen: string | null;
  proxima_fecha: string | null;
  concepto: string | null;
  tiene_restricciones: boolean;
  recomendaciones_enviadas: boolean | null;
};
export type PaginaPersonas = { total: number; pagina: number; tamano: number; items: PersonaExamen[] };

export type ResumenExamenes = {
  total: number;
  estados: Record<EstadoExamen, number>;
  cobertura: { valor: number | null; cubiertas: number; n: number };
  con_restricciones: number;
  recomendaciones_pendientes: number;
  conceptos: Record<string, number>;
  por_cargo: { cargo_id: number | null; cargo: string; total: number; cubiertas: number; cobertura: number | null }[];
  vencimientos: { mes: string; cantidad: number }[];
};

export type Evaluacion = {
  id: string;
  tipo_evaluacion: string;
  fecha_examen: string;
  proxima_fecha: string | null;
  concepto: string;
  enfasis: string[];
  restricciones: string | null;
  recomendaciones: string | null;
  recomendaciones_enviadas: boolean;
  entidad: string | null;
  soporte_url: string | null;
  origen: string;
};
export type FichaExamenes = {
  persona: { empleado_id: number; cedula: string | null; nombre: string; cargo_id: number | null; cargo: string | null };
  estado: EstadoExamen;
  perfil: { periodicidad_meses: number; enfasis: string[]; definido: boolean };
  historial: Evaluacion[];
};

export type DatosEvaluacion = {
  tipo_evaluacion: string;
  fecha_examen: string;
  proxima_fecha?: string | null;
  concepto: string;
  enfasis: string[];
  restricciones?: string | null;
  recomendaciones?: string | null;
  recomendaciones_enviadas: boolean;
  entidad?: string | null;
  soporte_url?: string | null;
};

export type PerfilCargo = {
  cargo_id: number;
  cargo: string;
  colaboradores: number;
  definido: boolean;
  periodicidad_meses: number;
  enfasis: string[];
};

export type ResultadoFila = "CREA" | "EXISTE" | "SIN_COLABORADOR" | "RECHAZADA" | "DUPLICADA";
export type VistaPreviaExamenes = {
  resumen: Record<ResultadoFila | "total", number>;
  filas: { fila: number; cedula: string; resultado: ResultadoFila; error: string | null; colaborador: string | null; fecha_examen: string | null; concepto: string | null }[];
  truncada: boolean;
  cedulas_sin_colaborador: string[];
  archivo_hash: string;
};

export type FiltrosPersonas = {
  q?: string;
  estado?: EstadoExamen | "";
  cargo_id?: number | "";
  con_restricciones?: boolean;
  pagina?: number;
  tamano?: number;
};

const BASE = "/examenes";

export const obtenerPermisosExamenes = () =>
  pedir<{ gestionar: boolean }>(api.get(`${BASE}/permisos`), "No se pudieron consultar los permisos.");
export const obtenerCatalogosExamenes = () =>
  pedir<CatalogosExamenes>(api.get(`${BASE}/catalogos`), "No se pudieron cargar las opciones.");
export const obtenerResumenExamenes = () =>
  pedir<ResumenExamenes>(api.get(`${BASE}/resumen`), "No se pudo cargar el resumen.");
export const listarPersonasExamenes = (f: FiltrosPersonas) =>
  pedir<PaginaPersonas>(
    api.get(`${BASE}/personas`, {
      params: {
        q: f.q || undefined,
        estado: f.estado || undefined,
        cargo_id: f.cargo_id === "" ? undefined : f.cargo_id,
        con_restricciones: f.con_restricciones || undefined,
        pagina: f.pagina,
        tamano: f.tamano,
      },
    }),
    "No se pudo cargar a los colaboradores.",
  );
export const obtenerFichaExamenes = (empleadoId: number) =>
  pedir<FichaExamenes>(api.get(`${BASE}/personas/${empleadoId}`), "No se pudo cargar la ficha.");
export const crearEvaluacion = (empleadoId: number, datos: DatosEvaluacion) =>
  pedir<{ id: string }>(api.post(`${BASE}/evaluaciones`, { empleado_id: empleadoId, ...datos }), "No se pudo registrar la evaluación.");
export const editarEvaluacion = (id: string, datos: DatosEvaluacion) =>
  pedir<void>(api.put(`${BASE}/evaluaciones/${id}`, datos), "No se pudo guardar la evaluación.");
export const eliminarEvaluacion = (id: string) =>
  pedir<void>(api.delete(`${BASE}/evaluaciones/${id}`), "No se pudo eliminar la evaluación.");
export const listarPerfilesExamenes = () =>
  pedir<PerfilCargo[]>(api.get(`${BASE}/perfiles`), "No se pudieron cargar los perfiles.");
export const guardarPerfilExamenes = (cargoId: number, periodicidad_meses: number, enfasis: string[]) =>
  pedir<void>(api.put(`${BASE}/perfiles/${cargoId}`, { periodicidad_meses, enfasis }), "No se pudo guardar el perfil.");

const subir = <T,>(ruta: string, archivo: File, defecto: string) => {
  const cuerpo = new FormData();
  cuerpo.append("archivo", archivo);
  return pedir<T>(api.post(`${BASE}/importacion/${ruta}`, cuerpo), defecto);
};
export const analizarExamenes = (archivo: File) =>
  subir<VistaPreviaExamenes>("analizar", archivo, "No pudimos leer el archivo.");
export const aplicarExamenes = (archivo: File) =>
  subir<{ creadas: number; omitidas: number; total: number }>("aplicar", archivo, "No pudimos importar el archivo.");
