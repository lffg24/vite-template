import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { GrupoDeCampos } from "./GrupoDeCampos";

describe("GrupoDeCampos", () => {
  it("titula el bloque y muestra el apoyo solo si lo hay", () => {
    const { rerender } = render(<GrupoDeCampos titulo="Cuándo"><input aria-label="mes" /></GrupoDeCampos>);
    expect(screen.getByRole("heading", { name: "Cuándo" })).toBeInTheDocument();
    expect(screen.getByLabelText("mes")).toBeInTheDocument();
    expect(screen.queryByText("Ayuda")).toBeNull();
    rerender(<GrupoDeCampos titulo="Cuándo" apoyo="Ayuda"><input aria-label="mes" /></GrupoDeCampos>);
    expect(screen.getByText("Ayuda")).toBeInTheDocument();
  });
});
