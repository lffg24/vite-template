import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ScoreRail } from "./ScoreRail";
import { FocusProgress } from "./FocusExperience";

const props = { nombre: "nps", labelledBy: "pregunta", valores: Array.from({ length: 11 }, (_, i) => i), minimo: "Nada probable", maximo: "Muy probable" };

describe("escala Focus neutral", () => {
  it("no preselecciona; cero es una respuesta válida y el renderer es controlado", () => {
    const cambiar = vi.fn();
    const { rerender } = render(<ScoreRail {...props} valor={null} alCambiar={cambiar} />);
    expect(screen.getAllByRole("radio")).toHaveLength(11);
    expect(screen.getAllByRole("radio").every(radio => !(radio as HTMLInputElement).checked)).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: "0 de 10" }));
    expect(cambiar).toHaveBeenCalledWith(0);
    rerender(<ScoreRail {...props} valor={0} alCambiar={cambiar} />);
    expect(screen.getByRole("radio", { name: "0 de 10" })).toBeChecked();
    expect(screen.getByText(/Tu puntuación: 0 de 10/)).toBeVisible();
  });

  it("conserva los extremos y rechaza interacción mientras está deshabilitada", () => {
    const cambiar = vi.fn();
    render(<ScoreRail {...props} valor={10} alCambiar={cambiar} deshabilitado invalido describedBy="error" />);
    expect(screen.getByRole("radio", { name: "10 de 10" })).toBeChecked();
    expect(screen.getAllByRole("radio").every(radio => (radio as HTMLInputElement).disabled)).toBe(true);
    expect(screen.getByRole("radiogroup")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("radiogroup")).toHaveAttribute("aria-describedby", "nps-extremos error");
    expect(cambiar).not.toHaveBeenCalled();
  });

  it("distingue posición de respuestas: visitar la primera no implica completar 25%", () => {
    render(<FocusProgress actual={0} total={4} respondidas={0} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
    expect(screen.getByText("Pregunta 1 de 4")).toBeVisible();
  });
});
