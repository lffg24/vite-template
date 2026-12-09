import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ErrorDeCarga } from "./ErrorDeCarga";

describe("ErrorDeCarga", () => {
  it("no pinta nada sin mensaje", () => {
    const { container } = render(<ErrorDeCarga mensaje="" reintentar={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("muestra el motivo y reintenta", () => {
    const reintentar = vi.fn();
    render(<ErrorDeCarga mensaje="Sin permiso." reintentar={reintentar} />);
    expect(screen.getByText("Sin permiso.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(reintentar).toHaveBeenCalledOnce();
  });
});
