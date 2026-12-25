import type { AnalisisImportacion, ResultadoImportacion } from "@/shared/ui/AsistenteImportacion";
import { api } from "@/lib/apiClient";
import type {
  CandidatoMiembroGestion, FiltrosBusqueda, OrdenBusqueda, PeticionLote, RespuestaLote, ResultadoBusqueda, ProyectoCompartidoGestion, RolCompartidoGestion, ClienteGestion, ComentarioGestion, ConfiguracionGestion, EspacioGestion, EventoGestion, FichaIssueEditable, IssueGestion, MiembroGestion,
  Pagina, PaginaSubtareas, ProyectoGestion, ServicioGestion,
} from "./types";

const BASE = "/gestion/espacios";
const PERSONAL = "/gestion/personal/espacios";
const LIMITE = 50;
/** Subtareas por tanda: la ventana de un issue no carga más de las que se miran. */
export const SUBTAREAS_POR_TANDA = 10;
export const COMENTARIOS_POR_TANDA = 10;
export type AmbitoGestion = "empresa" | "personal";

export async function listarEspaciosGestion(signal?: AbortSignal) {
  const { data } = await api.get<Pagina<EspacioGestion>>(BASE, {
    params: { limite: LIMITE }, signal,
  });
  return data;
}

export async function crearEspacioGestion(nombre: string) {
  const { data } = await api.post<EspacioGestion>(BASE, { nombre });
  return data;
}

export async function listarEspaciosGestionPersonales(signal?: AbortSignal) {
  const { data } = await api.get<Pagina<EspacioGestion>>(PERSONAL, { params: { limite: LIMITE }, signal });
  return data;
}

export async function crearEspacioGestionPersonal(nombre: string) {
  const { data } = await api.post<EspacioGestion>(PERSONAL, { nombre });
  return data;
}

export async function listarProyectosGestionPersonales(espacioId: string, signal?: AbortSignal) {
  const { data } = await api.get<Pagina<ProyectoGestion>>(`${PERSONAL}/${espacioId}/proyectos`, { params: { limite: LIMITE }, signal });
  return data;
}

export async function crearProyectoGestionPersonal(
  espacioId: string,
  payload: Pick<ProyectoGestion, "clave" | "nombre" | "descripcion">,
) {
  const { data } = await api.post<ProyectoGestion>(`${PERSONAL}/${espacioId}/proyectos`, payload);
  return data;
}

export async function listarProyectosGestion(espacioId: string, signal?: AbortSignal) {
  const { data } = await api.get<Pagina<ProyectoGestion>>(`${BASE}/${espacioId}/proyectos`, {
    params: { limite: LIMITE }, signal,
  });
  return data;
}

export async function crearProyectoGestion(
  espacioId: string,
  payload: Pick<ProyectoGestion, "clave" | "nombre" | "descripcion">,
) {
  const { data } = await api.post<ProyectoGestion>(`${BASE}/${espacioId}/proyectos`, payload);
  return data;
}

const rutaProyecto = (espacioId: string, proyectoId: string, ambito: AmbitoGestion = "empresa") =>
  `${ambito === "personal" ? PERSONAL : BASE}/${espacioId}/proyectos/${proyectoId}`;

export async function obtenerProyectoGestion(espacioId: string, proyectoId: string, signal?: AbortSignal, ambito: AmbitoGestion = "empresa") {
  const { data } = await api.get<ProyectoGestion>(rutaProyecto(espacioId, proyectoId, ambito), { signal });
  return data;
}

export async function obtenerConfiguracionGestion(espacioId: string, signal?: AbortSignal, ambito: AmbitoGestion = "empresa") {
  const ruta = ambito === "personal" ? `${PERSONAL}/${espacioId}/configuracion` : `${BASE}/${espacioId}/configuracion`;
  const { data } = await api.get<ConfiguracionGestion>(ruta, { signal });
  return data;
}

export async function actualizarConfiguracionGestion(
  espacioId: string,
  versionEsperada: number,
  definicion: ConfiguracionGestion["definicion"],
  ambito: AmbitoGestion = "empresa",
) {
  const ruta = ambito === "personal" ? `${PERSONAL}/${espacioId}/configuracion` : `${BASE}/${espacioId}/configuracion`;
  const { data } = await api.put<ConfiguracionGestion>(ruta, {
    version_esperada: versionEsperada,
    definicion,
  });
  return data;
}

export async function listarSubtareasGestion(
  espacioId: string, proyectoId: string, issueId: string,
  opciones: { cursor?: string | null; ocultarCerradas?: boolean; signal?: AbortSignal } = {},
  ambito: AmbitoGestion = "empresa",
) {
  const { data } = await api.get<PaginaSubtareas>(
    `${rutaProyecto(espacioId, proyectoId, ambito)}/issues/${issueId}/subtareas`,
    {
      params: {
        limite: SUBTAREAS_POR_TANDA, cursor: opciones.cursor || undefined,
        ocultar_cerradas: opciones.ocultarCerradas || undefined,
      },
      signal: opciones.signal,
    },
  );
  return data;
}

/** Los issues del tablero. Las subtareas no vienen: se piden al abrir su padre. */
export async function listarIssuesGestion(
  espacioId: string, proyectoId: string, signal?: AbortSignal, ambito: AmbitoGestion = "empresa", desde = 0,
  conSubtareas = false,
) {
  const { data } = await api.get<Pagina<IssueGestion>>(`${rutaProyecto(espacioId, proyectoId, ambito)}/issues`, {
    params: { limite: LIMITE, ...(conSubtareas ? {} : { sin_subtareas: true }), ...(desde ? { desde } : {}) }, signal,
  });
  return data;
}

export async function obtenerIssueGestion(espacioId: string, proyectoId: string, issueId: string, ambito: AmbitoGestion = "empresa") {
  const { data } = await api.get<IssueGestion>(`${rutaProyecto(espacioId, proyectoId, ambito)}/issues/${issueId}`);
  return data;
}

export async function crearIssueGestion(
  espacioId: string,
  proyectoId: string,
  payload: {
    tipo_codigo: string;
    titulo: string;
    descripcion?: string;
    prioridad: IssueGestion["prioridad"];
    padre_issue_id?: string;
    campos?: Record<string, unknown>;
  } & Omit<FichaIssueEditable, "titulo" | "descripcion" | "prioridad" | "campos">,
  ambito: AmbitoGestion = "empresa",
) {
  const { data } = await api.post<IssueGestion>(
    `${rutaProyecto(espacioId, proyectoId, ambito)}/issues`, payload,
  );
  return data;
}

export async function analizarImportacionGestion(
  espacioId: string, proyectoId: string, contenido: string, ambito: AmbitoGestion = "empresa",
) {
  const { data } = await api.post<AnalisisImportacion>(
    `${rutaProyecto(espacioId, proyectoId, ambito)}/importaciones/analizar`, { contenido }, { timeout: 120000 },
  );
  return data;
}

export async function importarIssuesGestion(
  espacioId: string,
  proyectoId: string,
  payload: { contenido: string; mapeo: Array<string | null>; tipo_por_defecto: string; simular: boolean },
  ambito: AmbitoGestion = "empresa",
) {
  const { data } = await api.post<ResultadoImportacion>(
    `${rutaProyecto(espacioId, proyectoId, ambito)}/importaciones`, payload, { timeout: 120000 },
  );
  return data;
}

export async function editarIssueGestion(
  espacioId: string,
  proyectoId: string,
  issueId: string,
  /** Solo se envía lo que cambia; `null` borra el valor. */
  payload: { version_esperada: number } & FichaIssueEditable,
  ambito: AmbitoGestion = "empresa",
) {
  const { data } = await api.patch<IssueGestion>(
    `${rutaProyecto(espacioId, proyectoId, ambito)}/issues/${issueId}`, payload,
  );
  return data;
}

export async function transicionarIssueGestion(
  espacioId: string, proyectoId: string, issueId: string,
  payload: { version_esperada: number; estado_destino: string; comentario?: string },
  ambito: AmbitoGestion = "empresa",
) {
  const { data } = await api.post<IssueGestion>(
    `${rutaProyecto(espacioId, proyectoId, ambito)}/issues/${issueId}/transiciones`, payload,
  );
  return data;
}

export async function listarMiembrosGestion(espacioId: string, proyectoId: string, signal?: AbortSignal, desde = 0, ambito: AmbitoGestion = "empresa") {
  const { data } = await api.get<Pagina<MiembroGestion>>(`${rutaProyecto(espacioId, proyectoId, ambito)}/${ambito === "personal" ? "asignables" : "miembros"}`, {
    params: { limite: LIMITE, desde }, signal,
  });
  return data;
}

export async function buscarCandidatosMiembroGestion(
  espacioId: string, proyectoId: string, consulta: string, signal?: AbortSignal, cursor = 0,
) {
  const { data } = await api.get<Pagina<CandidatoMiembroGestion>>(
    `${rutaProyecto(espacioId, proyectoId)}/miembros/candidatos`,
    { params: { q: consulta, limite: 20, cursor }, signal },
  );
  return data;
}

export async function asignarMiembroGestion(
  espacioId: string, proyectoId: string, usuarioId: number, rol: MiembroGestion["rol"],
) {
  const { data } = await api.put<MiembroGestion>(`${rutaProyecto(espacioId, proyectoId)}/miembros`, {
    usuario_id: usuarioId, rol,
  });
  return data;
}

export async function quitarMiembroGestion(espacioId: string, proyectoId: string, usuarioId: number) {
  await api.delete(`${rutaProyecto(espacioId, proyectoId)}/miembros/${usuarioId}`);
}

export async function listarComentariosGestion(
  espacioId: string, proyectoId: string, issueId: string, signal?: AbortSignal, ambito: AmbitoGestion = "empresa", desde = 0,
) {
  const { data } = await api.get<Pagina<ComentarioGestion>>(
    `${rutaProyecto(espacioId, proyectoId, ambito)}/issues/${issueId}/comentarios`,
    { params: { limite: COMENTARIOS_POR_TANDA, ...(desde ? { desde } : {}) }, signal },
  );
  return data;
}

export async function crearComentarioGestion(espacioId: string, proyectoId: string, issueId: string, contenido: string, ambito: AmbitoGestion = "empresa") {
  const { data } = await api.post<ComentarioGestion>(
    `${rutaProyecto(espacioId, proyectoId, ambito)}/issues/${issueId}/comentarios`, { contenido },
  );
  return data;
}

export async function listarHistorialGestion(
  espacioId: string, proyectoId: string, issueId: string, signal?: AbortSignal, ambito: AmbitoGestion = "empresa", desde = 0,
) {
  const { data } = await api.get<Pagina<EventoGestion>>(
    `${rutaProyecto(espacioId, proyectoId, ambito)}/issues/${issueId}/historial`,
    { params: { limite: COMENTARIOS_POR_TANDA, ...(desde ? { desde } : {}) }, signal },
  );
  return data;
}

/** Servicios prestados: lista global de la plataforma (solo lectura por ahora). */
export async function listarServiciosGestion(signal?: AbortSignal) {
  const { data } = await api.get<{ items: ServicioGestion[] }>("/gestion/catalogos/servicios", { signal });
  return data.items;
}

/** Empresas del sistema a las que la persona tiene acceso hoy. */
export async function buscarClientesGestion(consulta: string, signal?: AbortSignal) {
  const { data } = await api.get<{ items: ClienteGestion[] }>("/gestion/catalogos/clientes", {
    params: { q: consulta || undefined, limite: 20 }, signal,
  });
  return data.items;
}

/** Proyectos personales que otras personas compartieron conmigo. */
export async function listarCompartidosGestion(signal?: AbortSignal) {
  const { data } = await api.get<Pagina<ProyectoCompartidoGestion>>("/gestion/personal/compartidos", {
    params: { limite: LIMITE }, signal,
  });
  return data.items;
}

export async function compartirProyectoGestion(
  espacioId: string, proyectoId: string, email: string, rol: RolCompartidoGestion,
) {
  const { data } = await api.put<MiembroGestion>(`${rutaProyecto(espacioId, proyectoId, "personal")}/miembros`, { email, rol });
  return data;
}

export async function cambiarRolInvitadoGestion(
  espacioId: string, proyectoId: string, usuarioId: number, rol: RolCompartidoGestion,
) {
  const { data } = await api.patch<MiembroGestion>(`${rutaProyecto(espacioId, proyectoId, "personal")}/miembros/${usuarioId}`, { rol });
  return data;
}

export async function retirarInvitadoGestion(espacioId: string, proyectoId: string, usuarioId: number) {
  await api.delete(`${rutaProyecto(espacioId, proyectoId, "personal")}/miembros/${usuarioId}`);
}

/**
 * El equipo del proyecto. Incluye observadores para poder nombrarlos; quién
 * puede quedar a cargo lo filtra `asignables`.
 */
export async function listarAsignablesGestion(
  espacioId: string, proyectoId: string, signal?: AbortSignal, ambito: AmbitoGestion = "empresa",
) {
  const ruta = ambito === "personal"
    ? `${PERSONAL}/${espacioId}/proyectos/${proyectoId}/asignables`
    : `${rutaProyecto(espacioId, proyectoId)}/miembros`;
  const { data } = await api.get<Pagina<MiembroGestion>>(ruta, { params: { limite: LIMITE }, signal });
  return data.items;
}

/** Los filtros vacíos no viajan; el servidor admite listas. */
function parametrosDeBusqueda(filtros: FiltrosBusqueda, orden: OrdenBusqueda) {
  const parametros = new URLSearchParams({ orden });
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== "" && valor !== false) parametros.set(clave, String(valor));
  }
  return parametros;
}

export async function buscarIssuesGestion(
  espacioId: string, proyectoId: string, filtros: FiltrosBusqueda, orden: OrdenBusqueda,
  desde: number, limite: number, ambito: AmbitoGestion = "empresa", signal?: AbortSignal,
) {
  const parametros = parametrosDeBusqueda(filtros, orden);
  parametros.set("desde", String(desde));
  parametros.set("limite", String(limite));
  const { data } = await api.get<ResultadoBusqueda>(
    `${rutaProyecto(espacioId, proyectoId, ambito)}/busqueda`, { params: parametros, signal },
  );
  return data;
}

export async function exportarIssuesGestion(
  espacioId: string, proyectoId: string, filtros: FiltrosBusqueda, orden: OrdenBusqueda, ambito: AmbitoGestion = "empresa",
) {
  const { data } = await api.get<Blob>(`${rutaProyecto(espacioId, proyectoId, ambito)}/busqueda/exportar`, {
    params: parametrosDeBusqueda(filtros, orden), responseType: "blob",
  });
  return data;
}

export async function cambiarIssuesEnLoteGestion(
  espacioId: string, proyectoId: string, peticion: PeticionLote, ambito: AmbitoGestion = "empresa",
) {
  const { data } = await api.post<RespuestaLote>(`${rutaProyecto(espacioId, proyectoId, ambito)}/cambios-masivos`, peticion);
  return data;
}
