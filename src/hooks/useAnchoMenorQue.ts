// ¿El CONTENEDOR mide menos que `limite` px? La ventana no basta: con la barra
// lateral abierta, a 768 px de ventana una tabla solo dispone de unos 400.
// Sin `limite` no observa nada.
import { useCallback, useRef, useState } from "react";

export function useAnchoMenorQue(limite?: number) {
  const [menor, setMenor] = useState(false);
  const observador = useRef<ResizeObserver | null>(null);
  const ref = useCallback(
    (nodo: HTMLElement | null) => {
      observador.current?.disconnect();
      if (!nodo || !limite) return;
      const medir = () => setMenor(nodo.clientWidth > 0 && nodo.clientWidth < limite);
      medir();
      observador.current = new ResizeObserver(medir);
      observador.current.observe(nodo);
    },
    [limite],
  );
  return [ref, menor] as const;
}
