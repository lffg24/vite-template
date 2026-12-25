// Fechas de calendario («2026-12-12»): sin hora y sin zona.
//
// `new Date("2026-12-12")` es medianoche UTC, que en Colombia es el día 11.
// Aquí el día se arma con sus tres números, así que siempre es el que dice.

const DIA = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric" });

/** «12 de dic de 2026». Devuelve «—» si no es una fecha de calendario. */
export function formatearDia(dia: string | null | undefined): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dia ?? "");
  if (!partes) return "—";
  const [, a, m, d] = partes.map(Number);
  const fecha = new Date(a, m - 1, d);
  return fecha.getMonth() === m - 1 && fecha.getDate() === d ? DIA.format(fecha) : "—";
}
