// Cómo se nombra y se pinta cada estado del reporte, en un solo sitio.
import type { TonoPill } from "@/shared/ui/Pill";
import { formatearCifra, type TonoDato } from "@/shared/ui/reporte";
import type { CuentasReporte, EstadoResultado, SituacionReporte } from "@/types/capacitacionesReportes";

export const SITUACIONES: { clave: SituacionReporte; etiqueta: string; tono: TonoDato }[] = [
  { clave: "COMPLETADO", etiqueta: "Completado", tono: "exito" },
  { clave: "EN_CURSO", etiqueta: "En curso", tono: "info" },
  { clave: "SIN_EMPEZAR", etiqueta: "Sin empezar", tono: "atencion" },
  { clave: "INVITACION_VENCIDA", etiqueta: "Invitación vencida", tono: "peligro" },
  { clave: "CONSTANCIA_ANULADA", etiqueta: "Constancia anulada", tono: "neutro" },
];

export const RESULTADO: Record<EstadoResultado, { etiqueta: string; tono: Extract<TonoPill, "exito" | "atencion" | "peligro"> }> = {
  REPROBADA: { etiqueta: "Reprobada", tono: "peligro" },
  PUEDE_REINTENTAR: { etiqueta: "Puede reintentar", tono: "atencion" },
  APROBADA: { etiqueta: "Aprobada", tono: "exito" },
};

export const escribirPorcentaje = (valor: number | null) => formatearCifra(valor, { decimales: 1, sufijo: " %" });

/** La cuenta que sostiene el porcentaje, o por qué no hay porcentaje. */
export function escribirCuenta(g: CuentasReporte): string {
  const lista = g.convocatorias ? `${g.completadas} de ${g.convocatorias} convocatorias` : "Sin lista de convocados";
  return g.por_enlace ? `${lista} · por enlace: ${g.por_enlace_terminaron} de ${g.por_enlace} terminaron` : lista;
}

const MES = new Intl.DateTimeFormat("es-CO", { month: "short", timeZone: "UTC" });
export const escribirMes = (mes: string) =>
  `${MES.format(new Date(`${mes}-15T12:00:00Z`)).replace(".", "")} ${mes.slice(0, 4)}`;

/** Las píldoras de segundo nivel miden lo que se puede pulsar. */
export const PILDORAS = "[&>button]:min-h-11";
