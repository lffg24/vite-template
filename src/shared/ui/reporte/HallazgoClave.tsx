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
  compacto = false,
}: {
  icono: LucideIcon;
  tono?: TonoDato;
  titulo: string;
  children: ReactNode;
  accion?: { etiqueta: string; alActivar: () => void };
  /** Fila de una lista, sin caja propia: varios hallazgos dentro de un mismo panel. */
  compacto?: boolean;
}) {
  if (compacto) {
    const cuerpo = (
      <>
        <AzulejoIcono icono={icono} tono={tono} />
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm font-bold text-rel-dark">{titulo}</span>
          <span className="block text-xs text-rel-muted">{children}</span>
          {accion ? (
            <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-rel-primary">
              {accion.etiqueta}
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </span>
          ) : null}
        </span>
      </>
    );
    const clases = "flex w-full min-w-0 items-start gap-3 rounded-rel-control p-2 text-left";
    return accion ? (
      <button
        type="button"
        onClick={accion.alActivar}
        className={`${clases} min-h-11 transition-colors duration-press hover:bg-rel-surface-subtle focus-visible:outline-2 focus-visible:outline-rel-primary motion-reduce:transition-none`}
      >
        {cuerpo}
      </button>
    ) : (
      <div className={clases}>{cuerpo}</div>
    );
  }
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
