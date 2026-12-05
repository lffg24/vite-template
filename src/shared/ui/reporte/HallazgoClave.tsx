// src/shared/ui/reporte/HallazgoClave.tsx
//
// Una frase que dice qué está pasando, la evidencia que la sostiene y a dónde
// ir a comprobarla.
//
// Existe porque un tablero que solo muestra cifras deja al lector el trabajo de
// encontrar lo importante. La regla es que NUNCA va sin evidencia: `children`
// es obligatorio, y el texto sale de cifras del servidor, no de un modelo.
//
// Describe asociaciones; no afirma causas.

import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

import { AzulejoIcono } from "../AzulejoIcono";
import { Caja } from "../Caja";
import type { TonoDato } from "./formato";

export function HallazgoClave({
  icono,
  tono = "info",
  titulo,
  children,
  accion,
}: {
  icono: LucideIcon;
  tono?: TonoDato;
  titulo: string;
  children: ReactNode;
  accion?: { etiqueta: string; alActivar: () => void };
}) {
  return (
    <Caja papel="caja" como="article" className="flex min-w-0 flex-col gap-3">
      <div className="flex items-start gap-3">
        <AzulejoIcono icono={icono} tono={tono} />
        <h3 className="min-w-0 break-words font-heading text-sm font-bold text-rel-dark">{titulo}</h3>
      </div>
      <p className="text-sm text-rel-muted">{children}</p>
      {accion ? (
        <Button type="button" variant="relGhost" className="mt-auto min-h-11 self-start" onClick={accion.alActivar}>
          {accion.etiqueta}
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Button>
      ) : null}
    </Caja>
  );
}
