// src/shared/ui/reporte/TarjetaIndicador.tsx
//
// Un indicador en una rejilla: nombre, estado frente a la meta, cifra, forma de
// la serie y de dónde sale. Toda la tarjeta abre el detalle.
//
// Existe porque `IndicadorKpi` resume UNA cifra del periodo, y aquí hace falta
// además el estado, la meta y la tendencia para decidir cuál abrir. No sabe de
// SG-SST: quien llama entrega las cifras ya formateadas.

import { Pill, type TonoPill } from "@/shared/ui/Pill";
import { MiniTendencia } from "./MiniTendencia";

export function TarjetaIndicador({
  nombre,
  estado,
  valor,
  referencia,
  serie,
  meta,
  etiquetaSerie,
  formatear,
  pie,
  alAbrir,
}: {
  nombre: string;
  /** El estado se dice con texto; el color acompaña. */
  estado: { texto: string; tono: TonoPill };
  valor: string;
  /** «meta máx. 1»: contra qué se lee la cifra. */
  referencia?: string;
  serie: (number | null)[];
  meta?: number;
  etiquetaSerie: string;
  formatear?: (valor: number) => string;
  pie?: string;
  alAbrir: () => void;
}) {
  return (
    <button
      type="button"
      onClick={alAbrir}
      className="flex h-full w-full min-w-0 flex-col gap-2 rounded-rel-panel border border-rel-border bg-rel-surface p-4 text-left transition-[border-color,box-shadow] duration-press hover:border-rel-primary hover:shadow-rel-floating focus-visible:outline-2 focus-visible:outline-rel-primary motion-reduce:transition-none"
    >
      <span className="flex w-full flex-wrap items-start justify-between gap-2">
        <span className="font-semibold text-rel-dark">{nombre}</span>
        <Pill tono={estado.tono}>{estado.texto}</Pill>
      </span>
      <span className="flex flex-wrap items-baseline gap-2">
        <span className="font-rel-heading text-3xl font-black tabular-nums text-rel-dark">{valor}</span>
        {referencia ? <span className="text-xs text-rel-muted">{referencia}</span> : null}
      </span>
      <MiniTendencia etiqueta={etiquetaSerie} valores={serie} meta={meta} formatear={formatear} />
      {pie ? <span className="text-xs text-rel-muted">{pie}</span> : null}
    </button>
  );
}
