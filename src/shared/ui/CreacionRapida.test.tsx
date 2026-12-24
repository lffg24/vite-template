import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CreacionRapida } from "./CreacionRapida";

const titulo = () => screen.getByRole("textbox", { name: /nombre de la subtarea/i });

describe("CreacionRapida", () => {
  it("Enter crea con título y descripción y deja el campo listo", async () => {
    const crear = vi.fn().mockResolvedValue(undefined);
    render(<CreacionRapida etiqueta="subtarea" alCrear={crear} alCerrar={vi.fn()} />);
    fireEvent.change(screen.getByRole("textbox", { name: /descripción/i }), { target: { value: " Llevar EPP " } });
    fireEvent.change(titulo(), { target: { value: " Visitar planta " } });
    fireEvent.keyDown(titulo(), { key: "Enter" });
    expect(crear).toHaveBeenCalledWith({ titulo: "Visitar planta", descripcion: "Llevar EPP", opcion: "" });
    await waitFor(() => expect(titulo()).toHaveValue(""));
    expect(titulo()).toHaveFocus();
  });

  it("Mayús+Enter no crea y sin título tampoco", () => {
    const crear = vi.fn();
    render(<CreacionRapida etiqueta="subtarea" alCrear={crear} alCerrar={vi.fn()} />);
    fireEvent.keyDown(titulo(), { key: "Enter" });
    fireEvent.change(titulo(), { target: { value: "Algo" } });
    fireEvent.keyDown(titulo(), { key: "Enter", shiftKey: true });
    expect(crear).not.toHaveBeenCalled();
  });

  it("si falla dice por qué y conserva lo escrito", async () => {
    const crear = vi.fn().mockRejectedValue(new Error("Reabre el issue padre."));
    render(<CreacionRapida etiqueta="subtarea" alCrear={crear} alCerrar={vi.fn()} />);
    fireEvent.change(titulo(), { target: { value: "Algo" } });
    fireEvent.keyDown(titulo(), { key: "Enter" });
    expect(await screen.findByRole("alert")).toHaveTextContent("Reabre el issue padre.");
    expect(titulo()).toHaveValue("Algo");
  });

  it("Escape cierra", () => {
    const cerrar = vi.fn();
    render(<CreacionRapida etiqueta="subtarea" alCrear={vi.fn()} alCerrar={cerrar} />);
    fireEvent.keyDown(titulo(), { key: "Escape" });
    expect(cerrar).toHaveBeenCalled();
  });
});
