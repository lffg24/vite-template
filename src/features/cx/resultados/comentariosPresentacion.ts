// Etiquetas compartidas de analítica CX; no calculan ni alteran valoraciones.
import type { TonoComentario } from "@/services/cxComentariosService";
import type { TonoDato } from "@/shared/ui/reporte/formato";

export const NOMBRES_TONO: Record<TonoComentario, string> = {
  POSITIVO: "Positivo", NEGATIVO: "Negativo", NEUTRO: "Neutro", MIXTO: "Mixto", NO_CONCLUYENTE: "No concluyente",
};
export const COLOR_TONO: Record<TonoComentario, TonoDato> = {
  POSITIVO: "exito", NEGATIVO: "peligro", NEUTRO: "neutro", MIXTO: "info", NO_CONCLUYENTE: "atencion",
};
