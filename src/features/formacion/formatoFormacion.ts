// Cómo se escribe la formación por cargo. Las cifras las calcula el servidor.
import { formatearCifra } from "@/shared/ui/reporte/formato";
import type { EstadoFormacion } from "@/services/formacionService";

export const ESTADO_FORMACION: Record<EstadoFormacion, { texto: string; tono: "exito" | "atencion" | "peligro" | "neutro" | "info" }> = {
  vigente: { texto: "Vigente", tono: "exito" },
  por_vencer: { texto: "Por vencer", tono: "atencion" },
  vencido: { texto: "Vencido", tono: "peligro" },
  en_curso: { texto: "En curso", tono: "info" },
  convocado: { texto: "Convocado", tono: "info" },
  falta: { texto: "Falta", tono: "peligro" },
  sin_fuente: { texto: "Sin consultar", tono: "neutro" },
};

/** `null` se dice: nunca se muestra como 0 %. */
export const pctFormacion = (v: number | null) => (v === null ? "—" : formatearCifra(v * 100, { decimales: 0, sufijo: " %" }));

export const fechaFormacion = (iso: string | null) =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" }) : "—";
