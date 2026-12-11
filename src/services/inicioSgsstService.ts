// Inicio del SG-SST de la empresa de la sesión: cifras de varias pantallas en una lectura.
//
// El servidor autoriza cada sección con el permiso de su pantalla: la que no puedes ver
// llega como `null` (no como cero). No hay puntaje: la calificación 0312 espera la
// validación del profesional y `calificacion` llega siempre `null`.
import { api } from "@/lib/apiClient";
import { pedir } from "@/lib/pedir";

export type Razon = { valor: number | null; n: number };
export type TonoSiguiente = "peligro" | "atencion" | "info";

export type InicioMapa = {
  anio: number;
  total: number;
  listos: number;
  pendientes: number;
  no_aplica: number;
  avance: Razon;
  por_fase: { codigo: string; nombre: string; total: number; listos: number; avance: Razon }[];
  ruta: string;
};
export type InicioProgramas = {
  anio: number;
  programas: number;
  programadas: number;
  hechas: number;
  atrasadas: number;
  cumplimiento_a_la_fecha: Razon;
  con_atrasos: { id: string; nombre: string; atrasadas: number }[];
  ruta: string;
};
export type InicioExamenes = {
  total: number;
  estados: { vigente: number; por_vencer: number; vencido: number; sin_examen: number };
  cobertura: { valor: number | null; n: number; cubiertas: number };
  ruta: string;
};
export type InicioDocumentos = { vigentes: number; en_flujo: number; ruta: string };
export type Siguiente = { titulo: string; contexto: string; tono: TonoSiguiente; ruta: string };

export type InicioSgsst = {
  hoy: string;
  mapa: InicioMapa | null;
  programas: InicioProgramas | null;
  examenes: InicioExamenes | null;
  documentos: InicioDocumentos | null;
  siguientes: Siguiente[];
  calificacion: null;
};

export const obtenerInicioSgsst = () =>
  pedir(api.get<InicioSgsst>("/sgsst/inicio"), "No pudimos cargar el inicio.");
