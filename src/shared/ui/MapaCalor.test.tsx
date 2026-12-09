import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MapaCalor } from "./MapaCalor";

describe("MapaCalor", () => {
  it("dice nivel y cantidad en texto y solo deja elegir las celdas con registros", () => {
    const elegir = vi.fn();
    render(
      <MapaCalor
        ejeFilas="Probabilidad"
        ejeColumnas="Consecuencia"
        filas={["Alta"]}
        columnas={["Leve", "Grave"]}
        celda={(_, c) => (c ? { cuenta: 3, tono: "alto", nivel: "Alto" } : { cuenta: 0, tono: "bajo", nivel: "Bajo" })}
        alElegir={elegir}
        leyenda={[{ tono: "alto", nivel: "Alto" }]}
      />,
    );
    expect(screen.getAllByRole("button")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Probabilidad Alta, Consecuencia Grave: 3, nivel Alto" }));
    expect(elegir).toHaveBeenCalledWith("0-1");
    expect(screen.getByRole("img", { name: /Consecuencia Leve: 0, nivel Bajo/ })).toBeInTheDocument();
  });
});
