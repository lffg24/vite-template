// src/shared/ui/OpcionesSegmentadas.tsx
//
// Responder eligiendo UNA de pocas opciones cortas: «Cumple · No cumple · No
// aplica», «Sí · No», «Bajo · Medio · Alto».
//
// ## Por qué no sirven las que ya estaban
//
//   - `FiltroChips` son botones de FILTRO (`aria-pressed`): no son la respuesta
//     a una pregunta, miden 40 px y en el teléfono se parten dejando una opción
//     sola en la segunda fila.
//   - `OpcionesExcluyentes` es para opciones que hay que LEER (título y
//     descripción): tres tarjetas por pregunta vuelven eterna una lista de
//     chequeo.
//
// Son radios de verdad dentro de un `fieldset`: flechas, «2 de 3» y validación
// vienen del navegador. Las columnas son iguales y ocupan el ancho, así que
// nunca queda una opción descolgada. El estado elegido no depende solo del
// color: lleva marca de verificación (o el icono propio de la opción).

import { Check, type LucideIcon } from "lucide-react";
import { useId } from "react";

import { cn } from "@/lib/utils";

export type TonoOpcion = "marca" | "exito" | "atencion" | "peligro" | "neutro";

export type OpcionSegmentada<T extends string> = {
  valor: T;
  etiqueta: string;
  /** Color que toma al ELEGIRLA. */
  tono?: TonoOpcion;
  icono?: LucideIcon;
};

const ELEGIDA: Record<TonoOpcion, string> = {
  marca: "has-checked:border-rel-primary has-checked:bg-rel-accent-subtle has-checked:text-rel-dark",
  exito: "has-checked:border-rel-success has-checked:bg-rel-success-subtle has-checked:text-rel-success",
  atencion: "has-checked:border-rel-warning has-checked:bg-rel-warning-subtle has-checked:text-rel-dark",
  peligro: "has-checked:border-rel-danger has-checked:bg-rel-danger-subtle has-checked:text-rel-danger",
  neutro: "has-checked:border-rel-neutral has-checked:bg-rel-neutral-subtle has-checked:text-rel-dark",
};

export function OpcionesSegmentadas<T extends string>({
  leyenda,
  leyendaOculta = false,
  opciones,
  valor,
  alCambiar,
  deshabilitado = false,
  className,
}: {
  /** La pregunta. Nombra el grupo aunque no se vea. */
  leyenda: string;
  leyendaOculta?: boolean;
  opciones: readonly OpcionSegmentada<T>[];
  /** `null` = todavía sin responder. */
  valor: T | null;
  alCambiar: (valor: T) => void;
  deshabilitado?: boolean;
  className?: string;
}) {
  const nombre = useId();
  return (
    <fieldset className={cn("min-w-0", className)} disabled={deshabilitado}>
      <legend className={cn("mb-2 font-semibold text-rel-dark", leyendaOculta && "sr-only")}>{leyenda}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {opciones.map((o) => {
          const elegida = o.valor === valor;
          const Icono = o.icono ?? Check;
          return (
            <label
              key={o.valor}
              className={cn(
                "flex min-h-11 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-rel-control border border-rel-border bg-rel-surface px-2 py-2 text-center text-sm font-semibold text-rel-muted",
                "transition-colors duration-enter ease-rel-out motion-reduce:transition-none",
                "hover:bg-rel-surface-subtle has-focus-visible:ring-2 has-focus-visible:ring-rel-primary has-focus-visible:ring-offset-2",
                "has-disabled:cursor-not-allowed has-disabled:opacity-60",
                ELEGIDA[o.tono ?? "marca"],
              )}
            >
              <input
                type="radio"
                name={nombre}
                value={o.valor}
                checked={elegida}
                onChange={() => alCambiar(o.valor)}
                className="sr-only"
              />
              <Icono aria-hidden="true" className={cn("h-4 w-4 shrink-0", !o.icono && !elegida && "invisible")} />
              <span className="wrap-break-word">{o.etiqueta}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
