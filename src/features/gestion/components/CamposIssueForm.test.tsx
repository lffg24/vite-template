import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CamposIssueForm, camposRequeridosCompletos } from "./CamposIssueForm";
import type { CampoConfiguradoGestion } from "../types";

const campos: CampoConfiguradoGestion[] = [
  { codigo: "impacto", tipo: "seleccion", etiqueta: "Impacto", opciones: ["Bajo", "Alto"], asignaciones: [{ tipo: "TAREA", requerido: true }] },
  { codigo: "activo", tipo: "booleano", etiqueta: "Activo", asignaciones: [{ tipo: "TAREA", requerido: true }] },
  { codigo: "interno", tipo: "texto", etiqueta: "Nota interna", asignaciones: [{ tipo: "OTRO", requerido: false }] },
  { codigo: "retirado", tipo: "texto", etiqueta: "Retirado", archivado: true, asignaciones: [{ tipo: "TAREA", requerido: false }] },
];

describe("CamposIssueForm", () => {
  it("muestra solo los campos activos asignados al tipo seleccionado", () => {
    render(<CamposIssueForm campos={campos} tipoCodigo="TAREA" valores={{}} alCambiar={vi.fn()} />);
    expect(screen.getByLabelText("Impacto *")).toBeInTheDocument();
    expect(screen.getByLabelText("Activo *")).toBeInTheDocument();
    expect(screen.queryByLabelText("Nota interna")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Retirado")).not.toBeInTheDocument();
  });

  it("conserva el valor booleano false como una respuesta completa", () => {
    expect(camposRequeridosCompletos(campos, "TAREA", { impacto: "Bajo", activo: false })).toBe(true);
    expect(camposRequeridosCompletos(campos, "TAREA", { impacto: "Bajo" })).toBe(false);
  });

  it("serializa la respuesta del selector sin cambiar el código del campo", () => {
    const alCambiar = vi.fn();
    render(<CamposIssueForm campos={campos} tipoCodigo="TAREA" valores={{}} alCambiar={alCambiar} />);
    fireEvent.change(screen.getByLabelText("Impacto *"), { target: { value: "Alto" } });
    expect(alCambiar).toHaveBeenCalledWith("impacto", "Alto");
  });
});
