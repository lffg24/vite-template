// Cómo se escriben las cifras y los periodos de un indicador.
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export const numero = (v: number) => v.toLocaleString("es-CO", { maximumFractionDigits: 2 });

export const cifra = (v: number | null, unidad: string) => (v === null ? "—" : `${numero(v)}${unidad ? ` ${unidad}` : ""}`);

/** «nov 2026» o «2025»; se parte el texto para no pasar por zonas horarias. */
export function periodo(iso: string, periodicidad: "mensual" | "anual"): string {
  const [anio, mes] = iso.split("-");
  return periodicidad === "anual" ? anio : `${MESES[Number(mes) - 1]} ${anio}`;
}
