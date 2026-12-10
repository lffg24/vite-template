// src/shared/ui/SeleccionVarios.tsx
//
// Elegir VARIOS valores de una lista con búsqueda. Lo elegido queda a la vista
// como fichas que se quitan.
//
// ## Por qué existe
//
// `Seleccion` elige uno; `OpcionesMultiples` pinta todas las opciones como
// casillas, que no sirve con cien valores. Esta pieza es el punto medio: se
// busca en la lista, se agrega y se ve lo elegido de un vistazo. Es la forma de
// los campos de una matriz donde cada celda admite varios valores (controles
// existentes, cargos, efectos).
//
// ## «Registrar nuevo»
//
// Pasa `registrarNuevo` y la primera fila de la lista permite crear el valor
// que falta sin salir de la pantalla (ver `Seleccion`). Quién lo crea y cómo
// queda elegido lo decide la pantalla; aquí solo se avisa.
//
// ## Qué no hace
//
// No guarda estado propio del valor: es controlada, como el resto del kit. No
// ordena lo elegido: conserva el orden en que se agregó.

import { X } from "lucide-react";

import { Button } from "@/components/ui/button";

import { Seleccion } from "./Seleccion";

export function SeleccionVarios({
  opciones,
  valores,
  alCambiar,
  id,
  etiqueta,
  placeholder = "Busca o elige para agregar",
  registrarNuevo,
  deshabilitada,
}: {
  /** Todos los valores posibles; los ya elegidos se ocultan de la lista. */
  opciones: string[];
  valores: string[];
  alCambiar: (valores: string[]) => void;
  id?: string;
  /** Nombre del campo, para anunciar «X elegidos» y «Quitar Y». */
  etiqueta: string;
  placeholder?: string;
  registrarNuevo?: { etiqueta: string; alElegir: (busqueda: string) => void };
  deshabilitada?: boolean;
}) {
  const agregar = (v: string) => {
    if (!valores.includes(v)) alCambiar([...valores, v]);
  };
  return (
    <div className="space-y-2">
      {valores.length ? (
        <ul className="flex flex-wrap gap-1.5" aria-label={`${etiqueta}: elegidos`}>
          {valores.map((v) => (
            <li
              key={v}
              className="inline-flex min-h-8 max-w-full items-center gap-1 rounded-rel-control bg-rel-surface-subtle px-2.5 text-xs font-medium text-rel-dark"
            >
              <span className="min-w-0 break-words">{v}</span>
              {deshabilitada ? null : (
                <Button
                  type="button"
                  variant="relGhost"
                  size="icon"
                  aria-label={`Quitar ${v}`}
                  onClick={() => alCambiar(valores.filter((x) => x !== v))}
                  className="h-6 w-6 min-h-0 rounded-full p-0 text-rel-muted"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      <Seleccion
        id={id}
        aria-label={etiqueta}
        opciones={opciones.filter((v) => !valores.includes(v)).map((v) => ({ valor: v, etiqueta: v }))}
        valor=""
        alCambiar={agregar}
        placeholder={placeholder}
        registrarNuevo={registrarNuevo}
        deshabilitada={deshabilitada}
      />
    </div>
  );
}
