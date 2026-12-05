// src/shared/ui/reporte/Histograma.tsx
//
// Cuántas respuestas cayeron en cada punto de una escala.
//
// Es HTML y no un SVG escalado: en 390 px la tipografía conserva su tamaño y
// las columnas se estrechan. La cifra va encima de cada columna y una lista
// oculta repite el contenido para el lector de pantalla.

import { cn } from "@/lib/utils";

import { RELLENO_TONO, type TonoDato } from "./formato";

export type BarraHistograma = { clave: string; etiqueta: string; valor: number; tono?: TonoDato };

export function Histograma({
  etiqueta,
  barras,
  nota,
}: {
  etiqueta: string;
  barras: BarraHistograma[];
  /** Cómo se leen los grupos de la escala, en texto. */
  nota?: string;
}) {
  const maximo = Math.max(1, ...barras.map((b) => b.valor));
  return (
    <figure aria-label={etiqueta} className="space-y-2">
      <div aria-hidden="true" className="flex items-end gap-1">
        {barras.map((b) => (
          <div key={b.clave} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <span className="flex h-32 w-full flex-col items-center justify-end gap-1">
              <span className="text-xs tabular-nums text-rel-dark">{b.valor}</span>
              <span
                className={cn("w-full rounded-t-sm", RELLENO_TONO[b.tono ?? "marca"])}
                style={{ height: `${(b.valor / maximo) * 80}%` }}
              />
            </span>
            <span className="text-xs tabular-nums text-rel-muted">{b.etiqueta}</span>
          </div>
        ))}
      </div>
      <ul className="sr-only">
        {barras.map((b) => (
          <li key={b.clave}>{`${b.etiqueta}: ${b.valor} respuestas`}</li>
        ))}
      </ul>
      {nota ? <figcaption className="text-xs text-rel-muted">{nota}</figcaption> : null}
    </figure>
  );
}
