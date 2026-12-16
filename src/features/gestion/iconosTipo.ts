// Icono de cada tipo de issue. Lo ve la tarjeta del tablero, la lista, el
// encabezado del detalle y la tabla de subtareas.
//
// Por qué aquí y no en el tablero: el tablero compartido no conoce los tipos de
// Gestión (SGSST, PESV…). Cada módulo aporta los suyos. Un tipo que no esté en
// este registro —los espacios pueden definir tipos propios— cae a un icono
// genérico según sea subtarea o no; nunca queda sin icono ni rompe la vista.
//
// El icono es DECORATIVO: el nombre del tipo siempre se muestra como texto junto
// a él (regla del kit: el significado nunca depende solo de un icono).

import {
  Brain, CircleCheckBig, ClipboardCheck, Car, CornerDownRight, Handshake, ListChecks, ShieldCheck,
  type LucideIcon,
} from "lucide-react";

const POR_CODIGO: Record<string, LucideIcon> = {
  SGSST: ShieldCheck,
  PESV: Car,
  PSICOSOCIAL: Brain,
  SERVICE_COACHING: Handshake,
  AUDITORIA: ClipboardCheck,
  TALLERES: ListChecks,
  SUBTAREA: CornerDownRight,
};

export function iconoDeTipo(tipoCodigo: string, esSubtarea = false): LucideIcon {
  return POR_CODIGO[tipoCodigo] ?? (esSubtarea ? CornerDownRight : CircleCheckBig);
}
