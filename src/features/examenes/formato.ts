// Cómo se escriben los exámenes en pantalla. Las cifras las calcula el servidor.
import { formatearCifra } from "@/shared/ui/reporte/formato";
import type { EstadoExamen } from "@/services/examenesService";

export const ESTADO_EXAMEN: Record<EstadoExamen, { texto: string; tono: "exito" | "atencion" | "peligro" | "neutro" }> = {
  vigente: { texto: "Vigente", tono: "exito" },
  por_vencer: { texto: "Por vencer", tono: "atencion" },
  vencido: { texto: "Vencido", tono: "peligro" },
  sin_examen: { texto: "Sin examen", tono: "neutro" },
};

/** `null` se dice: nunca se muestra como 0 %. */
export const pctExamen = (v: number | null) =>
  v === null ? "Sin datos" : formatearCifra(v * 100, { decimales: 0, sufijo: " %" });

export const fechaCorta = (iso: string | null) =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" }) : "—";

const MES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
export const etiquetaMes = (anioMes: string) => {
  const [anio, mes] = anioMes.split("-");
  return `${MES[Number(mes) - 1]} ${anio.slice(2)}`;
};

export const etiquetaDe = (lista: { valor: string; etiqueta: string }[] | undefined, valor: string | null) =>
  (valor && lista?.find((o) => o.valor === valor)?.etiqueta) || valor || "—";
