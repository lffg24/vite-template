import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TarjetaTarea } from "./TarjetaTarea";

const BASE = { id: "1", titulo: "Visitar planta", columna: "c" };

describe("jerarquía en la tarjeta", () => {
  it("la principal muestra cuántas subtareas lleva hechas", () => {
    render(<TarjetaTarea tarea={{ ...BASE, nivel: "principal", avance: { hechas: 2, total: 5 } }} />);
    expect(screen.getByText("2 de 5 subtareas")).toBeInTheDocument();
  });

  it("la secundaria dice de quién es y se ve atenuada", () => {
    render(<TarjetaTarea tarea={{ ...BASE, nivel: "secundaria", pertenece: "REL-1" }} />);
    expect(screen.getByText("REL-1")).toBeInTheDocument();
    expect(screen.getByRole("article")).toHaveClass("border-dashed");
  });
});
