// Reglas de presentación de las maquetas. En el producto, el puntaje y la banda
// los calcula el servidor; aquí se calculan solo para que la maqueta se sostenga.
import type { TonoPill } from "@/shared/ui/Pill";
import { ESTANDARES, type Ciclo, type Estandar, type EstadoEstandar } from "./estandares";

export const ESTADOS: Record<EstadoEstandar, { texto: string; tono: TonoPill }> = {
  cumple: { texto: "Cumple", tono: "exito" },
  en_curso: { texto: "En curso", tono: "info" },
  sin_iniciar: { texto: "Sin iniciar", tono: "neutro" },
  no_cumple: { texto: "No cumple", tono: "peligro" },
  vencido: { texto: "Vencido", tono: "atencion" },
  no_aplica: { texto: "No aplica", tono: "neutro" },
};

export const CICLOS: Record<Ciclo, string> = {
  planear: "Planear",
  hacer: "Hacer",
  verificar: "Verificar",
  actuar: "Actuar",
};

export const suma = (lista: Estandar[]) => lista.reduce((t, e) => t + e.peso, 0);
export const logrado = (lista: Estandar[]) =>
  suma(lista.filter((e) => e.estado === "cumple" || e.estado === "no_aplica"));

export const cifra = (valor: number) => valor.toLocaleString("es-CO", { maximumFractionDigits: 2 });

export const PUNTAJE = logrado(ESTANDARES);
export const BANDA: { texto: string; tono: TonoPill } =
  PUNTAJE < 60
    ? { texto: "Crítico", tono: "peligro" }
    : PUNTAJE <= 85
      ? { texto: "Moderadamente aceptable", tono: "atencion" }
      : { texto: "Aceptable", tono: "exito" };

export const rutaEstandar = (numeral: string) => `/maquetas/sgsst/estandares?estandar=${numeral}`;
export const EMPRESA = "Empresa de ejemplo · 63 trabajadores · riesgo III";
