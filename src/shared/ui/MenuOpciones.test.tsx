import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MenuOpciones } from "./MenuOpciones";

describe("MenuOpciones", () => {
  it("abre y permite marcar un filtro o elegir una acción", () => {
    const cambiar = vi.fn();
    const elegir = vi.fn();
    render(<MenuOpciones etiqueta="Opciones de subtareas"
      filtros={[{ id: "f", texto: "Ocultar finalizadas", marcado: false, alCambiar: cambiar }]}
      acciones={[{ id: "a", texto: "Más campos", alElegir: elegir }]} />);
    fireEvent.click(screen.getByRole("button", { name: "Opciones de subtareas" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Ocultar finalizadas" }));
    expect(cambiar).toHaveBeenCalledWith(true);
    fireEvent.click(screen.getByRole("button", { name: "Más campos" }));
    expect(elegir).toHaveBeenCalled();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});
