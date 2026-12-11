// Cómo se escribe una cifra de programas. Las cifras las calcula el servidor.
import { formatearCifra } from "@/shared/ui/reporte/formato";
import type { Razon } from "@/services/programasService";

export const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
export const MES_CORTO = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

/** `null` se dice: nunca se muestra como 0 %. */
export const pct = (r: Razon) => (r.valor === null ? "Sin datos" : formatearCifra(r.valor * 100, { decimales: 0, sufijo: " %" }));
export const fechaCorta = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" });
