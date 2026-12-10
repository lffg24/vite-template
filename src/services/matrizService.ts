// Matriz valorada de la empresa de la sesión (el CORE; cada módulo la monta en su
// ruta). Las columnas, el método y los controles los define el servidor.
import { api } from "@/lib/apiClient";
import { pedir } from "@/lib/pedir";

import type { Metodo, Resultado } from "@/features/matriz/valoracion";

export type CampoMatriz = {
  codigo: string;
  etiqueta: string;
  clase: "texto" | "si_no" | "entero" | "lista" | "lista_dependiente" | "catalogo" | "catalogo_multiple";
  obligatorio: boolean;
  opciones: string[];
  depende_de: string | null;
  opciones_por_valor: Record<string, string[]>;
  /** Bloque del formato al que pertenece; la pantalla agrupa por él. */
  grupo: string | null;
};

export type DefinicionMatriz = {
  codigo: string;
  nombre: string;
  metodo: Metodo;
  campos: CampoMatriz[];
  /** Cada fila debe indicar qué cargos están expuestos. */
  exige_cargos: boolean;
  jerarquia: string[];
  jerarquia_complementaria: string | null;
  motivos_revision: { codigo: string; nombre: string }[];
};

export type ConfiguracionMatriz = {
  alcance: "empresa" | "centro";
  agrupacion: "proceso" | "area" | "ambos";
  requiere_aprobacion: boolean;
  sin_responsable: "advierte" | "bloquea";
  riesgo_residual: boolean;
};

export type EstadoVersion = "borrador" | "en_aprobacion" | "vigente" | "reemplazada";
/** «inicial» o uno de los que declara el tipo de matriz. */
export type Motivo = string;

export type Advertencia = { codigo: string; mensaje: string; filas: string[] };

export type VersionMatriz = {
  numero: number;
  estado: EstadoVersion;
  motivo: Motivo;
  participantes: string | null;
  publicado_en: string | null;
  revisar_antes: string | null;
  advertencias: Advertencia[];
  revision_vencida: boolean;
};

export type PortadaMatriz = {
  definicion: DefinicionMatriz;
  configuracion: ConfiguracionMatriz;
  referencias: {
    centros: { id: string; nombre: string }[];
    procesos: { id: string; nombre: string }[];
    areas: { id: number; nombre: string }[];
    cargos: { id: number; nombre: string }[];
  };
  matrices: { id: string; centro_trabajo_id: string | null; centro: string | null }[];
  permisos: { elaborar: boolean; aprobar: boolean; configurar: boolean };
};

export type Ejecucion = { ejecutado: boolean; nota: string | null; autor: string; cuando: string };

export type ControlFila = {
  id?: string;
  jerarquia: string;
  descripcion: string;
  responsable: string;
  fecha: string | null;
  ejecucion?: Ejecucion | null;
};

export type DatosFila = Record<string, string | number | boolean | string[] | null>;

export type CuerpoFila = {
  centro_trabajo_id: string;
  proceso_id: string | null;
  area_id: number | null;
  cargos: number[];
  datos: DatosFila;
  valoracion: Record<string, number | null>;
  /** Cómo quedaría después de los controles; vacío si la empresa no lo valora. */
  valoracion_residual: Record<string, number | null>;
  controles: Omit<ControlFila, "ejecucion">[];
};

export type FilaMatriz = Omit<CuerpoFila, "controles"> & {
  id: string;
  linaje_id: string;
  resultado: Resultado | null;
  resultado_residual: Resultado | null;
  controles: ControlFila[];
};

export type DetalleMatriz = {
  id: string;
  centro_trabajo_id: string | null;
  versiones: VersionMatriz[];
  version: VersionMatriz;
  metodo: Metodo;
  filas: FilaMatriz[];
  comunicaciones: { fecha: string; soporte_url: string; nota: string | null; autor: string }[];
};

export type PasoHistoria = {
  numero: number;
  estado: EstadoVersion;
  publicado_en: string | null;
  resultado: Resultado | null;
  resultado_residual: Resultado | null;
};

export type Revision = { bloqueos: Advertencia[]; advertencias: Advertencia[] };

const una = (base: string, id: string) => `${base}/matrices/${id}`;

export const obtenerPortada = (base: string) =>
  pedir(api.get<PortadaMatriz>(base), "No pudimos cargar la matriz.");

export const guardarConfiguracion = (base: string, datos: ConfiguracionMatriz) =>
  pedir(api.put<void>(`${base}/configuracion`, datos), "No pudimos guardar la configuración.");

/** Las listas de la empresa para las columnas que se eligen en vez de escribirse. */
export type CatalogosMatriz = Record<string, string[]>;

export const obtenerCatalogos = (base: string) =>
  pedir(api.get<CatalogosMatriz>(`${base}/catalogos`), "No pudimos cargar las listas.");

/** Registra un valor nuevo en la lista de la empresa; devuelve cómo quedó guardado. */
export const registrarValor = (base: string, campo: string, valor: string) =>
  pedir(api.post<{ valor: string }>(`${base}/catalogos`, { campo, valor }), "No pudimos registrar el valor.");

export const crearMatriz = (base: string, centro_trabajo_id: string | null) =>
  pedir(api.post<{ id: string }>(`${base}/matrices`, { centro_trabajo_id }), "No pudimos crear la matriz.");

export const obtenerMatriz = (base: string, id: string, version?: number) =>
  pedir(api.get<DetalleMatriz>(una(base, id), { params: { version } }), "No pudimos cargar la matriz.");

export const guardarFila = (base: string, id: string, filaId: string | null, cuerpo: CuerpoFila) =>
  pedir(
    filaId ? api.put<void>(`${una(base, id)}/filas/${filaId}`, cuerpo) : api.post<void>(`${una(base, id)}/filas`, cuerpo),
    "No pudimos guardar la fila.",
  );

export const retirarFila = (base: string, id: string, filaId: string) =>
  pedir(api.delete<void>(`${una(base, id)}/filas/${filaId}`), "No pudimos retirar la fila.");

export const obtenerRevision = (base: string, id: string) =>
  pedir(api.get<Revision>(`${una(base, id)}/revision`), "No pudimos revisar la matriz.");

export const cambiarEstado = (base: string, id: string, accion: "publicar" | "enviar" | "devolver") =>
  pedir(api.post<void>(`${una(base, id)}/${accion}`), "No pudimos cambiar el estado.");

export const abrirVersion = (base: string, id: string, motivo: Motivo, participantes: string | null) =>
  pedir(api.post<void>(`${una(base, id)}/versiones`, { motivo, participantes }), "No pudimos abrir la versión.");

export const guardarParticipantes = (base: string, id: string, participantes: string | null) =>
  pedir(api.put<void>(`${una(base, id)}/participantes`, { participantes }), "No pudimos guardar los participantes.");

export const registrarEjecucion = (base: string, id: string, controlId: string, ejecutado: boolean) =>
  pedir(api.post<void>(`${una(base, id)}/controles/${controlId}/ejecucion`, { ejecutado }), "No pudimos registrar la ejecución.");

export const registrarComunicacion = (base: string, id: string, datos: { fecha: string; soporte_url: string; nota: string | null }) =>
  pedir(api.post<void>(`${una(base, id)}/comunicaciones`, datos), "No pudimos registrar la comunicación.");

export const obtenerHistoria = (base: string, id: string, linaje: string) =>
  pedir(api.get<PasoHistoria[]>(`${una(base, id)}/lineas/${linaje}`), "No pudimos cargar la historia.");
