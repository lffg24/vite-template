import { api } from "@/lib/apiClient";
import type { FiltrosResultadoCx, ResumenResultadosCx } from "@/types/cxResultados";

/** Conserva el código HTTP: «sin permiso» y «falló» son pantallas distintas. */
export class ErrorResultadosCx extends Error {
  readonly estado?: number;
  constructor(mensaje: string, estado?: number) {
    super(mensaje);
    this.name = "ErrorResultadosCx";
    this.estado = estado;
  }
}

export async function obtenerResultadosCx(filtros: FiltrosResultadoCx, signal?: AbortSignal): Promise<ResumenResultadosCx> {
  try {
    return (await api.get<ResumenResultadosCx>("/cx/resultados", { params: filtros, signal })).data;
  } catch (error) {
    const respuesta = (error as { response?: { data?: { detail?: unknown }; status?: number } }).response;
    const detalle = respuesta?.data?.detail;
    const porOmision =
      respuesta?.status === 403
        ? "No tienes permiso para consultar estos resultados."
        : "No pudimos cargar los resultados CX. Intenta de nuevo.";
    throw new ErrorResultadosCx(typeof detalle === "string" ? detalle : porOmision, respuesta?.status);
  }
}
