// Contrato de `GET /capacitaciones/reportes`. Las cuentas y los porcentajes llegan
// calculados: `null` es «no hay de qué sacar el porcentaje», nunca 0.

export type SituacionReporte =
  | "COMPLETADO"
  | "EN_CURSO"
  | "SIN_EMPEZAR"
  | "INVITACION_VENCIDA"
  | "CONSTANCIA_ANULADA";

export type EstadoResultado = "APROBADA" | "PUEDE_REINTENTAR" | "REPROBADA";

export interface CuentasReporte {
  total: number;
  /** Solo con lista de convocados. Es el denominador del cumplimiento. */
  convocatorias: number;
  completadas: number;
  cumplimiento: number | null;
  /** Cursos por enlace de grupo: se cuentan, no aportan al porcentaje. */
  por_enlace: number;
  por_enlace_terminaron: number;
  situaciones: Record<SituacionReporte, number>;
}

export type MesReporte = CuentasReporte & { mes: string };
export type GrupoReporte = CuentasReporte & { id: string; nombre: string };

export interface MedidasEvaluacion {
  respondidas: number;
  estados: Record<EstadoResultado, number>;
  aprobacion: number | null;
  aprobacion_primer_intento: number | null;
  nota_promedio: number | null;
}

export type EvaluacionReporte = MedidasEvaluacion & {
  id: string;
  curso_id: string;
  curso: string;
  evaluacion: string;
};

export interface PreguntaReporte {
  id: string;
  curso_id: string;
  curso: string;
  evaluacion: string;
  enunciado: string;
  respuestas: number;
  fallos: number;
  /** `null` con menos respuestas que el mínimo. */
  porcentaje_fallo: number | null;
}

/** Por qué se compara y se filtra. */
export type DimensionReporte = "curso" | "cargo" | "area" | "sede";

export interface ReporteCapacitacion {
  empresa: string;
  generado_en: string;
  periodo: { desde: string | null; hasta: string | null };
  personas: number;
  cumplimiento: CuentasReporte & {
    mensual: MesReporte[];
    por_curso: GrupoReporte[];
    por_cargo: GrupoReporte[];
    por_area: GrupoReporte[];
    por_sede: GrupoReporte[];
  };
  evaluaciones: MedidasEvaluacion & {
    por_evaluacion: EvaluacionReporte[];
    preguntas: PreguntaReporte[];
    preguntas_total: number;
    minimo_respuestas_pregunta: number;
  };
  opciones: Record<DimensionReporte, { id: string; nombre: string }[]>;
}

export interface ResultadoEvaluacion {
  participante_id: string;
  nombres: string | null;
  apellidos: string | null;
  tipo_documento: string;
  numero_documento: string;
  cargo: string | null;
  curso_id: string;
  curso: string;
  leccion_id: string;
  evaluacion: string;
  mejor_puntaje: number;
  nota_minima: number | null;
  intentos: number;
  intentos_max: number;
  estado: EstadoResultado;
  ultimo_intento: string;
}

export interface ResultadosEvaluacion {
  filas: ResultadoEvaluacion[];
  total: number;
  pagina: number;
  por_pagina: number;
}

export interface FiltrosReporte {
  desde?: string;
  hasta?: string;
  curso_id?: string;
  cargo?: string;
  area?: string;
  sede?: string;
}
