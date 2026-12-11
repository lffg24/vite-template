// src/shared/ui/ambiente/formas.tsx
//
// Las formas de ABRIL Ambient: vectores sin fondo, sin texto y sin color propio.
//
// Cada forma pinta SOLO con los cuatro tokens `--ambiente-*` (clases
// `fill-ambiente-*` / `stroke-ambiente-trazo`), que cambian con el tema y con
// la superficie. Ninguna forma lleva un `#hex`: un hex es un color que no sabe
// en que tema esta, que es exactamente el defecto de los bocetos que dieron
// origen a esto. Un guardia en `nucleo.test.ts` lo impide.
//
// Son hijas de lo que ya existe: la hoja y la curva salen de las ilustraciones
// de personaje (`ABRIL Soft Dimensional`), no de un lenguaje nuevo.

import { useId } from "react";

import { cn } from "@/lib/utils";

type FormaProps = { className?: string };

const BASE = "block h-auto w-full";

/** Tres capas orgánicas apiladas, pensadas para una esquina superior. */
export function Capas({ className }: FormaProps) {
  return (
    <svg viewBox="0 0 320 240" aria-hidden="true" focusable="false" className={cn(BASE, className)}>
      <path d="M320 0V190C270 196 232 172 214 134C196 96 150 76 96 70C150 36 222 14 320 0Z" className="fill-ambiente-1" />
      <path d="M320 0V126C282 130 252 114 238 88C224 62 186 46 150 44C200 20 262 4 320 0Z" className="fill-ambiente-2" />
      <path d="M320 0V62C298 64 280 52 272 38C264 24 244 14 224 12C252 4 288 0 320 0Z" className="fill-ambiente-3 opacity-60" />
    </svg>
  );
}

/** Hojas estilizadas, tomadas de la silueta de las ilustraciones. */
export function Hojas({ className }: FormaProps) {
  const hoja = "M0 0C34-8 62-44 54-104C8-88-18-40 0 0Z";
  return (
    <svg viewBox="0 0 240 200" aria-hidden="true" focusable="false" className={cn(BASE, className)}>
      <g transform="translate(70 196) rotate(-24)">
        <path d={hoja} className="fill-ambiente-3 opacity-70" />
        <path d="M0 0C14-26 30-54 50-96" fill="none" strokeWidth="1.5" className="stroke-ambiente-trazo" />
      </g>
      <g transform="translate(112 198) rotate(8) scale(1.15)">
        <path d={hoja} className="fill-ambiente-2" />
        <path d="M0 0C14-26 30-54 50-96" fill="none" strokeWidth="1.5" className="stroke-ambiente-trazo" />
      </g>
      <g transform="translate(150 200) rotate(36) scale(0.9)">
        <path d={hoja} className="fill-ambiente-1" />
        <path d="M0 0C14-26 30-54 50-96" fill="none" strokeWidth="1.5" className="stroke-ambiente-trazo" />
      </g>
    </svg>
  );
}

/** Ondas de continuidad, para el borde inferior de una cabecera. Se estira a lo ancho. */
export function Ondas({ className }: FormaProps) {
  return (
    <svg
      viewBox="0 0 800 160"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={cn("block h-full w-full", className)}
    >
      <path d="M0 96C120 44 220 140 340 92S560 44 680 90S760 108 800 84V160H0Z" className="fill-ambiente-1" />
      <path d="M0 118C130 78 230 150 360 116S580 82 700 118S770 128 800 112V160H0Z" className="fill-ambiente-2" />
      <path
        d="M0 76C120 24 220 120 340 72S560 24 680 70S760 88 800 64"
        fill="none"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        className="stroke-ambiente-trazo"
      />
    </svg>
  );
}

/** Anillos y un arco: la identidad 360, sin personajes. */
export function Orbita({ className }: FormaProps) {
  return (
    <svg viewBox="0 0 320 320" aria-hidden="true" focusable="false" className={cn(BASE, className)}>
      <circle cx="160" cy="160" r="140" fill="none" strokeWidth="1.5" strokeDasharray="2 8" className="stroke-ambiente-trazo" />
      <circle cx="160" cy="160" r="104" fill="none" strokeWidth="1.5" className="stroke-ambiente-trazo" />
      <circle cx="160" cy="160" r="68" fill="none" strokeWidth="14" className="stroke-ambiente-1" />
      <path d="M160 20A140 140 0 0 1 300 160" fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-ambiente-3 opacity-70" />
      <circle cx="160" cy="160" r="22" className="fill-ambiente-2" />
      <circle cx="300" cy="160" r="6" className="fill-ambiente-3" />
      <circle cx="56" cy="262" r="4" className="fill-ambiente-2" />
    </svg>
  );
}

/** Retícula de micropuntos que se desvanece hacia un borde. */
export function Puntos({ className }: FormaProps) {
  // `useId` devuelve `:r1:`; los dos puntos no valen dentro de `url(#…)`.
  const id = `puntos-${useId().replace(/:/g, "")}`;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={cn("block h-full w-full", className)}
      style={{
        maskImage: "radial-gradient(circle farthest-corner at 100% 0%, black 22%, transparent 82%)",
        WebkitMaskImage: "radial-gradient(circle farthest-corner at 100% 0%, black 22%, transparent 82%)",
      }}
    >
      <defs>
        <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.4" className="fill-ambiente-3" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** Resplandor suave: un degradado, no una imagen. Cero bytes de recurso. */
export function Resplandor({ className }: FormaProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("block aspect-square w-full rounded-full", className)}
      style={{ background: "radial-gradient(closest-side, hsl(var(--ambiente-3) / 0.38), transparent)" }}
    />
  );
}
