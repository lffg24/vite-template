// src/shared/ui/MenuOpciones.tsx
//
// El botón «⋯» de un bloque: filtros que se marcan y acciones sueltas.
//
// ## Por qué existe
//
// Cada lista acaba pidiendo «ocultar las cerradas», «exportar», etc. Sin un
// sitio común, cada filtro nuevo es otro botón en la cabecera y en móvil no
// caben. Aquí se suman opciones sin cambiar la pantalla.

import { useState } from "react";
import { MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function MenuOpciones({
  etiqueta,
  filtros = [],
  acciones = [],
}: {
  /** Nombre del botón para lectores de pantalla: «Opciones de subtareas». */
  etiqueta: string;
  filtros?: ReadonlyArray<{ id: string; texto: string; marcado: boolean; alCambiar: (marcado: boolean) => void }>;
  acciones?: ReadonlyArray<{ id: string; texto: string; alElegir: () => void }>;
}) {
  const [abierto, setAbierto] = useState(false);
  return (
    <Popover open={abierto} onOpenChange={setAbierto}>
      <PopoverTrigger asChild>
        <Button type="button" variant="relOutline" size="icon" aria-label={etiqueta} className="h-11 w-11">
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 rounded-rel-card p-2">
        {filtros.map((f) => (
          <label key={f.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-rel-card px-2 text-sm text-rel-dark hover:bg-rel-neutral-subtle">
            <Checkbox checked={f.marcado} onCheckedChange={(v) => f.alCambiar(v === true)} />
            <span>{f.texto}</span>
          </label>
        ))}
        {acciones.map((a) => (
          <button
            key={a.id}
            type="button"
            className="flex min-h-11 w-full items-center rounded-rel-card px-2 text-left text-sm text-rel-dark hover:bg-rel-neutral-subtle"
            onClick={() => { setAbierto(false); a.alElegir(); }}
          >
            {a.texto}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
