// La matriz leída como se trabaja: proceso (o área) › contexto de trabajo.
//
// Un contexto es lo que se pidió una sola vez al registrar (zona, actividad,
// tarea); debajo van los peligros de esa tarea. Es la lectura de las celdas
// combinadas del formato de papel. Cada proceso es una sección; abrir una
// cierra las demás para que la página no se alargue.
import { useState } from "react";

import { Pill } from "@/shared/ui/Pill";
import { SeccionPlegable } from "@/shared/ui/SeccionPlegable";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";

export function VistaAgrupada<T>({
  filas,
  grupoDe,
  contextoDe,
  columnas,
  claveFila,
  etiquetaTabla,
}: {
  filas: T[];
  /** Proceso o área de la fila. */
  grupoDe: (fila: T) => string;
  /** «Zona › actividad › tarea»; vacío si la fila no trae contexto. */
  contextoDe: (fila: T) => string;
  columnas: ColumnaTabla<T>[];
  claveFila: (fila: T) => string;
  etiquetaTabla: string;
}) {
  const grupos = new Map<string, Map<string, T[]>>();
  for (const f of filas) {
    const g = grupoDe(f) || "Sin proceso";
    const c = contextoDe(f) || "Sin contexto indicado";
    const contextos = grupos.get(g) ?? new Map<string, T[]>();
    contextos.set(c, [...(contextos.get(c) ?? []), f]);
    grupos.set(g, contextos);
  }
  const claves = [...grupos.keys()];
  // Sin elección, la primera queda abierta: es la que se viene a trabajar.
  const [elegida, setElegida] = useState<string | null | undefined>(undefined);
  const abierta = elegida === undefined ? claves[0] : elegida;

  return (
    <div className="space-y-3">
      {claves.map((g) => {
        const contextos = grupos.get(g)!;
        const total = [...contextos.values()].reduce((n, l) => n + l.length, 0);
        return (
          <SeccionPlegable
            key={g}
            titulo={g}
            estado={<Pill tono="neutro">{total} {total === 1 ? "peligro" : "peligros"}</Pill>}
            abierta={abierta === g}
            alAlternar={(a) => setElegida(a ? g : null)}
          >
            <div className="space-y-5">
              {[...contextos.entries()].map(([contexto, lista]) => (
                <section key={contexto} aria-label={contexto} className="space-y-2">
                  <h3 className="text-sm font-bold text-rel-dark">{contexto}</h3>
                  <TablaDatos filas={lista} columnas={columnas} claveFila={claveFila} etiquetaTabla={`${etiquetaTabla}: ${contexto}`} etiquetaElemento="peligros" vacio="Sin peligros." pieSoloSiExcede />
                </section>
              ))}
            </div>
          </SeccionPlegable>
        );
      })}
    </div>
  );
}
