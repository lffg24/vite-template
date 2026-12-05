// src/shared/ui/reporte/formato.ts
//
// Cómo se escribe una cifra en un reporte y cómo se exporta.
//
// Existe porque cada pantalla formateaba a su manera (`toFixed`, punto decimal,
// signo a veces) y porque un CSV hecho a mano suele abrir la puerta a que una
// hoja de cálculo EJECUTE el texto de una celda (inyección CSV).
//
// No calcula indicadores: recibe cifras ya calculadas por el servidor.

export type TonoDato = "marca" | "exito" | "atencion" | "peligro" | "info" | "neutro";

/** Relleno de una marca de gráfica según su significado, no según el gusto. */
export const RELLENO_TONO: Record<TonoDato, string> = {
  marca: "bg-rel-primary",
  exito: "bg-rel-success",
  atencion: "bg-rel-warning",
  peligro: "bg-rel-danger",
  info: "bg-rel-info",
  neutro: "bg-rel-neutral",
};

export function formatearCifra(
  valor: number | null | undefined,
  { decimales = 2, signo = false, sufijo = "" }: { decimales?: number; signo?: boolean; sufijo?: string } = {},
): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return "Sin datos";
  const texto = new Intl.NumberFormat("es-CO", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
    signDisplay: signo ? "exceptZero" : "auto",
  }).format(valor);
  return `${texto}${sufijo}`;
}

/** Proporción de `parte` sobre `total`. Sin total no hay porcentaje, no hay 0 %. */
export function porcentaje(parte: number, total: number, decimales = 1): string {
  if (!total) return "Sin datos";
  return formatearCifra((parte / total) * 100, { decimales, sufijo: " %" });
}

/** Posición de un valor dentro de la escala, en porcentaje y sin salirse. */
export function posicion(valor: number, [minimo, maximo]: readonly [number, number]): number {
  return Math.max(0, Math.min(100, ((valor - minimo) / (maximo - minimo || 1)) * 100));
}

export type CeldaCsv = string | number | null | undefined;

function celdaCsv(celda: CeldaCsv): string {
  if (celda === null || celda === undefined) return "";
  if (typeof celda === "number") return String(celda).replace(".", ",");
  // Un texto que empieza como fórmula se neutraliza con un apóstrofo. Los
  // números no pasan por aquí, así que -60 sigue siendo -60.
  const seguro = /^[=+\-@\t\r]/.test(celda) ? `'${celda}` : celda;
  return /[";\n\r]/.test(seguro) ? `"${seguro.replaceAll('"', '""')}"` : seguro;
}

/** CSV con `;` y coma decimal, que es como lo abre una hoja de cálculo en es-CO. */
export function construirCsv(encabezados: string[], filas: CeldaCsv[][]): string {
  return [encabezados, ...filas].map((fila) => fila.map(celdaCsv).join(";")).join("\r\n");
}

export function descargarCsv(nombre: string, encabezados: string[], filas: CeldaCsv[][]): void {
  // La marca de orden de bytes hace que la hoja de cálculo lea las tildes.
  const blob = new Blob([String.fromCharCode(0xfeff), construirCsv(encabezados, filas)], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(url);
}
