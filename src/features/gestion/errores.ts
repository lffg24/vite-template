import { isAxiosError } from "axios";

/** Cuando el servidor rechaza por una versión vieja (otra persona editó antes). */
export const MENSAJE_CONFLICTO =
  "Otra persona actualizó este issue. Cargamos la versión nueva; vuelve a hacer tu cambio.";

export function esConflicto(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 409;
}

/** El motivo, en lenguaje claro, de un fallo de la API de Gestión. */
export function mensajeError(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && typeof detail[0]?.msg === "string") return detail[0].msg;
    if (error.response?.status === 403) return "No tienes acceso a este proyecto o no puedes realizar esta acción.";
    if (error.response?.status === 409) return MENSAJE_CONFLICTO;
    return "No pudimos completar la solicitud. Inténtalo de nuevo.";
  }
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}
