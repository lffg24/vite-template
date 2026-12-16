import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EditorDocumento } from "./EditorDocumento";

const TEXTO = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Alcance general" }] }] };

// El DOM simulado no sabe medir texto, y el editor desplaza hasta el cursor al
// enfocar. En un navegador real estas medidas existen.
const caja = () => ({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => ({}) });
for (const prototipo of [Range.prototype, Text.prototype as unknown as Range]) {
  prototipo.getClientRects = () => [] as unknown as DOMRectList;
  prototipo.getBoundingClientRect = caja;
}

describe("EditorDocumento", () => {
  it.each(["script", "img", "svg"])("conserva %s escrito como texto sin crear HTML ejecutable", async (etiqueta) => {
    const texto = `<${etiqueta} onload="alert(document.domain)" onerror="alert(1)">contenido</${etiqueta}>`;
    const valor = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: texto }] }] };
    render(<EditorDocumento etiqueta="Descripción segura" valor={valor} soloLectura />);
    const documento = await screen.findByRole("document", { name: "Descripción segura" });
    expect(documento).toHaveTextContent(texto);
    expect(documento.querySelector("script,img,svg,[onload],[onerror]")).toBeNull();
  });

  it("los datos automáticos preservan texto y no interpretan atributos o etiquetas", async () => {
    const texto = '<img src=x onerror="alert(1)">';
    const valor = { type: "doc", content: [{ type: "paragraph", content: [
      { type: "datoAutomatico", attrs: { clave: 'empresa" onmouseover="alert(1)', texto } },
    ] }] };
    render(<EditorDocumento etiqueta="Datos seguros" valor={valor} soloLectura />);
    const documento = await screen.findByRole("document", { name: "Datos seguros" });
    expect(documento).toHaveTextContent(texto);
    // ProseMirror inserta un img separador sin src para sus nodos atómicos.
    // El payload no puede introducir una imagen con origen ni manejadores.
    expect(documento.querySelector("img[src],script,[onerror],[onmouseover]")).toBeNull();
  });

  it("nombra el campo y su barra, e inserta un dato automático indivisible", async () => {
    const alCambiar = vi.fn();
    render(<EditorDocumento etiqueta="Alcance" valor={TEXTO} alCambiar={alCambiar} datos={[{ clave: "empresa", etiqueta: "Razón social", valor: "Acme SAS" }]} />);
    expect(await screen.findByRole("textbox", { name: "Alcance" })).toHaveTextContent("Alcance general");
    expect(screen.getByRole("toolbar", { name: "Formato de Alcance" })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Insertar dato automático" }), { target: { value: "empresa" } });
    await waitFor(() => expect(JSON.stringify(alCambiar.mock.calls.at(-1)?.[0])).toContain('"datoAutomatico"'));
  });

  it("en solo lectura no hay barra ni campo editable", async () => {
    render(<EditorDocumento etiqueta="Alcance" valor={TEXTO} soloLectura />);
    expect(await screen.findByText("Alcance general")).toBeInTheDocument();
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
