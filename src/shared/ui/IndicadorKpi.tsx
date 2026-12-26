// src/shared/ui/IndicadorKpi.tsx
//
// Un número que importa, con su nombre y su contexto: «Vencidas · 7 ·
// requieren atención inmediata».
//
// El contexto no es adorno. «132» sin «de 157 asignaciones» no dice si es
// mucho o poco, y una cifra que no se puede interpretar se ignora.
//
// El tono es semántico por la misma regla que `Pill`: el azulejo rojo lo lleva
// lo vencido, no lo que se quiera destacar.
//
// `variacion` y `accion` son opcionales y no cambian a quien no las pasa. La
// variación se dice con flecha Y texto: «+8,2 puntos frente a …», nunca solo
// con color, y la dirección «favorable» la decide quien conoce el indicador
// (en CES bajar es mejorar).

import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { AzulejoIcono, type TonoAzulejo } from "./AzulejoIcono";

export function IndicadorKpi({
  etiqueta,
  valor,
  contexto,
  icono,
  tono = "marca",
  visual,
  variacion,
  accion,
  compacto = false,
  className,
}: {
  etiqueta: string;
  valor: ReactNode;
  contexto?: ReactNode;
  icono?: LucideIcon;
  tono?: TonoAzulejo;
  /** En lugar del azulejo, p. ej. un `AnilloProgreso`. */
  visual?: ReactNode;
  /** Cambio frente a una referencia. `texto` debe nombrar la referencia. */
  variacion?: { texto: string; sentido: "sube" | "baja" | "igual"; favorable?: boolean };
  /** Llevar al detalle que explica la cifra. */
  accion?: { etiqueta: string; alActivar: () => void };
  /** Menos alto, y sin azulejo en móvil: para que cuatro cifras quepan en dos filas. */
  compacto?: boolean;
  className?: string;
}) {
  const Flecha = variacion?.sentido === "sube" ? ArrowUpRight : variacion?.sentido === "baja" ? ArrowDownRight : ArrowRight;
  return (
    <div
      className={cn(
        "@container min-w-0 rounded-rel-panel border border-rel-border bg-rel-surface p-4 shadow-xs",
        !compacto && "sm:p-5",
        className
      )}
    >
      {/* Se mide la TARJETA, no la pantalla: en una columna estrecha el icono va
          encima y la cifra conserva todo el ancho. */}
      <div className={cn("flex min-w-0 flex-col items-start gap-2 @[15rem]:flex-row @[15rem]:gap-4", compacto ? "@[15rem]:items-start sm:@[15rem]:items-center" : "@[15rem]:items-center")}>
      {visual ?? (icono ? (
        compacto ? (
          <span className="hidden shrink-0 sm:block"><AzulejoIcono icono={icono} tono={tono} /></span>
        ) : (
          <AzulejoIcono icono={icono} tono={tono} tamano="lg" />
        )
      ) : null)}
      <div className="min-w-0">
        <p className="text-sm font-semibold text-rel-muted">{etiqueta}</p>
        <p className={cn("font-rel-heading font-black tabular-nums leading-tight text-rel-dark", compacto ? "text-2xl" : "text-3xl")}>
          {valor}
        </p>
        {contexto ? <p className="text-xs text-rel-muted">{contexto}</p> : null}
        {variacion ? (
          <p
            className={cn(
              "mt-1 flex items-start gap-1 text-xs font-semibold",
              variacion.favorable === undefined ? "text-rel-muted" : variacion.favorable ? "text-rel-success" : "text-rel-danger"
            )}
          >
            <Flecha aria-hidden="true" className="h-4 w-4 shrink-0" />
            {variacion.texto}
          </p>
        ) : null}
        {accion ? (
          <button
            type="button"
            onClick={accion.alActivar}
            className="mt-1 min-h-11 rounded-rel-control text-xs font-semibold text-rel-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-rel-primary"
          >
            {accion.etiqueta}
          </button>
        ) : null}
      </div>
      </div>
    </div>
  );
}
