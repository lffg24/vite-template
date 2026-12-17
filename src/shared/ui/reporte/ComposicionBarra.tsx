// src/shared/ui/reporte/ComposicionBarra.tsx
//
// De qué está hecho un total: una barra al 100 % con su leyenda de cantidades y
// porcentajes.
//
// Existe porque una dona obliga a comparar ángulos y una barra apilada sin
// leyenda dice el dato solo con color. Aquí la cantidad y el porcentaje van
// siempre escritos; la barra es `aria-hidden` porque la leyenda dice lo mismo.
//
// No filtra nada: si recibe `alElegir`, avisa qué segmento se pulsó y la
// pantalla decide qué hacer con eso.

import { cn } from "@/lib/utils";

import { porcentaje, RELLENO_TONO, type TonoDato } from "./formato";

export type SegmentoComposicion = { clave: string; etiqueta: string; valor: number; tono: TonoDato };

export function ComposicionBarra({
  etiqueta,
  segmentos,
  elegido,
  alElegir,
  compacta = false,
}: {
  etiqueta: string;
  segmentos: SegmentoComposicion[];
  elegido?: string;
  alElegir?: (clave: string) => void;
  /** Varias distribuciones comparables en una misma vista, con leyenda que refluye. */
  compacta?: boolean;
}) {
  const total = segmentos.reduce((suma, s) => suma + s.valor, 0);
  const clases = "flex w-full items-center justify-between gap-3 rounded-rel-control px-2 text-sm";
  return (
    <figure aria-label={etiqueta} className="space-y-3">
      <div aria-hidden="true" className="flex h-4 overflow-hidden rounded-full bg-rel-surface-subtle">
        {total
          ? segmentos.map((s) => (
              <span key={s.clave} className={cn("h-full", RELLENO_TONO[s.tono])} style={{ width: `${(s.valor / total) * 100}%` }} />
            ))
          : null}
      </div>
      <ul className={compacta ? "flex flex-wrap gap-x-3 gap-y-1" : "grid gap-1"}>
        {segmentos.map((s) => {
          const contenido = (
            <>
              <span className="inline-flex items-center gap-2 font-semibold text-rel-dark">
                <i aria-hidden="true" className={cn("h-3 w-3 shrink-0 rounded-full", RELLENO_TONO[s.tono])} />
                {s.etiqueta}
              </span>
              <span className="tabular-nums text-rel-muted">
                {s.valor} · {porcentaje(s.valor, total)}
              </span>
            </>
          );
          return (
            <li key={s.clave}>
              {alElegir ? (
                <button
                  type="button"
                  aria-pressed={elegido === s.clave}
                  onClick={() => alElegir(s.clave)}
                  className={cn(
                    clases,
                    "min-h-11 transition-colors duration-press hover:bg-rel-surface-subtle focus-visible:outline-2 focus-visible:outline-rel-primary motion-reduce:transition-none",
                    elegido === s.clave && "bg-rel-accent-subtle",
                  )}
                >
                  {contenido}
                </button>
              ) : (
                <div className={cn(clases, "py-1", compacta && "inline-flex w-auto flex-wrap justify-start gap-1 px-0 text-xs")}>{contenido}</div>
              )}
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
