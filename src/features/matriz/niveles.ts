// Color de cada nivel según su posición en el método: el primero es el peor. El
// nivel siempre va escrito; el color solo acompaña.
import type { TonoNivel } from "@/shared/ui/MapaCalor";
import type { TonoPill } from "@/shared/ui/Pill";

import type { Metodo } from "./valoracion";

const ESCALA: { tono: TonoNivel; pill: TonoPill }[] = [
  { tono: "critico", pill: "peligro" },
  { tono: "alto", pill: "peligro" },
  { tono: "medio", pill: "atencion" },
  { tono: "bajo", pill: "exito" },
];

export function tonoDelNivel(metodo: Metodo, codigo: string) {
  const posicion = metodo.niveles.findIndex((n) => n.codigo === codigo);
  const ultimo = metodo.niveles.length - 1;
  if (posicion === ultimo) return ESCALA[ESCALA.length - 1];
  return ESCALA[Math.max(0, Math.min(posicion, ESCALA.length - 2))];
}
