import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { IndicadorKpi } from "./IndicadorKpi";
import { TablaDatos } from "./TablaDatos";

describe("IndicadorKpi", () => {
  it("dice la variación con texto y deja ir al detalle", () => {
    const alActivar = vi.fn();
    render(
      <IndicadorKpi
        etiqueta="NPS"
        valor="+22,86"
        variacion={{ texto: "+8,00 puntos frente al periodo anterior", sentido: "sube", favorable: true }}
        accion={{ etiqueta: "Ver detalle", alActivar }}
      />,
    );
    expect(screen.getByText("+8,00 puntos frente al periodo anterior")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver detalle" }));
    expect(alActivar).toHaveBeenCalled();
  });

  it("sin variación ni acción no añade controles", () => {
    render(<IndicadorKpi etiqueta="Respuestas" valor={70} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("TablaDatos · pie condicional", () => {
  const columnas = [{ clave: "n", titulo: "Nombre", celda: (f: { n: string }) => f.n }];
  const filas = (total: number) => Array.from({ length: total }, (_, i) => ({ n: `fila ${i}` }));

  it("por omisión conserva el pie aunque haya una sola fila", () => {
    render(<TablaDatos filas={filas(1)} columnas={columnas} claveFila={(f) => f.n} etiquetaElemento="sedes" />);
    expect(screen.getByText(/sedes/)).toBeInTheDocument();
  });

  it("con pieSoloSiExcede lo quita cuando todo cabe y lo deja cuando no", () => {
    const { rerender } = render(
      <TablaDatos filas={filas(3)} columnas={columnas} claveFila={(f) => f.n} etiquetaElemento="sedes" pieSoloSiExcede />,
    );
    expect(screen.queryByText(/sedes/)).not.toBeInTheDocument();
    rerender(
      <TablaDatos filas={filas(30)} columnas={columnas} claveFila={(f) => f.n} etiquetaElemento="sedes" pieSoloSiExcede />,
    );
    expect(screen.getByText(/sedes/)).toBeInTheDocument();
  });
});
