import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "@/features/gestion/api";
import { BuscarIssues } from "./BuscarIssues";

vi.mock("@/features/gestion/api");

const definicion = { profundidad_maxima: 2, tipos: [], jerarquia: [], campos: [], flujos: [] } as never;
const fila = {
  id: "i1", clave: "OBR-1", titulo: "Andamios", tipo_nombre: "SGSST", es_subtarea: false, estado_nombre: "Por hacer",
  estado_categoria: "POR_HACER" as const, prioridad: "ALTA", asignado_a: null, asignado_nombre: null, fecha_vencimiento: null,
};
const respuesta = {
  items: [fila], total: 1, siguiente: null,
  resumen: {
    vencidos: 0, sin_responsable: 1, terminados: 0, por_estado: [{ clave: "POR_HACER", cantidad: 1 }],
    por_prioridad: [{ clave: "ALTA", cantidad: 1 }], por_responsable: [{ clave: "0", nombre: null, cantidad: 1 }],
  },
};

function montar(soloLectura = false, alCambiar = vi.fn()) {
  render(<MemoryRouter><BuscarIssues espacioId="e" proyectoId="p" ambito="empresa" definicion={definicion}
    miembros={[]} soloLectura={soloLectura} alAbrir={vi.fn()} alCambiar={alCambiar} /></MemoryRouter>);
  return alCambiar;
}

describe("BuscarIssues", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.buscarIssuesGestion).mockResolvedValue(respuesta);
  });

  it("no ofrece elegir ni cambiar a quien solo observa", async () => {
    montar(true);
    await screen.findAllByText("Andamios");
    expect(screen.queryByText("Elegir esta página")).toBeNull();
    expect(screen.getByRole("button", { name: /Exportar CSV/ })).toBeTruthy();
  });

  it("revisa primero sin escribir y aplica solo al confirmar", async () => {
    const vistaPrevia = { simulado: true, cambian: 1, sin_cambios: 0, con_error: 0, resultados: [] };
    vi.mocked(api.cambiarIssuesEnLoteGestion)
      .mockResolvedValueOnce(vistaPrevia)
      .mockResolvedValueOnce({ ...vistaPrevia, simulado: false });
    const alCambiar = montar();
    await screen.findAllByText("Andamios");
    fireEvent.click(screen.getByLabelText("Elegir esta página"));
    fireEvent.click(screen.getByRole("button", { name: "Cambiar en lote" }));
    fireEvent.change(screen.getByLabelText("Prioridad", { selector: "#lote-prioridad" }), { target: { value: "BAJA" } });
    fireEvent.click(screen.getByRole("button", { name: "Revisar cambios" }));
    fireEvent.click(await screen.findByRole("button", { name: "Aplicar a 1" }));
    fireEvent.click(await screen.findByRole("button", { name: "Listo" }));
    expect(vi.mocked(api.cambiarIssuesEnLoteGestion).mock.calls.map((c) => c[2].simular)).toEqual([true, false]);
    expect(vi.mocked(api.cambiarIssuesEnLoteGestion).mock.calls[0][2]).toMatchObject({ ids: ["i1"], cambios: { prioridad: "BAJA" } });
    await waitFor(() => expect(alCambiar).toHaveBeenCalled());
  });
});
