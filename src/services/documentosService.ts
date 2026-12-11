// Control documental de la empresa de la sesión (el CORE, para cualquier módulo).
import { api } from "@/lib/apiClient";
import { pedir } from "@/lib/pedir";
import type { ContenidoDocumento, DatoAutomatico } from "@/shared/ui/EditorDocumento";
import type { EstadoDocumento } from "@/shared/ui/EncabezadoDocumento";
import type { SeccionDocumento } from "@/shared/ui/SeccionesDocumento";

export type NombrePieza = "sistema" | "tipo" | "proceso" | "centro" | "texto";
export type PiezaCodigo = { pieza: NombrePieza; valor?: string | null };
export type EsquemaCodigo = { piezas: PiezaCodigo[]; separador: string; digitos: number };
export type Sigla = { valor_id: string; clase: "sistema" | "tipo"; codigo: string; etiqueta: string; sigla: string; personalizada: boolean };
export type SeccionPlantilla = { id: string; titulo: string; obligatoria: boolean };

type Cabecera = {
  id: string;
  codigo: string;
  codigo_propio: boolean;
  sistema_etiqueta: string;
  tipo_etiqueta: string;
  clasificacion_etiqueta: string;
  proceso_id: string | null;
  centro_trabajo_id: string | null;
};

export type DocumentoFila = Cabecera & {
  version: number;
  estado: EstadoDocumento;
  titulo: string;
  actualizado_en: string;
  version_vigente: number | null;
};

export type VersionDocumento = {
  numero: number;
  estado: EstadoDocumento;
  titulo: string;
  cambios: string | null;
  revision: number;
  actualizado_en: string;
};

export type DocumentoDetalle = Cabecera & {
  empresa_nombre: string;
  actual: VersionDocumento & { secciones: (SeccionDocumento & { contenido: ContenidoDocumento })[] };
  versiones: VersionDocumento[];
};

export type NuevoDocumento = {
  titulo: string;
  sistema_valor_id: string;
  tipo_valor_id: string;
  proceso_id?: string | null;
  centro_trabajo_id?: string | null;
  codigo?: string | null;
  version_inicial?: number | null;
};

const BASE = "/documentos";

export const obtenerEsquema = () =>
  pedir(api.get<EsquemaCodigo & { propio: boolean }>(`${BASE}/codificacion`), "No pudimos cargar la codificación.");

export const guardarEsquema = (datos: EsquemaCodigo) =>
  pedir(api.put<EsquemaCodigo & { propio: boolean }>(`${BASE}/codificacion`, datos), "No pudimos guardar la codificación.");

/** Qué puede hacer quien mira: el servidor decide; la pantalla solo evita ofrecer lo que va a negar. */
export type PermisosDocumentos = { elaborar: boolean; revisar: boolean; aprobar: boolean; configurar: boolean };

export const obtenerPermisosDocumentos = () =>
  pedir(api.get<PermisosDocumentos>(`${BASE}/permisos`), "No pudimos consultar los permisos.");

export type FlujoTipo = {
  requiere_revision: boolean;
  aprobacion: "interna" | "externa";
  requiere_firma: boolean;
  separar_funciones: boolean;
};
export type FlujoDelTipo = FlujoTipo & { tipo_valor_id: string; codigo: string; etiqueta: string; propio: boolean };
export type PasoFlujo = {
  paso: "elaboro" | "reviso" | "aprobo";
  rol: string;
  hecho: boolean;
  nombre: string | null;
  cargo: string | null;
  metodo: "registro" | "codigo_correo" | null;
  en: string | null;
};
export type FlujoDocumento = {
  estado: EstadoDocumento;
  configuracion: FlujoTipo;
  /** El paso que espera una decisión ahora, si lo hay. */
  turno: "reviso" | "aprobo" | null;
  ultima_devolucion: { nombre: string; motivo: string; en: string } | null;
  pasos: PasoFlujo[];
};
export type ConstanciaExterna = { entidad: string; nombre: string; referencia: string };

export const listarFlujos = () => pedir(api.get<FlujoDelTipo[]>(`${BASE}/flujos`), "No pudimos cargar los flujos.");

export const guardarFlujo = (tipoId: string, datos: FlujoTipo) =>
  pedir(api.put<FlujoDelTipo>(`${BASE}/flujos/${tipoId}`, datos), "No pudimos guardar el flujo.");

export const obtenerFlujo = (id: string, numero: number) =>
  pedir(api.get<FlujoDocumento>(`${BASE}/${id}/flujo`, { params: { numero } }), "No pudimos cargar el flujo del documento.");

export const enviarDocumento = (id: string) =>
  pedir(api.post<FlujoDocumento>(`${BASE}/${id}/enviar`), "No pudimos enviar el documento.");

export const pedirCodigoFirma = (id: string) =>
  pedir(api.post<{ enviado_a: string; minutos: number }>(`${BASE}/${id}/firma/codigo`), "No pudimos enviar el código.");

export const decidirDocumento = (
  id: string,
  datos: { accion: "aprobar" | "devolver"; codigo?: string; motivo?: string; externa?: ConstanciaExterna },
) => pedir(api.post<FlujoDocumento>(`${BASE}/${id}/decidir`, datos), "No pudimos registrar la decisión.");

export const crearNuevaVersion = (id: string, cambios: string) =>
  pedir(api.post<{ numero: number }>(`${BASE}/${id}/nueva-version`, { cambios }), "No pudimos crear la versión.");

export const listarSiglas = () => pedir(api.get<Sigla[]>(`${BASE}/siglas`), "No pudimos cargar los sistemas y tipos.");

export const guardarSigla = (valorId: string, sigla: string | null) =>
  pedir(api.put<Sigla[]>(`${BASE}/siglas/${valorId}`, { sigla }), "No pudimos guardar la sigla.");

export const obtenerPlantilla = (tipoId: string) =>
  pedir(api.get<{ secciones: SeccionPlantilla[]; propia: boolean }>(`${BASE}/plantillas/${tipoId}`), "No pudimos cargar la plantilla.");

export const guardarPlantilla = (tipoId: string, secciones: SeccionPlantilla[]) =>
  pedir(
    api.put<{ secciones: SeccionPlantilla[]; propia: boolean }>(`${BASE}/plantillas/${tipoId}`, { secciones }),
    "No pudimos guardar la plantilla.",
  );

export const siguienteCodigo = (params: {
  sistema_valor_id: string;
  tipo_valor_id: string;
  proceso_id?: string;
  centro_trabajo_id?: string;
}) => pedir(api.get<{ codigo: string }>(`${BASE}/siguiente-codigo`, { params }), "No pudimos calcular el código.");

export const datosAutomaticos = () =>
  pedir(api.get<DatoAutomatico[]>(`${BASE}/datos-automaticos`), "No pudimos cargar los datos de la empresa.");

export const listarDocumentos = (filtros: {
  buscar?: string;
  sistema_valor_id?: string;
  tipo_valor_id?: string;
  estado?: EstadoDocumento;
  cursor?: string | null;
}) =>
  pedir(
    api.get<{ items: DocumentoFila[]; siguiente_cursor: string | null }>(BASE, {
      params: Object.fromEntries(Object.entries(filtros).filter(([, v]) => v)),
    }),
    "No pudimos cargar los documentos.",
  );

export const crearDocumento = (datos: NuevoDocumento) =>
  pedir(api.post<DocumentoDetalle>(BASE, datos), "No pudimos crear el documento.");

export const obtenerDocumento = (id: string, numero?: number) =>
  pedir(
    api.get<DocumentoDetalle>(`${BASE}/${id}`, { params: numero ? { numero } : undefined }),
    "No pudimos abrir el documento.",
  );

/** Código y QR de una versión vigente u obsoleta, para su copia impresa. */
export type VerificacionVersion = {
  codigo: string;
  ruta: string;
  url: string;
  /** Imagen SVG en `data:`, lista para un `<img>`. */
  qr: string;
  documento: string;
  titulo: string;
  numero: number;
  estado: EstadoDocumento;
};
export const obtenerVerificacion = (id: string, numero: number) =>
  pedir(
    api.get<VerificacionVersion>(`${BASE}/${id}/versiones/${numero}/verificacion`, {
      params: { origen: window.location.origin },
    }),
    "No pudimos preparar la verificación de esta copia.",
  );

export const guardarBorrador = (
  id: string,
  datos: { revision: number; titulo: string; secciones: SeccionDocumento[]; cambios: string | null },
) => pedir(api.put<{ revision: number; actualizado_en: string }>(`${BASE}/${id}/borrador`, datos), "No pudimos guardar.");
