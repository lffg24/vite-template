// Reportes de Capacitaciones. Las tres llamadas reciben el mismo filtro, así que la
// pantalla, el listado de resultados y el Excel hablan del mismo corte.
import { api } from "@/lib/apiClient";
import { errorApi } from "@/services/capacitacionesService";
import type {
  EstadoResultado, FiltrosReporte, ReporteCapacitacion, ResultadosEvaluacion,
} from "@/types/capacitacionesReportes";

const RUTA = "/capacitaciones/reportes";

export async function obtenerReporte(filtros: FiltrosReporte): Promise<ReporteCapacitacion> {
  try {
    return (await api.get<ReporteCapacitacion>(RUTA, { params: filtros })).data;
  } catch (e) {
    throw errorApi(e, "No pudimos cargar el reporte.");
  }
}

export async function obtenerResultados(
  filtros: FiltrosReporte,
  opciones: { estado?: EstadoResultado; pagina: number; por_pagina: number },
): Promise<ResultadosEvaluacion> {
  try {
    return (await api.get<ResultadosEvaluacion>(`${RUTA}/resultados`, { params: { ...filtros, ...opciones } })).data;
  } catch (e) {
    throw errorApi(e, "No pudimos cargar los resultados por persona.");
  }
}

/** Al pedir un archivo, el error también llega como archivo: hay que abrirlo para leerlo. */
async function conDetalleLegible(e: unknown): Promise<unknown> {
  const respuesta = (e as { response?: { status?: number; data?: unknown } })?.response;
  if (!(respuesta?.data instanceof Blob)) return e;
  try {
    return { response: { status: respuesta.status, data: JSON.parse(await respuesta.data.text()) } };
  } catch {
    return { response: { status: respuesta.status } };
  }
}

export async function descargarReporteExcel(filtros: FiltrosReporte): Promise<void> {
  let archivo: Blob;
  try {
    archivo = (await api.get<Blob>(`${RUTA}/excel`, { params: filtros, responseType: "blob" })).data;
  } catch (e) {
    throw errorApi(await conDetalleLegible(e), "No pudimos preparar el Excel.");
  }
  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = "reporte-capacitaciones.xlsx";
  enlace.click();
  URL.revokeObjectURL(url);
}
