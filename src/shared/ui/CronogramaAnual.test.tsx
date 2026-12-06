import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CronogramaAnual } from "./CronogramaAnual";

const filas = [{ id: "a", titulo: "Simulacro", meses: { 0: "hecha" as const, 5: "atrasada" as const } }];

describe("CronogramaAnual", () => {
  it("dice el estado de cada mes en texto y nombra el mes actual", () => {
    render(<CronogramaAnual etiqueta="Plan 2027" filas={filas} mesActual={5} alAbrir={() => {}} />);
    const tabla = screen.getAllByRole("table")[0];
    expect(within(tabla).getByText("Hecha")).toBeInTheDocument();
    expect(within(tabla).getByText("Atrasada")).toBeInTheDocument();
    expect(screen.getByText("Mes en curso resaltado: Jun")).toBeInTheDocument();
  });

  it("abre la actividad desde su nombre", () => {
    const alAbrir = vi.fn();
    render(<CronogramaAnual etiqueta="Plan" filas={filas} alAbrir={alAbrir} />);
    fireEvent.click(within(screen.getAllByRole("table")[0]).getByRole("button", { name: /Simulacro/ }));
    expect(alAbrir).toHaveBeenCalledWith("a");
  });
});
