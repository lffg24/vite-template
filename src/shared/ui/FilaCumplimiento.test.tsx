import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FilaCumplimiento, FilaRequisitoGestionado } from "./FilaCumplimiento";

describe("FilaCumplimiento", () => {
  const base = { codigo: "2.1.1", titulo: "Política de SST", seDemuestraCon: "Política firmada" };

  it("distingue lo declarado de lo soportado y avisa de ambas acciones", () => {
    const marcar = vi.fn();
    const soporte = vi.fn();
    render(<FilaCumplimiento {...base} estado="listo_sin_soporte" alMarcar={marcar} alGestionarSoporte={soporte} />);
    expect(screen.getByText("Listo, sin soporte")).toBeInTheDocument();
    const casilla = screen.getByRole("checkbox", { name: /Política de SST/ });
    expect(casilla).toBeChecked();
    fireEvent.click(casilla);
    expect(marcar).toHaveBeenCalledWith(false);
    fireEvent.click(screen.getByRole("button", { name: "Agregar soporte: 2.1.1 Política de SST" }));
    expect(soporte).toHaveBeenCalledOnce();
  });

  it("lo que se gestiona en pantalla no ofrece check", () => {
    render(<FilaRequisitoGestionado codigo="4.2.4" titulo="Inspecciones" seDemuestraCon="Inspección firmada" comoSeGestiona="Inspección o verificación" />);
    expect(screen.getByText("Inspección o verificación")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("lo que no aplica no se puede marcar como listo", () => {
    render(<FilaCumplimiento {...base} estado="no_aplica" soporte="No aplica: sin esa actividad" alMarcar={vi.fn()} alGestionarSoporte={vi.fn()} />);
    expect(screen.getByRole("checkbox")).toBeDisabled();
    expect(screen.getByText("No aplica: sin esa actividad")).toBeInTheDocument();
  });
});
