// src/shared/ui/cuadro/CuadroDeMando.tsx
//
// La rejilla de un cuadro de mando: cuatro columnas en escritorio, dos en tableta, una en móvil.
//
// ## Por qué existe
//
// Cualquier módulo que quiera «un tablero de cifras» recibe el mismo: las cifras llegan
// calculadas del servidor y esta pieza solo las coloca. No sabe de qué módulo son.
//
// ## Cómo se coloca
//
// Cada cifra pide un ancho de 1 a 4 columnas. En tableta se recorta a 2 y en móvil a 1,
// para que ninguna quede aplastada. El orden es el de la definición.
//
// ## Estados
//
// Cargando se pinta con esqueleto del kit; sin cifras, con el estado vacío ilustrado.
// Las cifras que fallan o no se pueden ver se dicen en su sitio; las demás siguen.

import { cn } from "@/lib/utils";
import { EsqueletoTarjetas, ZonaCargando } from "@/shared/ui/Esqueleto";
import type { CifraCalculada } from "@/services/tablerosService";

import { CifraDelCuadro } from "./CifraDelCuadro";

const ANCHO: Record<number, string> = {
  1: "",
  2: "md:col-span-2",
  3: "md:col-span-2 xl:col-span-3",
  4: "md:col-span-2 xl:col-span-4",
};

export function CuadroDeMando({
  cifras,
  cargando = false,
  etiqueta,
  alAbrir,
  vacio,
}: {
  cifras: CifraCalculada[] | null;
  /** Mientras se recalculan (cambio de año) las cifras anteriores se atenúan, no se mezclan. */
  cargando?: boolean;
  etiqueta: string;
  alAbrir?: (ruta: string) => void;
  /** Lo que se muestra si el cuadro no tiene cifras. */
  vacio?: React.ReactNode;
}) {
  if (cifras === null) {
    return (
      <ZonaCargando cargando esqueleto={<EsqueletoTarjetas tarjetas={4} />} etiqueta={`Cargando ${etiqueta}`}>
        <></>
      </ZonaCargando>
    );
  }
  if (cifras.length === 0) return <>{vacio}</>;
  return (
    <ul
      aria-label={etiqueta}
      aria-busy={cargando}
      className={cn("grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 xl:grid-cols-4", cargando && "opacity-60 transition-opacity motion-reduce:transition-none")}
    >
      {cifras.map((c) => (
        <li key={c.id} className={cn("min-w-0", ANCHO[c.ancho])}>
          <CifraDelCuadro cifra={c} alAbrir={alAbrir} />
        </li>
      ))}
    </ul>
  );
}
