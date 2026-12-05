// El estado de la pantalla de resultados vive en la URL: se puede compartir,
// volver atrás y recargar sin perder el corte que se estaba mirando.
import { isoLocal } from "@/shared/ui/DatePicker";
import type { FiltrosResultadoCx, TipoIndicadorCx } from "@/types/cxResultados";

export const PERIODOS = [
  { valor: "todo", etiqueta: "Todo el período" },
  { valor: "30", etiqueta: "Últimos 30 días" },
  { valor: "90", etiqueta: "Últimos 90 días" },
  { valor: "365", etiqueta: "Últimos 12 meses" },
  { valor: "rango", etiqueta: "Rango personalizado" },
] as const;

export const FILTROS_ID = ["encuesta_id", "campana_id", "sede_id", "servicio_id", "punto_id"] as const;
export type ClaveFiltroId = (typeof FILTROS_ID)[number];

/** Parámetros de la URL que recortan datos. `vista`, `dim` o `a`/`b` no. */
export const CLAVES_DE_FILTRO = [...FILTROS_ID, "periodo", "desde", "hasta", "indicador", "n"];

export const N_MINIMO_POR_OMISION = 5;

export function filtrosDesdeUrl(url: URLSearchParams, hoy: Date = new Date()): FiltrosResultadoCx {
  const n = Number(url.get("n"));
  const filtros: FiltrosResultadoCx = {
    n_minimo: Number.isInteger(n) && n >= 1 && n <= 1000 ? n : N_MINIMO_POR_OMISION,
  };
  for (const clave of FILTROS_ID) {
    const valor = url.get(clave);
    if (valor) filtros[clave] = valor;
  }
  const indicador = url.get("indicador");
  if (indicador) filtros.tipo_indicador = indicador as TipoIndicadorCx;

  const periodo = url.get("periodo") ?? "todo";
  if (periodo === "rango") {
    const desde = url.get("desde");
    const hasta = url.get("hasta");
    if (desde) filtros.desde = desde;
    if (hasta) filtros.hasta = hasta;
  } else if (["30", "90", "365"].includes(periodo)) {
    const desde = new Date(hoy);
    desde.setDate(desde.getDate() - (Number(periodo) - 1));
    filtros.desde = isoLocal(desde);
    filtros.hasta = isoLocal(hoy);
  }
  return filtros;
}
