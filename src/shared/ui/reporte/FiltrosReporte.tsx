// src/shared/ui/reporte/FiltrosReporte.tsx
//
// La barra de filtros de un reporte y las fichas de lo que está filtrando.
//
// Existe porque una rejilla con ocho campos empuja los resultados fuera de la
// primera pantalla y, una vez aplicados, no se ve qué está recortando las
// cifras. Quedan a la vista los dos o tres filtros que se usan siempre; el
// resto va en un `PanelLateral`; cada filtro activo es una ficha que se quita
// con un toque.
//
// No guarda estado de filtros: eso es de la pantalla (idealmente en la URL).

import { SlidersHorizontal, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";

import { Caja } from "../Caja";
import { PanelLateral } from "../PanelLateral";

export function BarraFiltros({
  children,
  avanzados,
  activosAvanzados = 0,
  descripcionAvanzados,
  plegarEnMovil = false,
}: {
  /** Los filtros principales. Tres como mucho. */
  children: ReactNode;
  avanzados?: ReactNode;
  activosAvanzados?: number;
  descripcionAvanzados?: string;
  /**
   * En móvil deja solo el botón «Filtros» y lleva todos los campos al panel. Exige
   * `FiltrosActivos` al lado: con los campos guardados, las fichas son lo que dice
   * qué está recortando las cifras.
   */
  plegarEnMovil?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const plegada = useIsMobile() && plegarEnMovil;
  if (plegada) {
    return (
      <div role="search" aria-label="Filtros del reporte">
        <Button type="button" variant="relOutline" className="min-h-11 w-full" onClick={() => setAbierto(true)}>
          <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
          Filtros
        </Button>
        <PanelLateral
          abierto={abierto}
          alCerrar={() => setAbierto(false)}
          titulo="Filtros"
          descripcion={descripcionAvanzados}
          acciones={
            <Button type="button" variant="rel" onClick={() => setAbierto(false)}>
              Ver resultados
            </Button>
          }
        >
          <div className="grid gap-4">
            {children}
            {avanzados}
          </div>
        </PanelLateral>
      </div>
    );
  }
  return (
    <Caja papel="caja" como="section">
      <div
        role="search"
        aria-label="Filtros del reporte"
        className="grid min-w-0 grid-cols-2 items-end gap-3 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto]"
      >
        {children}
        {avanzados ? (
          <Button type="button" variant="relOutline" className="min-h-11" onClick={() => setAbierto(true)}>
            <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
            Más filtros{activosAvanzados ? ` (${activosAvanzados})` : ""}
          </Button>
        ) : null}
      </div>
      {avanzados ? (
        <PanelLateral
          abierto={abierto}
          alCerrar={() => setAbierto(false)}
          titulo="Más filtros"
          descripcion={descripcionAvanzados}
          acciones={
            <Button type="button" variant="rel" onClick={() => setAbierto(false)}>
              Ver resultados
            </Button>
          }
        >
          <div className="grid gap-4">{avanzados}</div>
        </PanelLateral>
      ) : null}
    </Caja>
  );
}

export type FichaFiltro = { clave: string; etiqueta: string; alQuitar: () => void };

export function FiltrosActivos({ fichas, alLimpiar }: { fichas: FichaFiltro[]; alLimpiar: () => void }) {
  if (!fichas.length) return null;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2" aria-label="Filtros activos" role="group">
      {fichas.map((ficha) => (
        <Button
          key={ficha.clave}
          type="button"
          variant="relOutline"
          className="min-h-11 max-w-full"
          aria-label={`Quitar filtro ${ficha.etiqueta}`}
          onClick={ficha.alQuitar}
        >
          <span className="truncate">{ficha.etiqueta}</span>
          <X aria-hidden="true" className="h-4 w-4 shrink-0" />
        </Button>
      ))}
      <Button type="button" variant="relGhost" className="min-h-11" onClick={alLimpiar}>
        Limpiar filtros
      </Button>
    </div>
  );
}
