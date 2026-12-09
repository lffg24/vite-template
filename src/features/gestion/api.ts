import { api } from "@/lib/apiClient";
import type {
  CandidatoMiembroGestion, ComentarioGestion, ConfiguracionGestion, EspacioGestion, EventoGestion, IssueGestion, MiembroGestion,
  Pagina, ProyectoGestion,
} from "./types";

const BASE = "/gestion/espacios";
const PERSONAL = "/gestion/personal/espacios";
const LIMITE = 50;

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

const rutaProyecto = (espacioId: string, proyectoId: string) =>
  `${BASE}/${espacioId}/proyectos/${proyectoId}`;

export async function obtenerProyectoGestion(espacioId: string, proyectoId: string, signal?: AbortSignal) {
  const { data } = await api.get<ProyectoGestion>(rutaProyecto(espacioId, proyectoId), { signal });
  return data;
}

export async function obtenerConfiguracionGestion(espacioId: string, signal?: AbortSignal) {
  const { data } = await api.get<ConfiguracionGestion>(`${BASE}/${espacioId}/configuracion`, { signal });
  return data;
}

export async function actualizarConfiguracionGestion(
  espacioId: string,
  versionEsperada: number,
  definicion: ConfiguracionGestion["definicion"],
) {
  const { data } = await api.put<ConfiguracionGestion>(`${BASE}/${espacioId}/configuracion`, {
    version_esperada: versionEsperada,
    definicion,
  });
  return data;
}

export async function listarIssuesGestion(espacioId: string, proyectoId: string, signal?: AbortSignal) {
  const { data } = await api.get<Pagina<IssueGestion>>(`${rutaProyecto(espacioId, proyectoId)}/issues`, {
    params: { limite: LIMITE }, signal,
  });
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
  },
) {
  const { data } = await api.post<IssueGestion>(
    `${rutaProyecto(espacioId, proyectoId)}/issues`, payload,
  );
  return data;
}

export async function editarIssueGestion(
  espacioId: string,
  proyectoId: string,
  issueId: string,
  payload: {
    version_esperada: number;
    titulo: string;
    descripcion: string | null;
    prioridad: IssueGestion["prioridad"];
    campos: Record<string, unknown>;
  },
) {
  const { data } = await api.patch<IssueGestion>(
    `${rutaProyecto(espacioId, proyectoId)}/issues/${issueId}`, payload,
  );
  return data;
}

export async function transicionarIssueGestion(
  espacioId: string, proyectoId: string, issueId: string,
  payload: { version_esperada: number; estado_destino: string },
) {
  const { data } = await api.post<IssueGestion>(
    `${rutaProyecto(espacioId, proyectoId)}/issues/${issueId}/transiciones`, payload,
  );
  return data;
}

export async function listarMiembrosGestion(espacioId: string, proyectoId: string, signal?: AbortSignal, desde = 0) {
  const { data } = await api.get<Pagina<MiembroGestion>>(`${rutaProyecto(espacioId, proyectoId)}/miembros`, {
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
  espacioId: string, proyectoId: string, issueId: string, signal?: AbortSignal,
) {
  const { data } = await api.get<Pagina<ComentarioGestion>>(
    `${rutaProyecto(espacioId, proyectoId)}/issues/${issueId}/comentarios`,
    { params: { limite: LIMITE }, signal },
  );
  return data;
}

export async function crearComentarioGestion(espacioId: string, proyectoId: string, issueId: string, contenido: string) {
  const { data } = await api.post<ComentarioGestion>(
    `${rutaProyecto(espacioId, proyectoId)}/issues/${issueId}/comentarios`, { contenido },
  );
  return data;
}

export async function listarHistorialGestion(
  espacioId: string, proyectoId: string, issueId: string, signal?: AbortSignal,
) {
  const { data } = await api.get<Pagina<EventoGestion>>(
    `${rutaProyecto(espacioId, proyectoId)}/issues/${issueId}/historial`,
    { params: { limite: LIMITE }, signal },
  );
  return data;
}
