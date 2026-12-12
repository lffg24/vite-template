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
// Cada cifra pide un ancho de 1 a 4 columnas (en tableta se recorta a 2 y en móvil a 1).
// La rejilla es «densa»: una cifra angosta sube a llenar el hueco que dejó una ancha, y
// ninguna tarjeta se estira para igualar a su vecina, para que no queden cajas vacías.
//
// ## Reordenar
//
// Con `ordenable`, cada cifra muestra un asa y se arrastra a su nuevo lugar sobre la
// misma rejilla (`@dnd-kit`, que ya estaba en el proyecto). Con teclado: se enfoca el asa,
// espacio para tomarla, flechas para moverla y espacio para soltarla. Al soltar se llama
// `alReordenar` con los ids completos en el orden nuevo; quien llama decide si lo guarda.
//
// ## Estados
//
// Cargando se pinta con esqueleto del kit; sin cifras, con el estado vacío ilustrado.
// Las cifras que fallan o no se pueden ver se dicen en su sitio; las demás siguen.

import {
  DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { GripVertical } from "lucide-react";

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

function Elemento({
  cifra, ordenable, alAbrir,
}: { cifra: CifraCalculada; ordenable: boolean; alAbrir?: (ruta: string) => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: cifra.id, disabled: !ordenable,
  });
  const nombre = cifra.titulo ?? cifra.metrica?.nombre ?? "Cifra";
  return (
    <li
      ref={setNodeRef}
      style={{ transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined, transition }}
      className={cn("min-w-0", cifra.tipo === "kpi" ? "self-stretch" : "self-start", ANCHO[cifra.ancho], isDragging && "z-10 opacity-80 shadow-rel-card")}
    >
      <div className="flex h-full items-stretch gap-2">
        {ordenable ? (
          <button
            type="button"
            ref={setActivatorNodeRef}
            aria-label={`Mover ${nombre}`}
            className="grid w-11 shrink-0 cursor-grab touch-none place-items-center rounded-rel-control border border-dashed border-rel-border-strong bg-rel-surface-subtle text-rel-muted hover:text-rel-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-rel-primary active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <GripVertical aria-hidden="true" className="h-5 w-5" />
          </button>
        ) : null}
        <div className="min-w-0 flex-1 [&>*]:h-full">
          <CifraDelCuadro cifra={cifra} alAbrir={ordenable ? undefined : alAbrir} />
        </div>
      </div>
    </li>
  );
}

export function CuadroDeMando({
  cifras,
  cargando = false,
  etiqueta,
  alAbrir,
  vacio,
  ordenable = false,
  alReordenar,
}: {
  cifras: CifraCalculada[] | null;
  /** Mientras se recalculan (cambio de año) las cifras anteriores se atenúan, no se mezclan. */
  cargando?: boolean;
  etiqueta: string;
  alAbrir?: (ruta: string) => void;
  /** Lo que se muestra si el cuadro no tiene cifras. */
  vacio?: React.ReactNode;
  /** Muestra el asa de cada cifra para arrastrarla. */
  ordenable?: boolean;
  /** Recibe los ids completos en el orden nuevo. */
  alReordenar?: (ids: string[]) => void;
}) {
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  if (cifras === null) {
    return (
      <ZonaCargando cargando esqueleto={<EsqueletoTarjetas tarjetas={4} />} etiqueta={`Cargando ${etiqueta}`}>
        <></>
      </ZonaCargando>
    );
  }
  if (cifras.length === 0) return <>{vacio}</>;

  const ids = cifras.map((c) => c.id);
  const alSoltar = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const de = ids.indexOf(String(active.id));
    const a = ids.indexOf(String(over.id));
    if (de < 0 || a < 0) return;
    const nuevos = [...ids];
    nuevos.splice(a, 0, nuevos.splice(de, 1)[0]);
    alReordenar?.(nuevos);
  };

  return (
    <DndContext sensors={sensores} collisionDetection={closestCenter} onDragEnd={alSoltar}>
      <SortableContext items={ids} strategy={rectSortingStrategy}>
        <ul
          aria-label={etiqueta}
          aria-busy={cargando}
          className={cn(
            "grid grid-flow-dense grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 xl:grid-cols-4",
            cargando && "opacity-60 transition-opacity motion-reduce:transition-none",
          )}
        >
          {cifras.map((c) => (
            <Elemento key={c.id} cifra={c} ordenable={ordenable} alAbrir={alAbrir} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
