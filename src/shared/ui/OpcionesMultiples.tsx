// src/shared/ui/OpcionesMultiples.tsx
//
// Elegir VARIAS de una lista. El hermano de `OpcionesExcluyentes`.
//
// Son dos componentes y no uno con un `multiple` a propósito. La diferencia no
// es de presentación: un radio y una casilla significan cosas distintas —«una
// de estas» contra «las que apliquen»—, se anuncian distinto en un lector de
// pantalla y se operan distinto con el teclado (las flechas mueven entre
// radios; el espacio marca casillas). Un parámetro los uniría en un componente
// que tendría que ramificar en cada línea, y la ramificación acabaría en la
// accesibilidad, que es donde no se nota hasta que alguien no puede usarlo.
//
// Lo que sí comparten es la forma: misma tarjeta, mismo estado marcado, mismo
// foco. Eso es lo que hace que responder se sienta igual en los dos casos.

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { Casilla } from "./Casilla";

export type OpcionMultiple<T extends string> = {
  valor: T;
  titulo: string;
  descripcion?: string;
  nota?: ReactNode;
};

export function OpcionesMultiples<T extends string>({
  nombre,
  leyenda,
  ayuda,
  valores,
  alCambiar,
  opciones,
  columnas = 1,
  className,
}: {
  /** Prefijo de los `id`. Único en el formulario. */
  nombre: string;
  leyenda: string;
  ayuda?: string;
  valores: T[];
  alCambiar: (v: T[]) => void;
  opciones: OpcionMultiple<T>[];
  /** Opt-in: reparte las opciones en 2 o 3 columnas desde `sm`. Por omisión, una debajo de otra. */
  columnas?: 1 | 2 | 3;
  className?: string;
}) {
  const idAyuda = ayuda ? `${nombre}-ayuda` : undefined;

  function alternar(valor: T) {
    alCambiar(
      valores.includes(valor) ? valores.filter((v) => v !== valor) : [...valores, valor]
    );
  }

  return (
    <fieldset className={cn("space-y-2", className)} aria-describedby={idAyuda}>
      <legend className="font-rel-body text-sm font-medium text-rel-dark">{leyenda}</legend>
      {ayuda ? (
        <p id={idAyuda} className="font-rel-body text-sm text-rel-muted">
          {ayuda}
        </p>
      ) : null}

      <div className={cn("pt-1", columnas === 1 ? "space-y-2" : cn("grid gap-2", columnas === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"))}>
        {opciones.map((o) => {
          const marcada = valores.includes(o.valor);
          const id = `${nombre}-${o.valor}`;

          return (
            <Casilla
              key={o.valor}
              id={id}
              name={nombre}
              value={o.valor}
              marcada={marcada}
              alCambiar={() => alternar(o.valor)}
              claseEtiqueta={cn(
                "rounded-rel-card border p-4 transition-colors",
                marcada
                  ? "border-rel-primary bg-rel-accent-subtle"
                  : "border-rel-border bg-rel-surface hover:border-rel-border-strong"
              )}
              etiqueta={<span className="font-bold">{o.titulo}</span>}
              descripcion={
                o.descripcion || o.nota ? (
                  <>
                    {o.descripcion}
                    {o.nota ? (
                      <span className="mt-2 block text-xs text-rel-muted">{o.nota}</span>
                    ) : null}
                  </>
                ) : undefined
              }
            />
          );
        })}
      </div>
    </fieldset>
  );
}
