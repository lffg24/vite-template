// src/shared/ui/reporte/BarrasClasificadas.tsx
//
// Segmentos comparables sobre una misma escala, en el orden que manda quien
// llama (normalmente de peor a mejor).
//
// Existe porque comparar sedes o factores en una tabla obliga a leer número por
// número. La barra nace en cero cuando la escala admite negativos, y nombre,
// valor y muestra van escritos: el color solo acompaña.
//
// No ordena ni calcula.

import { ChevronRight } from "lucide-react";
import { useState } from "react";

import { StandardPagination } from "@/components/common/StandardPagination";
import { cn } from "@/lib/utils";

import { posicion, RELLENO_TONO, type TonoDato } from "./formato";

export type FilaClasificada = {
  clave: string;
  nombre: string;
  valor: number | null;
  /** Segunda línea: muestra, nota de muestra insuficiente… */
  detalle: string;
  tono?: TonoDato;
};

const REJILLA =
  "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3 text-left sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_7rem]";

export function BarrasClasificadas({
  etiqueta,
  filas,
  dominio,
  formatear,
  alElegir,
  textoAccion = "Ver solo este",
  compacta = false,
  porPagina,
  etiquetaElemento = "elementos",
}: {
  etiqueta: string;
  filas: FilaClasificada[];
  dominio: readonly [number, number];
  formatear: (valor: number) => string;
  alElegir?: (clave: string) => void;
  textoAccion?: string;
  /** Etiqueta y cifra arriba, barra debajo: conserva espacio en paneles estrechos. */
  compacta?: boolean;
  /** Cuántas barras a la vez. Si hay más, se pasa de página en vez de alargar la pantalla. */
  porPagina?: number;
  /** Qué se está paginando: «cursos», «preguntas»… */
  etiquetaElemento?: string;
}) {
  const [pedida, setPedida] = useState(1);
  // Se recorta contra el total: otro filtro puede dejar menos páginas que antes.
  const pagina = porPagina ? Math.min(pedida, Math.max(1, Math.ceil(filas.length / porPagina))) : 1;
  const visibles = porPagina ? filas.slice((pagina - 1) * porPagina, pagina * porPagina) : filas;
  const origen = posicion(Math.max(0, dominio[0]), dominio);
  const lista = (
    <ul aria-label={etiqueta} className="divide-y divide-rel-border">
      {visibles.map((fila) => {
        const hasta = fila.valor === null ? origen : posicion(fila.valor, dominio);
        const cuerpo = (
          <>
            <span className="min-w-0">
              <span className="block break-words text-sm font-semibold text-rel-dark">{fila.nombre}</span>
              <span className="block text-xs text-rel-muted">{fila.detalle}</span>
            </span>
            <span aria-hidden="true" className={cn("relative col-span-2 row-start-2 h-3 rounded-full bg-rel-surface-subtle", !compacta && "sm:col-span-1 sm:row-start-auto")}>
              <span
                className={cn("absolute inset-y-0 rounded-full", RELLENO_TONO[fila.tono ?? "marca"])}
                style={{ left: `${Math.min(origen, hasta)}%`, width: `${Math.abs(hasta - origen)}%` }}
              />
              {dominio[0] < 0 ? <span className="absolute -inset-y-1 w-px bg-rel-border-strong" style={{ left: `${origen}%` }} /> : null}
            </span>
            <span className="flex items-center justify-end gap-1 text-right text-sm font-semibold tabular-nums text-rel-dark">
              {fila.valor === null ? "Sin datos" : formatear(fila.valor)}
              {alElegir ? <ChevronRight aria-hidden="true" className="h-4 w-4 text-rel-muted" /> : null}
            </span>
          </>
        );
        return (
          <li key={fila.clave}>
            {alElegir ? (
              <button
                type="button"
                onClick={() => alElegir(fila.clave)}
                title={textoAccion}
                className={cn(REJILLA, compacta && "sm:grid-cols-[minmax(0,1fr)_auto]", "rounded-rel-control transition-colors duration-press hover:bg-rel-surface-subtle focus-visible:outline-2 focus-visible:outline-rel-primary motion-reduce:transition-none")}
              >
                {cuerpo}
                <span className="sr-only">{textoAccion}</span>
              </button>
            ) : (
              <div className={cn(REJILLA, compacta && "sm:grid-cols-[minmax(0,1fr)_auto]")}>{cuerpo}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
  if (!porPagina || filas.length <= porPagina) return lista;
  return (
    <div className="min-w-0">
      {lista}
      <StandardPagination page={pagina} pageSize={porPagina} total={filas.length} itemLabel={etiquetaElemento} onPageChange={setPedida} />
    </div>
  );
}
