import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { documentoDesdeTexto, documentoVacio } from "./documentoTexto";
import { TextoEnriquecidoEnLinea } from "./TextoEnriquecidoEnLinea";

const DOC = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Revisar con el COPASST" }] }] };

describe("documentoTexto", () => {
  it("convierte líneas en párrafos y detecta lo vacío", () => {
    expect(documentoDesdeTexto("a\n\nb")).toEqual({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "a" }] },
        { type: "paragraph" },
        { type: "paragraph", content: [{ type: "text", text: "b" }] },
      ],
    });
    expect(documentoVacio(null)).toBe(true);
    expect(documentoVacio({ type: "doc", content: [{ type: "paragraph" }] })).toBe(true);
    expect(documentoVacio({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "  " }] }] })).toBe(true);
    expect(documentoVacio(DOC)).toBe(false);
    expect(documentoVacio({ type: "doc", content: [{ type: "table", content: [] }] })).toBe(false);
  });
});

describe("TextoEnriquecidoEnLinea", () => {
  it("en reposo muestra el texto con formato dentro de un botón con nombre", async () => {
    render(<TextoEnriquecidoEnLinea etiqueta="Descripción" valor={DOC} alGuardar={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Editar Descripción" })).toBeInTheDocument();
    expect(await screen.findByText("Revisar con el COPASST")).toBeInTheDocument();
  });

  it("sin texto muestra el texto de vacío", () => {
    render(<TextoEnriquecidoEnLinea etiqueta="Descripción" valor={null} vacio="Agrega una descripción…" alGuardar={vi.fn()} />);
    expect(screen.getByText("Agrega una descripción…")).toBeInTheDocument();
  });

  it("abre el editor con barra de formato y Cancelar descarta", async () => {
    const guardar = vi.fn();
    render(<TextoEnriquecidoEnLinea etiqueta="Descripción" valor={DOC} alGuardar={guardar} />);
    fireEvent.click(screen.getByRole("button", { name: "Editar Descripción" }));
    expect(await screen.findByRole("toolbar", { name: /formato de descripción/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Insertar tabla" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(guardar).not.toHaveBeenCalled();
  });

  it("sin cambios, Guardar no llama al servidor", async () => {
    const guardar = vi.fn();
    render(<TextoEnriquecidoEnLinea etiqueta="Descripción" valor={DOC} alGuardar={guardar} />);
    fireEvent.click(screen.getByRole("button", { name: "Editar Descripción" }));
    await screen.findByRole("toolbar");
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(guardar).not.toHaveBeenCalled();
  });

  it("si guardar falla muestra el motivo y el editor sigue abierto", async () => {
    const guardar = vi.fn().mockRejectedValue(new Error("Sin permiso para editar."));
    render(<TextoEnriquecidoEnLinea etiqueta="Descripción" valor={null} alGuardar={guardar} />);
    fireEvent.click(screen.getByRole("button", { name: "Editar Descripción" }));
    const editor = await screen.findByRole("textbox", { name: "Descripción" });
    fireEvent.click(screen.getByRole("button", { name: "Negrita" }));
    editor.focus();
    // Escribir en ProseMirror desde jsdom no es fiable: se fuerza un cambio con la barra de tabla.
    fireEvent.click(screen.getByRole("button", { name: "Insertar tabla" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Sin permiso para editar.");
    expect(screen.getByRole("toolbar")).toBeInTheDocument();
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
  });

  it("solo lectura no ofrece edición", async () => {
    render(<TextoEnriquecidoEnLinea etiqueta="Descripción" valor={DOC} soloLectura alGuardar={vi.fn()} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(await screen.findByText("Revisar con el COPASST")).toBeInTheDocument();
  });
});
