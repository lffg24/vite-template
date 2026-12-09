import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FlujoFirmas } from "./FlujoFirmas";

const PASOS = [
  { id: "a", rol: "Elaboró", persona: "Ana", cargo: "Profesional", estado: "firmado" as const, fecha: "1 dic" },
  { id: "b", rol: "Aprobó", persona: "Beto", cargo: "Gerente", estado: "turno" as const },
  { id: "c", rol: "Divulgó", persona: "Caro", cargo: "Talento humano", estado: "pendiente" as const },
];

describe("FlujoFirmas", () => {
  it("solo ofrece firmar a quien tiene el turno", () => {
    const alFirmar = vi.fn();
    render(<FlujoFirmas pasos={PASOS} alFirmar={alFirmar} />);
    expect(screen.getAllByRole("button", { name: /Firmar/ })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: /Firmar/ }));
    expect(alFirmar).toHaveBeenCalledWith("b");
    expect(screen.getByText("Firmado · 1 dic")).toBeInTheDocument();
  });
});
