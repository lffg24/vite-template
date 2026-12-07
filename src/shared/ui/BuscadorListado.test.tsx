import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BuscadorListado } from "./BuscadorListado";

describe("BuscadorListado", () => {
  it("busca al enviar, sin espacios sobrantes, y no en cada tecla", () => {
    const alBuscar = vi.fn();
    render(<BuscadorListado etiqueta="Buscar centro" alBuscar={alBuscar} />);
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar centro" }), { target: { value: "  norte " } });
    expect(alBuscar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
    expect(alBuscar).toHaveBeenCalledWith("norte");
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("ofrece el filtro de estado solo si se le pide", () => {
    const alCambiar = vi.fn();
    render(<BuscadorListado etiqueta="Buscar" alBuscar={vi.fn()} estado={{ soloActivos: true, alCambiar }} />);
    fireEvent.change(screen.getByRole("combobox", { name: "Estado" }), { target: { value: "todos" } });
    expect(alCambiar).toHaveBeenCalledWith(false);
  });
});
