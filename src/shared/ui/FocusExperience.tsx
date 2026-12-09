// Composiciones visuales de respuesta; las reglas del intento viven en el dominio.
import type { ReactNode } from "react";
import { BarraProgreso } from "./Progreso";

export function FocusProgress({ actual, total, respondidas }: { actual: number; total: number; respondidas: number }) {
  return <div className="mb-6 space-y-3">
    <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
      <p className="font-semibold text-rel-dark">Pregunta {actual + 1} de {total}</p>
      <p className="text-rel-muted">{respondidas} de {total} respondidas</p>
    </div>
    <BarraProgreso valor={total ? respondidas / total : 0} etiqueta="Preguntas respondidas" />
  </div>;
}

export function FocusQuestion({ children }: { children: ReactNode }) {
  return <div className="animate-entrada motion-reduce:animate-none">{children}</div>;
}
