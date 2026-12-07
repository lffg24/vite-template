// Desenvuelve una respuesta del API y deja el motivo del servidor en el error,
// con su código HTTP: así cada pantalla puede mostrarlo o distinguir un 409.
export type ErrorDePeticion = Error & { status?: number };

export async function pedir<T>(peticion: Promise<{ data: T }>, defecto: string): Promise<T> {
  try {
    return (await peticion).data;
  } catch (e) {
    const respuesta = e as { response?: { data?: { detail?: unknown }; status?: number } };
    const detalle = respuesta?.response?.data?.detail;
    throw Object.assign(new Error(typeof detalle === "string" ? detalle : defecto), {
      status: respuesta?.response?.status,
    }) as ErrorDePeticion;
  }
}
