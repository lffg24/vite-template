import { useLayoutEffect, useRef } from "react";
import { fireEvent, render, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { VistaPreviaDispositivo } from "./VistaPreviaDispositivo";

it("instala los estilos antes de montar el contenido real en un documento aislado", () => {
  const estilo = document.createElement("style");
  estilo.textContent = ".prueba-preview { color: red; }";
  document.head.appendChild(estilo);
  let teniaEstilosAlMontar = false;
  function Contenido() {
    const ref = useRef<HTMLParagraphElement>(null);
    useLayoutEffect(() => { teniaEstilosAlMontar = Boolean(ref.current?.ownerDocument.head.textContent?.includes("prueba-preview")); }, []);
    return <p ref={ref}>Componente real</p>;
  }
  const { container, unmount } = render(<VistaPreviaDispositivo><Contenido /></VistaPreviaDispositivo>);
  const iframe = container.querySelector("iframe")!;
  fireEvent.load(iframe);
  expect(within(iframe.contentDocument!.body).getByText("Componente real")).toBeTruthy();
  expect(teniaEstilosAlMontar).toBe(true);
  expect(iframe).toHaveAttribute("sandbox", "allow-same-origin allow-scripts");
  unmount();
  estilo.remove();
});
