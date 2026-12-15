import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DatePicker } from "./DatePicker";

describe("DatePicker compartido", () => {
  it("abre en 2000 sin asignar una fecha ni limitar nacimientos anteriores", () => {
    const onChange = vi.fn();
    render(<DatePicker label="Nacimiento" min="1900-01-01" initialMonth="2000-01-01" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: /nacimiento/i }));
    expect(screen.getByRole("grid", { name: "enero de 2000" })).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Mes anterior" }));
    expect(screen.getByRole("grid", { name: "diciembre de 1999" })).toBeInTheDocument();
  });

  it.each([
    { elegida: true, sugerida: true, mesVisible: "marzo" },
    { elegida: false, sugerida: true, mesVisible: "abril" },
    { elegida: false, sugerida: false, mesVisible: "mayo" },
  ])("conserva la precedencia de fechas y abre en $mesVisible", ({ elegida, sugerida, mesVisible }) => {
    const anio = new Date().getFullYear();
    render(<DatePicker
      label="Nacimiento"
      value={elegida ? `${anio}-03-15` : ""}
      initialMonth={sugerida ? `${anio}-04-01` : undefined}
      max={`${anio}-05-01`}
      min={`${anio}-01-01`}
      onChange={vi.fn()}
    />);
    fireEvent.click(screen.getByRole("button", { name: /nacimiento/i }));
    expect(screen.getByRole("grid", { name: `${mesVisible} de ${anio}` })).toBeInTheDocument();
  });

  it("ofrece cambio de mes y año y bloquea fechas anteriores al mínimo", () => {
    render(
      <DatePicker
        label="Fecha objetivo"
        value=""
        min="2026-09-16"
        onChange={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /fecha objetivo/i }));

    expect(screen.getByRole("combobox", { name: "Mes" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Año" })).toBeInTheDocument();
    expect(screen.getByRole("gridcell", { name: /15 de septiembre de 2026/i })).toBeDisabled();
    expect(screen.getByRole("gridcell", { name: /16 de septiembre de 2026/i })).toBeEnabled();
  });

  it("devuelve la fecha elegida en formato estable", () => {
    const onChange = vi.fn();
    render(
      <DatePicker
        label="Fecha objetivo"
        value=""
        min="2026-09-16"
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /fecha objetivo/i }));
    fireEvent.click(screen.getByRole("gridcell", { name: /20 de septiembre de 2026/i }));
    expect(onChange).toHaveBeenCalledWith("2026-09-20");
  });

  // Dentro de un panel lateral el calendario se abría detrás y no se podía usar.
  it("se abre por encima de los paneles y diálogos", () => {
    render(<DatePicker label="Fecha" value="" onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /fecha/i }));
    const calendario = screen.getByRole("dialog");
    expect(calendario.className).toContain("z-rel-flotante");
    expect(calendario.className).not.toContain("z-50");
  });
});
