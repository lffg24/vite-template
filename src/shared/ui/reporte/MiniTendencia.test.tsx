import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MiniTendencia } from "./MiniTendencia";

describe("MiniTendencia", () => {
  it("dice en texto los valores, el periodo sin dato y la meta", () => {
    render(<MiniTendencia etiqueta="Frecuencia" valores={[1, null, 2]} meta={0.5} />);
    expect(screen.getByRole("img", { name: "Frecuencia: 1, sin dato, 2. Meta 0.5" })).toBeInTheDocument();
  });

  it("un periodo sin dato corta la línea en vez de bajar a cero", () => {
    const { container } = render(<MiniTendencia etiqueta="x" valores={[1, 2, null, 3]} />);
    expect(container.querySelectorAll("polyline")).toHaveLength(2);
    expect(container.querySelector("line")).toBeNull();
  });

  it("sin ningún dato no dibuja nada", () => {
    const { container } = render(<MiniTendencia etiqueta="x" valores={[null, null]} />);
    expect(container.querySelectorAll("polyline")).toHaveLength(0);
  });
});
