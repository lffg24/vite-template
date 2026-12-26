import type { JSONContent } from "@tiptap/react";

export type Pagina<T> = { items: T[]; siguiente: number | null };

/** Subtareas de un padre: se continúa con el cursor que devuelve el servidor. */
export type PaginaSubtareas = { items: IssueGestion[]; siguiente: string | null; total: number; cerradas: number };

export type EspacioGestion = {
  id: string;
  nombre: string;
  estado: string;
  creado_en: string;
  actualizado_en: string;
};

export type ProyectoGestion = {
  id: string;
  espacio_id: string;
  clave: string;
  nombre: string;
  descripcion: string | null;
  estado: string;
  creado_en: string;
  actualizado_en: string;
  /** Mi rol en este proyecto; solo llega al consultar uno. */
  mi_rol?: RolProyectoGestion | null;
};

export type IssueGestion = {
  id: string;
  clave: string;
  numero: number;
  tipo_codigo: string;
  tipo_nombre: string;
  estado_codigo: string;
  estado_nombre: string;
  estado_categoria: "POR_HACER" | "EN_CURSO" | "HECHO" | string;
  padre_issue_id: string | null;
  titulo: string;
  descripcion: string | null;
  prioridad: "BAJA" | "MEDIA" | "ALTA" | "CRITICA";
  asignado_a: number | null;
  /** Fechas ISO `AAAA-MM-DD`. */
  fecha_inicio: string | null;
  fecha_vencimiento: string | null;
  horas_estimadas: number | null;
  /** Clave del issue padre, si lo tiene. */
  padre_clave?: string | null;
  subtareas_total?: number;
  subtareas_cerradas?: number;
  horas_contratadas: number | null;
  /** https, hasta 4096 caracteres. */
  link_entrega: string | null;
  servicio_id: string | null;
  servicio_codigo: string | null;
  servicio_nombre: string | null;
  /** Cliente: una empresa del sistema O una etiqueta libre, nunca las dos. */
  cliente_empresa_id: string | null;
  /** `null` si la empresa existe pero la persona ya no tiene acceso a ella. */
  cliente_empresa_nombre: string | null;
  cliente_empresa_disponible: boolean;
  cliente_etiqueta: string | null;
  /** Correos de contacto del cliente, para notificaciones futuras. */
  cliente_correos: string[];
  /** Descripción con formato (documento del editor). `descripcion` es su texto plano. */
  descripcion_rica: JSONContent | null;
  campos: Record<string, unknown>;
  orden: string;
  version: number;
  estado_registro: string;
  creado_por: number;
  creado_en: string;
  actualizado_en: string;
};

export type DefinicionGestion = {
  profundidad_maxima: number;
  tipos: Array<{ codigo: string; nombre: string; es_subtarea: boolean; archivado: boolean; orden: number }>;
  jerarquia: Array<{ padre: string; hijo: string }>;
  campos: CampoConfiguradoGestion[];
  flujos: Array<{
    tipo: string;
    estados: Array<{ codigo: string; nombre: string; categoria: "POR_HACER" | "EN_CURSO" | "HECHO"; inicial: boolean; archivado: boolean; orden: number }>;
    transiciones: Array<{ desde: string; hacia: string; condiciones: Partial<Record<"campo_requerido" | "comentario_requerido" | "responsable_asignado", boolean>> }>;
    permite_cerrar_con_hijos?: boolean;
  }>;
};

export type CampoConfiguradoGestion = {
  codigo: string;
  tipo: "booleano" | "fecha" | "numero" | "seleccion" | "seleccion_multiple" | "texto" | "texto_largo" | "evidencia";
  etiqueta: string;
  opciones?: string[] | null;
  archivado: boolean;
  orden: number;
  asignaciones: Array<{ tipo: string; requerido: boolean; orden: number }>;
};

export type ConfiguracionGestion = { version: number; definicion: DefinicionGestion };
export type RolProyectoGestion = "ADMIN_PROYECTO" | "MIEMBRO" | "OBSERVADOR";
export type MiembroGestion = { usuario_id: number; rol: RolProyectoGestion; creado_en: string; nombre: string };
export type RolCompartidoGestion = "MIEMBRO" | "OBSERVADOR";
export type ProyectoCompartidoGestion = ProyectoGestion & { espacio_nombre: string; propietario_nombre: string };
export type CandidatoMiembroGestion = { usuario_id: number; nombre: string; email: string | null };

export type ComentarioGestion = {
  id: string;
  autor_id: number;
  nombre: string | null;
  contenido: string;
  version: number;
  creado_en: string;
  actualizado_en: string;
};

export type EventoGestion = {
  id: string;
  tipo: string;
  actor_id: number;
  nombre: string | null;
  anterior: Record<string, unknown> | null;
  nuevo: Record<string, unknown> | null;
  creado_en: string;
};

export type ServicioGestion = { id: string; codigo: string; nombre: string; orden: number };
export type ClienteGestion = { id: string; nombre: string };

/** Campos de la ficha que se editan de a uno. `null` borra el valor. */
export type FichaIssueEditable = Partial<{
  titulo: string;
  descripcion: string | null;
  prioridad: IssueGestion["prioridad"];
  asignado_a: number | null;
  fecha_inicio: string | null;
  fecha_vencimiento: string | null;
  horas_estimadas: number | null;
  horas_contratadas: number | null;
  link_entrega: string | null;
  servicio_id: string | null;
  cliente_empresa_id: string | null;
  cliente_etiqueta: string | null;
  cliente_correos: string[];
  descripcion_rica: JSONContent | null;
  campos: Record<string, unknown>;
}>;

export type FiltrosBusqueda = {
  texto: string; tipos: string; categorias: string; prioridades: string; responsables: string;
  vence_hasta: string; solo_vencidos: boolean;
};
export type OrdenBusqueda = "actualizado" | "vencimiento" | "prioridad" | "clave";
export type FilaBusqueda = {
  id: string; clave: string; titulo: string; tipo_nombre: string; es_subtarea: boolean;
  estado_nombre: string; estado_categoria: "POR_HACER" | "EN_CURSO" | "HECHO"; prioridad: string;
  asignado_a: number | null; asignado_nombre: string | null; fecha_vencimiento: string | null;
};
export type ConteoBusqueda = { clave: string; cantidad: number; nombre?: string | null };
export type ResultadoBusqueda = {
  items: FilaBusqueda[]; total: number; siguiente: number | null;
  resumen: {
    vencidos: number; sin_responsable: number; terminados: number;
    por_estado: ConteoBusqueda[]; por_prioridad: ConteoBusqueda[]; por_responsable: ConteoBusqueda[];
  };
};
export type CambiosEnLote = { prioridad?: string; asignado_a?: number | null; fecha_vencimiento?: string };
export type PeticionLote = { ids: string[]; cambios: CambiosEnLote; estado_destino?: string; comentario?: string; simular: boolean };
export type RespuestaLote = {
  simulado: boolean; cambian: number; sin_cambios: number; con_error: number;
  resultados: Array<{ id: string; clave: string | null; titulo: string | null; estado: "CAMBIA" | "SIN_CAMBIOS" | "ERROR"; motivo: string | null }>;
};
