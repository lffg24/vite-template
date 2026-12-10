// Renderiza los componentes reales en otro viewport, sin navegar a una ruta pública.
// El iframe aísla media queries, scroll y acciones fijas; el padre controla la simulación.
// Sólo aloja JSX propio, no HTML suministrado por usuarios ni documentos remotos.
// WebKit requiere allow-scripts para ejecutar los eventos React del portal.
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export function VistaPreviaDispositivo({ children, ancho = 390, alto = 760, titulo = "Vista previa móvil" }: {
  children: ReactNode; ancho?: number; alto?: number; titulo?: string;
}) {
  const marco = useRef<HTMLIFrameElement>(null);
  const contenedor = useRef<HTMLDivElement>(null);
  const [cuerpo, setCuerpo] = useState<HTMLElement | null>(null);
  const [escala, setEscala] = useState(1);

  useLayoutEffect(() => {
    const nodo = contenedor.current;
    if (!nodo) return;
    const medir = () => setEscala(Math.min(1, nodo.getBoundingClientRect().width / ancho));
    medir();
    // Medir fuera de la entrega del observer evita realimentar el layout
    // cuando ajustar la altura del marco cambia el espacio disponible.
    let frame = 0;
    const observador = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(medir);
    });
    observador.observe(nodo);
    return () => { observador.disconnect(); cancelAnimationFrame(frame); };
  }, [ancho]);

  function prepararMarco() {
    const doc = marco.current?.contentDocument;
    if (!doc?.body) return;
    const base = doc.createElement("base");
    base.href = window.location.origin + "/";
    doc.head.replaceChildren(base, ...Array.from(document.head.querySelectorAll('style, link[rel="stylesheet"]')).map(nodo => nodo.cloneNode(true)));
    doc.documentElement.className = document.documentElement.className;
    // Los estilos deben existir ANTES de montar el formulario y medir la barra.
    // Así nunca medimos un árbol temporal sin CSS ni realimentamos sus observers.
    setCuerpo(doc.body);
  }

  return <div ref={contenedor} className="mx-auto w-full max-w-sm overflow-hidden rounded-rel-panel border border-rel-border bg-rel-surface" style={{ height: alto * escala }}>
    <iframe ref={marco} title={titulo} sandbox="allow-same-origin allow-scripts" srcDoc={'<!doctype html><html lang="es"><head></head><body></body></html>'}
      onLoad={prepararMarco}
      className="origin-top-left border-0" style={{ width: ancho, height: alto, transform: `scale(${escala})` }} />
    {cuerpo ? createPortal(children, cuerpo) : null}
  </div>;
}
