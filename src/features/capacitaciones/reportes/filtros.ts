// El corte del reporte vive en la URL: se comparte, se recarga y se vuelve atrás sin
// perder lo que se estaba mirando.
import { isoLocal } from "@/shared/ui/DatePicker";
import type { FiltrosReporte } from "@/types/capacitacionesReportes";

export const PERIODOS = [
  { valor: "todo", etiqueta: "Todo el período" },
  { valor: "30", etiqueta: "Últimos 30 días" },
  { valor: "90", etiqueta: "Últimos 90 días" },
  { valor: "365", etiqueta: "Últimos 12 meses" },
  { valor: "rango", etiqueta: "Rango personalizado" },
] as const;

/** Lo que recorta datos. `vista`, `estado` y `pagina` no. */
export const CLAVES_DE_FILTRO = ["periodo", "desde", "hasta", "curso", "cargo", "area", "sede"] as const;

export function filtrosDesdeUrl(url: URLSearchParams, hoy: Date = new Date()): FiltrosReporte {
  const filtros: FiltrosReporte = {};
  const curso = url.get("curso");
  if (curso) filtros.curso_id = curso;
  for (const clave of ["cargo", "area", "sede"] as const) {
    const valor = url.get(clave);
    if (valor) filtros[clave] = valor;
  }

  const periodo = url.get("periodo");
  if (periodo === "rango") {
    const desde = url.get("desde");
    const hasta = url.get("hasta");
    if (desde) filtros.desde = desde;
    if (hasta) filtros.hasta = hasta;
  } else if (periodo && ["30", "90", "365"].includes(periodo)) {
    const desde = new Date(hoy);
    desde.setDate(desde.getDate() - (Number(periodo) - 1));
    filtros.desde = isoLocal(desde);
    filtros.hasta = isoLocal(hoy);
  }
  return filtros;
}
