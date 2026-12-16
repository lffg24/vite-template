import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { issueDePrueba } from "../pruebas";
import { TablaSubtareas } from "./TablaSubtareas";

const HIJA = issueDePrueba({
  id: "i-2", clave: "RELC-2", titulo: "Visitar planta", padre_issue_id: "i-1", tipo_codigo: "SUBTAREA",
  tipo_nombre: "Subtarea", estado_nombre: "En curso", estado_categoria: "EN_CURSO",
  fecha_inicio: "2026-12-03", fecha_vencimiento: "2026-12-10", asignado_a: 9,
});

describe("TablaSubtareas", () => {
  it("muestra resumen, inicio, vencimiento, estado y persona asignada", () => {
    render(<TablaSubtareas subtareas={[HIJA]} nombres={new Map([[9, "Ana Pérez"]])} alAbrir={vi.fn()} />);
    for (const encabezado of ["Resumen", "Inicio", "Vencimiento", "Estado", "Asignado a"]) {
      expect(screen.getAllByText(encabezado).length).toBeGreaterThan(0);
    }
    expect(screen.getAllByText("Visitar planta").length).toBeGreaterThan(0);
    expect(screen.getAllByText("3 dic 2026").length).toBeGreaterThan(0);
    expect(screen.getAllByText("10 dic 2026").length).toBeGreaterThan(0);
    expect(screen.getAllByText("En curso").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Ana Pérez").length).toBeGreaterThan(0);
  });

  it("sin fechas ni persona dice «Sin asignar» y no inventa datos", () => {
    render(<TablaSubtareas subtareas={[{ ...HIJA, fecha_inicio: null, fecha_vencimiento: null, asignado_a: null }]} nombres={new Map()} alAbrir={vi.fn()} />);
    expect(screen.getAllByText("Sin asignar").length).toBeGreaterThan(0);
  });

  it("abrir una fila avisa cuál subtarea se eligió", () => {
    const abrir = vi.fn();
    render(<TablaSubtareas subtareas={[HIJA]} nombres={new Map()} alAbrir={abrir} />);
    fireEvent.click(screen.getAllByText("Visitar planta")[0]);
    expect(abrir).toHaveBeenCalledWith(HIJA);
  });

  it("sin subtareas lo dice y ofrece crear la primera", () => {
    const crear = vi.fn();
    render(<TablaSubtareas subtareas={[]} nombres={new Map()} alAbrir={vi.fn()} alCrear={crear} />);
    expect(screen.getByText(/todavía no tiene subtareas/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /nueva subtarea/i }));
    expect(crear).toHaveBeenCalled();
  });

  it("si el tipo no admite subtareas no ofrece crear", () => {
    render(<TablaSubtareas subtareas={[]} nombres={new Map()} alAbrir={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /nueva subtarea/i })).toBeNull();
  });
});
