import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SeccionesDocumento, type SeccionDocumento } from "./SeccionesDocumento";

const vacio = { type: "doc", content: [{ type: "paragraph" }] };
const SECCIONES: SeccionDocumento[] = [
  { id: "s1", titulo: "Objetivo", obligatoria: true, contenido: vacio },
  { id: "s2", titulo: "Alcance", obligatoria: false, contenido: vacio },
];

// El editor mide el texto y jsdom no sabe medir.
const sinMedidas = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
Range.prototype.getClientRects = sinMedidas;
Range.prototype.getBoundingClientRect = () => new DOMRect();

describe("SeccionesDocumento", () => {
  it("no deja quitar una sección obligatoria y confirma antes de quitar otra", () => {
    const alCambiar = vi.fn();
    render(<SeccionesDocumento secciones={SECCIONES} alCambiar={alCambiar} />);
    expect(screen.getByText("Sección obligatoria")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Quitar sección" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Editar Alcance" }));
    fireEvent.click(screen.getByRole("button", { name: "Quitar sección" }));
    expect(alCambiar).not.toHaveBeenCalled();
    const dialogo = screen.getByRole("alertdialog");
    fireEvent.click(within(dialogo).getByRole("button", { name: "Quitar" }));
    expect(alCambiar).toHaveBeenCalledWith([SECCIONES[0]]);
  });

  it("agrega una sección vacía al final", () => {
    const alCambiar = vi.fn();
    render(<SeccionesDocumento secciones={SECCIONES} alCambiar={alCambiar} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Nombre de la sección nueva" }), { target: { value: " Registros " } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar sección" }));
    const [nuevas] = alCambiar.mock.calls[0];
    expect(nuevas).toHaveLength(3);
    expect(nuevas[2]).toMatchObject({ titulo: "Registros", obligatoria: false, contenido: vacio });
  });

  it("en solo lectura no ofrece índice ni edición y muestra la marca", () => {
    render(<SeccionesDocumento secciones={SECCIONES} soloLectura pie="Sin aprobar" />);
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Sin aprobar")).toBeInTheDocument();
  });
});
