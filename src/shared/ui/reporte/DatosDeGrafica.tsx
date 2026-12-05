// src/shared/ui/reporte/DatosDeGrafica.tsx
//
// «Ver datos»: la tabla que respalda una gráfica, plegada hasta que se pide.
//
// Existe porque repetir una tabla completa debajo de cada gráfica duplica la
// pantalla, y quitarla deja sin salida a quien necesita la cifra exacta. Es un
// `<details>` nativo: teclado y lector de pantalla sin código propio.

import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

export function DatosDeGrafica({ etiqueta = "Ver datos en tabla", children }: { etiqueta?: string; children: ReactNode }) {
  return (
    <details className="group mt-3 min-w-0 border-t border-rel-border pt-1">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-rel-primary focus-visible:outline-2 focus-visible:outline-rel-primary">
        <ChevronDown aria-hidden="true" className="h-4 w-4 transition-[rotate] duration-press group-open:rotate-180 motion-reduce:transition-none" />
        {etiqueta}
      </summary>
      <div className="mt-2 min-w-0">{children}</div>
    </details>
  );
}
