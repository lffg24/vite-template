// src/shared/ui/LogoEmpresa.tsx
//
// El logo de una empresa, donde haga falta: menú, selector, constancias, cabecera
// pública de CX. Es PRESENTACIONAL: recibe las direcciones de las variantes y
// decide cuál mostrar. No conoce el API.
//
// Por qué existe como pieza del kit: el logo se va a usar en cinco sitios, y
// cada uno habría resuelto por su cuenta tres preguntas que tienen una sola
// respuesta correcta:
//
//   1. ¿Cuál variante? Horizontal pide la horizontal y, si no hay, la
//      principal (y al revés). Sobre fondo oscuro pide la variante para fondo
//      oscuro.
//   2. ¿Y si no hay variante para fondo oscuro? Un logo de tinta oscura sobre
//      fondo oscuro no se lee. Se pone sobre una ficha blanca: legible siempre,
//      sin pedirle a la empresa más archivos de los que tiene.
//   3. ¿Y si no hay logo, o la imagen no carga? Las iniciales de la empresa, el
//      mismo avatar que ya usa el selector. Nunca un icono de imagen rota.
//
// Cualquier forma sirve. Un logo cuadrado, vertical o muy ancho se muestra sin
// deformarlo: la altura la fija el tamaño y el ancho sale de la imagen (con un
// tope). Donde el hueco es cuadrado (avatares, filas de lista) pasa `cuadro`:
// si el logo resulta ser una tira ancha, que a esa escala no se leería, se
// dibujan las iniciales en su lugar.
//
// Accesibilidad: con `decorativo` la imagen va con `alt=""` (el nombre de la
// empresa ya está escrito al lado); sin él, el `alt` es el nombre.

import { useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface LogosEmpresa {
  principal?: string | null;
  horizontal?: string | null;
  sobreOscuro?: string | null;
}

export type FondoLogo = "claro" | "oscuro";
export type FormaLogo = "principal" | "horizontal";
export type TamanoLogo = "sm" | "md" | "lg";

export interface LogoElegido {
  url: string;
  /** Sobre fondo oscuro y sin variante propia: va dentro de una ficha blanca. */
  enFicha: boolean;
}

/** La decisión, sin pintar nada. Exportada para probarla sin DOM. */
export function elegirLogo(
  logos: LogosEmpresa | null | undefined,
  forma: FormaLogo,
  fondo: FondoLogo,
): LogoElegido | null {
  if (!logos) return null;
  if (fondo === "oscuro" && logos.sobreOscuro) return { url: logos.sobreOscuro, enFicha: false };
  const url =
    forma === "horizontal"
      ? logos.horizontal || logos.principal
      : logos.principal || logos.horizontal;
  if (!url) return null;
  return { url, enFicha: fondo === "oscuro" };
}

function iniciales(nombre: string): string {
  const letras = nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  return letras || "EM";
}

const ALTO: Record<TamanoLogo, string> = { sm: "h-8", md: "h-11", lg: "h-16" };
const LADO: Record<TamanoLogo, string> = { sm: "w-8", md: "w-11", lg: "w-16" };
const LADO_MAX: Record<TamanoLogo, string> = { sm: "max-w-8", md: "max-w-11", lg: "max-w-16" };
/** Más ancho que 1,6 a 1 deja de leerse dentro de un cuadro. */
const RAZON_MAXIMA_EN_CUADRO = 1.6;
const ANCHO_MAX: Record<TamanoLogo, string> = { sm: "max-w-28", md: "max-w-40", lg: "max-w-56" };

export interface LogoEmpresaProps {
  nombre: string;
  logos?: LogosEmpresa | null;
  forma?: FormaLogo;
  fondo?: FondoLogo;
  tamano?: TamanoLogo;
  /** Hueco cuadrado (avatar, fila de lista): un logo muy ancho cede su sitio a las iniciales. */
  cuadro?: boolean;
  /** El nombre ya está escrito junto al logo: la imagen no lo repite a los lectores de pantalla. */
  decorativo?: boolean;
  className?: string;
  respaldo?: ReactNode;
  prioridad?: boolean;
}

export function LogoEmpresa({
  nombre,
  logos,
  forma = "principal",
  fondo = "claro",
  tamano = "md",
  cuadro = false,
  decorativo = false,
  className,
  respaldo,
  prioridad = false,
}: LogoEmpresaProps) {
  const elegido = elegirLogo(logos, forma, fondo);
  const [fallida, setFallida] = useState<string | null>(null);

  if (!elegido || fallida === elegido.url) {
    if (respaldo !== undefined) return <>{respaldo}</>;
    return (
      <span
        role={decorativo ? undefined : "img"}
        aria-label={decorativo ? undefined : nombre}
        aria-hidden={decorativo ? true : undefined}
        className={cn(
          "grid shrink-0 place-items-center rounded-rel-control bg-rel-sky text-sm font-bold text-rel-dark",
          ALTO[tamano],
          LADO[tamano],
          className,
        )}
      >
        {iniciales(nombre)}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        elegido.enFicha && "rounded-rel-control bg-white p-1",
        className,
      )}
    >
      <img
        src={elegido.url}
        alt={decorativo ? "" : nombre}
        loading={prioridad ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        onError={() => setFallida(elegido.url)}
        onLoad={(e) => {
          const { naturalWidth: ancho, naturalHeight: alto } = e.currentTarget;
          if (cuadro && alto > 0 && ancho / alto > RAZON_MAXIMA_EN_CUADRO) setFallida(elegido.url);
        }}
        className={cn(
          "w-auto object-contain",
          ALTO[tamano],
          cuadro ? LADO_MAX[tamano] : ANCHO_MAX[tamano],
        )}
      />
    </span>
  );
}
