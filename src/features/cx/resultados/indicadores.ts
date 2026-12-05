// Cómo se nombra, se escala y se escribe cada indicador CX en pantalla. No
// calcula ninguno: las fórmulas viven en `backend/hseq/cx/medicion.py`.
import { formatearCifra, type TonoDato } from "@/shared/ui/reporte";
import type { DimensionCx, GrupoNpsCx, TipoIndicadorCx } from "@/types/cxResultados";

export const NOMBRE_INDICADOR: Record<TipoIndicadorCx, string> = {
  NPS_RELACIONAL: "NPS relacional",
  NPS_EXPERIENCIA: "NPS de experiencia",
  CSAT: "CSAT",
  CES: "CES",
};

export const esNps = (tipo: TipoIndicadorCx) => tipo === "NPS_RELACIONAL" || tipo === "NPS_EXPERIENCIA";

export function dominioDe(tipo: TipoIndicadorCx): readonly [number, number] {
  if (esNps(tipo)) return [-100, 100];
  return tipo === "CSAT" ? [0, 100] : [1, 7];
}

export function escribirIndicador(tipo: TipoIndicadorCx, valor: number | null | undefined): string {
  return formatearCifra(valor, { signo: esNps(tipo), sufijo: tipo === "CSAT" ? " %" : "" });
}

/** Solo NPS tiene un cero con significado; no se inventan umbrales. */
export function tonoDe(tipo: TipoIndicadorCx, valor: number | null): TonoDato {
  return esNps(tipo) && valor !== null && valor < 0 ? "peligro" : "marca";
}

/**
 * Si subir es mejor. En CES depende de cómo esté redactada la pregunta (esfuerzo
 * o facilidad), así que no se afirma nada.
 */
export const subirEsMejor = (tipo: TipoIndicadorCx): boolean | undefined => (tipo === "CES" ? undefined : true);

export const NOMBRE_DIMENSION: Record<DimensionCx, string> = {
  sede: "Sede",
  servicio: "Servicio",
  punto: "Punto de contacto",
  campana: "Campaña",
  encuesta: "Encuesta",
};
export const DIMENSIONES = Object.keys(NOMBRE_DIMENSION) as DimensionCx[];

export const GRUPOS_NPS: { clave: GrupoNpsCx; nombre: string; rango: string; tono: TonoDato }[] = [
  { clave: "promotores", nombre: "Promotores", rango: "9–10", tono: "exito" },
  { clave: "pasivos", nombre: "Pasivos", rango: "7–8", tono: "neutro" },
  { clave: "detractores", nombre: "Detractores", rango: "0–6", tono: "peligro" },
];

const FECHA = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Bogota" });
const MES = new Intl.DateTimeFormat("es-CO", { month: "short", timeZone: "UTC" });

/** `AAAA-MM-DD` o fecha con hora, escrita para Colombia. */
export function escribirFecha(valor: string | null | undefined): string {
  if (!valor) return "Sin fecha";
  return FECHA.format(new Date(valor.length === 10 ? `${valor}T12:00:00-05:00` : valor));
}

/** «nov 2026»: el formato corto de es-CO escribe «nov de 26», que se lee como un día. */
export function escribirMes(mes: string): string {
  return `${MES.format(new Date(`${mes}-15T12:00:00Z`)).replace(".", "")} ${mes.slice(0, 4)}`;
}
