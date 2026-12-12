import type { EstadoCaso, PlazoCaso } from "@/services/casosService";
import type { TonoPill } from "@/shared/ui/Pill";

export const ESTADO_CASO: Record<EstadoCaso, { texto: string; tono: TonoPill }> = {
  abierto: { texto: "Abierto", tono: "info" },
  cerrado: { texto: "Cerrado", tono: "exito" },
  anulado: { texto: "Anulado", tono: "neutro" },
};

export const ESTADO_PLAZO: Record<PlazoCaso["estado"], { texto: string; tono: TonoPill }> = {
  vigente: { texto: "En plazo", tono: "info" },
  vencido: { texto: "Vencido", tono: "peligro" },
  cumplido: { texto: "A tiempo", tono: "exito" },
  cumplido_tarde: { texto: "Fuera de plazo", tono: "atencion" },
};

export const fechaCorta = (iso: string | null | undefined) =>
  iso ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" }) : "—";

export const ACCION_EVENTO = { creado: "Se registró el caso", editado: "Se editó", avanzo: "Avanzó", anulado: "Se anuló" } as const;
