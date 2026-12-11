// src/shared/ui/ambiente/Ambiente.tsx
//
// ABRIL Ambient: la capa decorativa detrás del contenido.
//
// ## Qué es y qué no es
//
// Es la SEGUNDA familia gráfica del producto. La primera (`illustration/`) son
// los personajes y las escenas: dicen algo concreto (curso vacío, constancia
// emitida). Esta no dice nada: da profundidad e identidad a una superficie con
// formas, ondas y anillos. Conviven; ninguna sustituye a la otra.
//
// ## Tres capas, cada una en su sitio
//
//   superficie  → el color de fondo y el tema (tokens CSS, ya existía)
//   ambiente    → ESTE componente: SVG sin fondo, `aria-hidden`, sin eventos
//   contenido   → React, siempre por encima (`relative z-10`)
//
// ## Reglas que el componente impone, no que el desarrollador recuerda
//
//   - Decorativo siempre: `aria-hidden`, `pointer-events-none`, sin foco.
//   - Nunca desborda: la capa recorta (`overflow-hidden`), asi que una forma
//     desplazada al borde NO crea scroll horizontal en el telefono.
//   - El texto manda: las formas GRANDES (capas, ondas, resplandor) no superan
//     ~1,3:1 contra la superficie, asi que el contraste del texto encima no
//     cambia; los acentos pequenos (puntos, arco) llegan a ~1,6:1 y se
//     desvanecen o se apartan de los parrafos. `media` es solo para cabeceras y
//     pantallas de entrada, donde no hay texto denso encima.
//   - Responsive por composición, no por pantalla: en <640 px las formas se
//     encogen, bajan de opacidad y las secundarias se ocultan.
//   - Sin movimiento propio: es estatico. El unico efecto es un fundido de
//     entrada de 500 ms que `prefers-reduced-motion` anula.
//   - No va en tablas, matrices, constructores ni formularios densos (misma
//     regla que las ilustraciones). Ver docs/design/ABRIL360_AMBIENT.md.
//
// ## Un solo punto de verdad
//
// Las composiciones viven en `COMPOSICIONES`: posición, tamaño y visibilidad
// por breakpoint de cada forma. Una pantalla elige un NOMBRE, nunca coloca una
// forma a mano.

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { Capas, Hojas, Ondas, Orbita, Puntos, Resplandor } from "./formas";

export type ComposicionAmbiente = "esquina" | "ola" | "orbita" | "puntos" | "hojas";
export type IntensidadAmbiente = "sutil" | "media";

type Pieza = { forma: (p: { className?: string }) => ReactNode; clase: string };

/**
 * Posición, tamaño y visibilidad de cada forma. Las clases son de la capa
 * (`absolute`) y ya incluyen el comportamiento móvil.
 */
export const COMPOSICIONES: Record<ComposicionAmbiente, Pieza[]> = {
  // Cabeceras y paneles: capas arriba a la derecha, hojas abajo a la izquierda.
  esquina: [
    { forma: Capas, clase: "-right-4 -top-4 w-40 sm:w-56 lg:w-72" },
    { forma: Hojas, clase: "-bottom-6 -left-6 hidden w-36 sm:block lg:w-48" },
  ],
  // Entradas y pantallas de bienvenida: una ola al pie y un resplandor arriba.
  ola: [
    { forma: Resplandor, clase: "-right-12 -top-16 w-56 sm:w-80" },
    { forma: Ondas, clase: "inset-x-0 bottom-0 h-16 sm:h-24" },
  ],
  // Cabecera institucional oscura: anillos a un lado, cortados por el borde.
  orbita: [
    { forma: Resplandor, clase: "-right-10 -top-20 w-64 sm:w-96" },
    { forma: Orbita, clase: "-right-32 top-1/2 w-52 -translate-y-1/2 sm:-right-12 sm:w-72 lg:w-96" },
  ],
  // Lo más ligero: micropuntos en una esquina. Para tarjetas grandes.
  puntos: [{ forma: Puntos, clase: "right-0 top-0 h-32 w-48 sm:h-40 sm:w-72" }],
  // Acompañamiento cálido: hojas y un resplandor, para estados vacíos y cierres.
  hojas: [
    { forma: Resplandor, clase: "-left-10 -bottom-16 w-56 sm:w-72" },
    { forma: Hojas, clase: "-bottom-4 -right-4 w-32 sm:w-44 lg:w-56" },
  ],
};

export type AmbienteProps = {
  composicion: ComposicionAmbiente;
  intensidad?: IntensidadAmbiente;
  /** `true` sobre una superficie oscura aunque el tema sea claro (cabecera institucional). */
  sobreOscuro?: boolean;
  className?: string;
};

/**
 * La capa decorativa. Va como PRIMER hijo de un contenedor `relative isolate`
 * (o dentro de `SuperficieAmbiente`, que ya lo es).
 */
export function Ambiente({ composicion, intensidad = "sutil", sobreOscuro = false, className }: AmbienteProps) {
  return (
    <div
      aria-hidden="true"
      data-ambiente={composicion}
      data-intensidad={intensidad}
      className={cn(
        "ambiente pointer-events-none absolute inset-0 -z-10 overflow-hidden print:hidden",
        sobreOscuro && "ambiente-oscuro",
        intensidad === "media" ? "ambiente-media" : "ambiente-sutil",
        className,
      )}
    >
      {COMPOSICIONES[composicion].map(({ forma: Forma, clase }, i) => (
        <span key={i} className={cn("absolute", clase)}>
          <Forma />
        </span>
      ))}
    </div>
  );
}

/**
 * Atajo: un contenedor que ya es `relative isolate overflow-hidden` con la capa
 * ambiental dentro y el contenido por encima.
 */
export function SuperficieAmbiente({
  children,
  className,
  ...ambiente
}: AmbienteProps & { children: ReactNode }) {
  return (
    <div className={cn("relative isolate overflow-hidden", className)}>
      <Ambiente {...ambiente} />
      {children}
    </div>
  );
}
