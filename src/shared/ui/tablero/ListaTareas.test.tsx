import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ListaTareas } from "./ListaTareas";

const anchoOriginal = window.innerWidth;

describe("ListaTareas en móvil", () => {
  beforeEach(() => Object.defineProperty(window, "innerWidth", { value: 390, configurable: true }));
  afterEach(() => Object.defineProperty(window, "innerWidth", { value: anchoOriginal, configurable: true }));

  it("pone estado y fecha como pares con su rótulo, no en la columna de botones que no encoge", () => {
    render(
      <ListaTareas
        columnas={[{ id: "x", titulo: "Verificar eficacia" }]}
        tareas={[{ id: "1", clave: "AC-1", titulo: "Recargar extintores", columna: "x", vence: "2027-01-05" }]}
      />,
    );
    const tarjeta = screen.getByRole("article");
    const estado = screen.getByText("Verificar eficacia");
    expect(tarjeta).toContainElement(estado);
    expect(estado.closest("dd")).not.toBeNull();
    expect(screen.getByText("5 de ene").closest("dd")).not.toBeNull();
  });
});
