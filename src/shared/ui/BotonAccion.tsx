import { useContext, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { BarraAccionesContext } from "./BarraAccionesContext";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Variante = "principal" | "secundaria";

/**
 * Acción táctil del núcleo para los recorridos de participante.
 *
 * Define el TAMAÑO, no el color ni el comportamiento. Lo demás —el acento, el
 * anillo de foco, la curva de movimiento, el hundido al pulsar, el estado
 * desactivado— sale de las variantes `rel` y `relOutline` del botón de la casa.
 *
 * Antes este archivo repetía esos colores por su cuenta, así que el botón del
 * participante era el único del producto que no se hundía al pulsarse y el
 * único que apagaba su foco de otra manera: dos botones del mismo tono que
 * respondían distinto al mismo gesto.
 *
 * Lo que sí es suyo, y por eso sigue aquí: 56 px de alto y todo el ancho. Se
 * pulsa con el pulgar, de pie, quizá con guantes; los objetivos táctiles
 * pequeños son la primera causa de que un formulario móvil se sienta roto.
 */
export function BotonAccion({
  children,
  variante = "principal",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variante?: Variante;
}) {
  return (
    <Button
      {...props}
      variant={variante === "principal" ? "rel" : "relOutline"}
      className={cn(
        "min-h-14 w-full px-6 py-3 font-rel-heading text-base font-bold",
        className
      )}
    >
      {children}
    </Button>
  );
}

export function BarraAccionesMovil({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const barraRef = useRef<HTMLDivElement>(null);
  const [altoBarra, setAltoBarra] = useState<number | null>(null);
  const registrarAltura = useContext(BarraAccionesContext);

  useLayoutEffect(() => {
    const barra = barraRef.current;
    if (!barra) return;
    const ventana = barra.ownerDocument.defaultView ?? window;

    const medir = () => {
      const alto = Math.ceil(barra.getBoundingClientRect().height);
      if (alto > 0) {
        setAltoBarra((actual) => actual === alto ? actual : alto);
        registrarAltura?.(alto);
      }
    };

    const ajustarAlViewportVisible = () => {
      // iOS Safari puede desplazar el visual viewport respecto al layout
      // viewport al contraer sus barras o al hacer zoom. La compensación
      // mantiene la acción junto al borde que la persona realmente ve.
      const desfase = Math.max(0, ventana.visualViewport?.offsetTop ?? 0);
      barra.style.bottom = `${-desfase}px`;
      medir();
    };

    ajustarAlViewportVisible();
    let frame = 0;
    const pedirMedida = () => {
      ventana.cancelAnimationFrame(frame);
      frame = ventana.requestAnimationFrame(medir);
    };
    const Observador = (ventana as Window & typeof globalThis).ResizeObserver;
    const observador = typeof Observador === "undefined" ? null : new Observador(pedirMedida);
    observador?.observe(barra);
    ventana.addEventListener("resize", ajustarAlViewportVisible);
    ventana.visualViewport?.addEventListener("resize", ajustarAlViewportVisible);
    ventana.visualViewport?.addEventListener("scroll", ajustarAlViewportVisible);

    return () => {
      observador?.disconnect();
      ventana.cancelAnimationFrame(frame);
      ventana.removeEventListener("resize", ajustarAlViewportVisible);
      ventana.visualViewport?.removeEventListener("resize", ajustarAlViewportVisible);
      ventana.visualViewport?.removeEventListener("scroll", ajustarAlViewportVisible);
      registrarAltura?.(null);
    };
  }, [registrarAltura]);

  return (
    <div className="w-full">
      <div
        ref={barraRef}
        data-testid="barra-acciones-movil"
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 border-t border-rel-border bg-rel-surface/95 px-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-4 shadow-rel-floating backdrop-blur",
          "lg:static lg:inset-auto lg:z-auto lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none",
          className
        )}
      >
        {children}
      </div>
      {!registrarAltura && altoBarra !== null ? (
        <div aria-hidden="true" className="lg:hidden" style={{ height: `${altoBarra}px` }} />
      ) : null}
    </div>
  );
}
