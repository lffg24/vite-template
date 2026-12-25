// Acciones de mejora de la empresa activa. El motor es del CORE.
import { api } from "@/lib/apiClient";
import { pedir } from "@/lib/pedir";

export type PasoAccion = "por_iniciar" | "en_ejecucion" | "por_verificar" | "cerrada";
export type TipoAccion = "correctiva" | "preventiva" | "mejora";
export type Accion = {
  id: string;
  numero: number;
  tipo: TipoAccion;
  titulo: string;
  paso: PasoAccion;
  origen: { tipo: string; id: string | null; rotulo: string; ruta: string | null };
  responsable: string;
  vence_el: string;
  vence_original: string;
  vencida: boolean;
  causa: string | null;
  ejecucion: string | null;
  verificacion: string | null;
  version: number;
  la_hizo_usted: boolean;
};
export type EventoAccion = {
  tipo: string;
  de_paso: PasoAccion | null;
  a_paso: PasoAccion | null;
  nota: string | null;
  en: string;
  autor: string;
};
export type DetalleAccion = Accion & { misma_persona: boolean; historial: EventoAccion[] };
export type PermisosAcciones = { gestionar: boolean; verificar: boolean };
export type NuevaAccion = {
  tipo: TipoAccion;
  titulo: string;
  responsable: string;
  vence_el: string;
  origen_tipo?: string;
  origen_id?: string;
};

const base = "/acciones";
const fallo = "No pudimos consultar las acciones.";
const noGuardo = "No pudimos guardar el cambio.";

export const listarAcciones = () => pedir<Accion[]>(api.get(base), fallo);
export const obtenerPermisosAcciones = () => pedir<PermisosAcciones>(api.get(`${base}/permisos`), fallo);
export const obtenerAccion = (id: string) => pedir<DetalleAccion>(api.get(`${base}/${id}`), fallo);
export const obtenerOrigen = (tipo: string, id: string) =>
  pedir<{ tipo: string; id: string; rotulo: string }>(
    api.get(`${base}/origen`, { params: { tipo, id } }),
    "No encontramos de dónde sale la acción.",
  );
export const crearAccion = (datos: NuevaAccion) => pedir<{ id: string }>(api.post(base, datos), noGuardo);
export const avanzarAccion = (id: string, version: number, nota: string) =>
  pedir<unknown>(api.post(`${base}/${id}/avanzar`, { version, nota }), noGuardo);
export const verificarAccion = (id: string, version: number, eficaz: boolean, nota: string) =>
  pedir<unknown>(api.post(`${base}/${id}/verificar`, { version, eficaz, nota }), noGuardo);
export const reprogramarAccion = (id: string, version: number, vence_el: string, motivo: string) =>
  pedir<unknown>(api.post(`${base}/${id}/fecha`, { version, vence_el, motivo }), noGuardo);
export const anularAccion = (id: string, version: number, motivo: string) =>
  pedir<unknown>(api.post(`${base}/${id}/anular`, { version, motivo }), noGuardo);
