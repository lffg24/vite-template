// src/shared/ui/FlujoFirmas.tsx
//
// Quién elaboró, revisó y aprobó, y a quién le toca ahora.
//
// ## Por qué existe
//
// La cadena de firmas aparece en el documento, en su ficha y en los pendientes.
// Es una lista ordenada con el estado escrito: el color acompaña, no informa
// solo.

import { Check, CircleDashed, PenLine, Undo2, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Caja } from "@/shared/ui/Caja";

export type EstadoFirma = "firmado" | "turno" | "pendiente" | "devuelto";

export type PasoFirma = {
  id: string;
  rol: string;
  persona: string;
  cargo: string;
  estado: EstadoFirma;
  fecha?: string;
};

const ESTADO: Record<EstadoFirma, { texto: string; icono: LucideIcon; clase: string }> = {
  firmado: { texto: "Firmado", icono: Check, clase: "bg-rel-success-subtle text-rel-success" },
  turno: { texto: "Es su turno", icono: PenLine, clase: "bg-rel-info-subtle text-rel-info" },
  pendiente: { texto: "Pendiente", icono: CircleDashed, clase: "bg-rel-neutral-subtle text-rel-muted" },
  devuelto: { texto: "Devuelto", icono: Undo2, clase: "bg-rel-danger-subtle text-rel-danger" },
};

export function FlujoFirmas({
  pasos,
  alFirmar,
}: {
  pasos: PasoFirma[];
  /** Solo se ofrece en el paso cuyo turno es; cada quien firma lo suyo. */
  alFirmar?: (id: string) => void;
}) {
  return (
    <ol aria-label="Flujo de firmas" className="space-y-3">
      {pasos.map((paso) => {
        const estado = ESTADO[paso.estado];
        const Icono = estado.icono;
        return (
          <li key={paso.id}>
            <Caja papel="fila" aire="ajustado" className="flex flex-wrap items-center gap-3">
              <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full", estado.clase)}>
                <Icono className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-40 flex-1">
                <span className="block text-xs font-semibold uppercase tracking-wider text-rel-muted">{paso.rol}</span>
                <span className="block text-sm font-semibold text-rel-dark">{paso.persona}</span>
                <span className="block text-xs text-rel-muted">{paso.cargo}</span>
              </span>
              <span className="text-sm text-rel-muted">
                {estado.texto}
                {paso.fecha ? ` · ${paso.fecha}` : ""}
              </span>
              {paso.estado === "turno" && alFirmar ? (
                <Button type="button" variant="rel" onClick={() => alFirmar(paso.id)}>
                  <PenLine aria-hidden="true" />
                  Firmar
                </Button>
              ) : null}
            </Caja>
          </li>
        );
      })}
    </ol>
  );
}
