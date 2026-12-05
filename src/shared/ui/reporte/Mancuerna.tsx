// src/shared/ui/reporte/Mancuerna.tsx
//
// Dos o tres grupos comparados en la misma escala, una fila por concepto
// (gráfica de mancuerna o «dumbbell»). La distancia entre marcas ES la brecha.
//
// Existe porque dos barras por fila obligan a restar de cabeza. Cada serie
// tiene forma propia además de color (círculo, rombo, cuadrado) y sus valores
// van escritos debajo.
//
// No calcula la brecha: la recibe como texto en `resumen`.

import { cn } from "@/lib/utils";

import { posicion, RELLENO_TONO, type TonoDato } from "./formato";

export type SerieMancuerna = { clave: string; nombre: string; tono: TonoDato };
export type FilaMancuerna = {
  clave: string;
  nombre: string;
  puntos: Record<string, { valor: number | null; n: number } | undefined>;
  resumen?: string;
};

const FORMAS = ["rounded-full", "rotate-45", "rounded-none"];

export function Mancuerna({
  etiqueta,
  series,
  filas,
  dominio,
  formatear,
  destacada,
}: {
  etiqueta: string;
  series: SerieMancuerna[];
  filas: FilaMancuerna[];
  dominio: readonly [number, number];
  formatear: (valor: number) => string;
  /** Serie que se quiere leer: las demás se atenúan. */
  destacada?: string;
}) {
  const forma = (i: number) => FORMAS[i % FORMAS.length];
  return (
    <figure aria-label={etiqueta} className="space-y-3">
      <figcaption className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-rel-muted">
        {series.map((s, i) => (
          <span key={s.clave} className="inline-flex items-center gap-2">
            <i aria-hidden="true" className={cn("h-2.5 w-2.5", forma(i), RELLENO_TONO[s.tono])} />
            {s.nombre}
          </span>
        ))}
        <span>
          Escala {dominio[0]} a {dominio[1]}
        </span>
      </figcaption>
      <ul className="divide-y divide-rel-border">
        {filas.map((fila) => {
          const presentes = series.flatMap((s) => {
            const valor = fila.puntos[s.clave]?.valor;
            return valor === null || valor === undefined ? [] : [posicion(valor, dominio)];
          });
          return (
            <li key={fila.clave} className="space-y-2 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span className="break-words text-sm font-semibold text-rel-dark">{fila.nombre}</span>
                {fila.resumen ? <span className="text-xs font-semibold tabular-nums text-rel-dark">{fila.resumen}</span> : null}
              </div>
              <div aria-hidden="true" className="relative mx-1.5 h-4">
                <span className="absolute inset-x-0 top-1/2 h-px bg-rel-border" />
                {presentes.length > 1 ? (
                  <span
                    className="absolute top-1/2 h-1 -translate-y-1/2 bg-rel-border-strong"
                    style={{ left: `${Math.min(...presentes)}%`, width: `${Math.max(...presentes) - Math.min(...presentes)}%` }}
                  />
                ) : null}
                {series.map((s, i) => {
                  const valor = fila.puntos[s.clave]?.valor;
                  return valor === null || valor === undefined ? null : (
                    <span key={s.clave} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${posicion(valor, dominio)}%` }}>
                      <span className={cn("block h-3 w-3", forma(i), RELLENO_TONO[s.tono], destacada && destacada !== s.clave && "opacity-30")} />
                    </span>
                  );
                })}
              </div>
              <p className="flex flex-wrap gap-x-4 text-xs tabular-nums text-rel-muted">
                {series.map((s) => {
                  const punto = fila.puntos[s.clave];
                  const valor = punto?.valor;
                  return (
                    <span key={s.clave} className={cn(destacada === s.clave && "font-semibold text-rel-dark")}>
                      {s.nombre}: {valor === null || valor === undefined ? "Sin datos" : formatear(valor)} · n={punto?.n ?? 0}
                    </span>
                  );
                })}
              </p>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
