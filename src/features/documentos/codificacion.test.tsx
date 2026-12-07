import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as servicio from "@/services/documentosService";

import CodificacionPage from "./CodificacionPage";

vi.mock("@/services/documentosService", () => ({
  listarSiglas: vi.fn(),
  obtenerEsquema: vi.fn(),
  obtenerPlantilla: vi.fn(),
  guardarEsquema: vi.fn(),
  guardarSigla: vi.fn(),
  guardarPlantilla: vi.fn(),
}));

const mock = vi.mocked(servicio);
const sigla = (valor_id: string, etiqueta: string, s: string) => ({ valor_id, clase: "tipo" as const, codigo: s, etiqueta, sigla: s, personalizada: false });
const abrir = () => render(<MemoryRouter><CodificacionPage base="/docs" /></MemoryRouter>);

describe("codificación y plantillas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mock.obtenerEsquema.mockResolvedValue({ piezas: [{ pieza: "sistema" }, { pieza: "tipo" }], separador: "-", digitos: 3, propio: false });
    mock.listarSiglas.mockResolvedValue([sigla("pr", "Procedimiento", "PR"), sigla("fo", "Formato", "FO")]);
    mock.obtenerPlantilla.mockImplementation(async (tipo) => ({
      secciones: [{ id: "s1", titulo: tipo === "pr" ? "Objetivo" : "Campos", obligatoria: true }],
      propia: false,
    }));
    mock.guardarEsquema.mockResolvedValue({} as never);
    mock.guardarPlantilla.mockResolvedValue({} as never);
  });

  it("muestra cómo quedará el código y guarda solo las piezas marcadas", async () => {
    abrir();
    expect(await screen.findByText("SST-PR-001")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Guardar codificación" }));
    await waitFor(() => expect(mock.guardarEsquema).toHaveBeenCalledWith({
      piezas: [{ pieza: "sistema" }, { pieza: "tipo" }], separador: "-", digitos: 3,
    }));
  });

  it("al cambiar de tipo edita la plantilla de ese tipo, no la anterior", async () => {
    abrir();
    fireEvent.click(screen.getByRole("tab", { name: "Plantillas" }));
    expect(await screen.findByDisplayValue("Objetivo")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Tipo de documento" }), { target: { value: "fo" } });
    expect(await screen.findByDisplayValue("Campos")).toBeInTheDocument();
    expect(screen.queryByDisplayValue("Objetivo")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Guardar plantilla" }));
    await waitFor(() => expect(mock.guardarPlantilla).toHaveBeenCalledWith("fo", [{ id: "s1", titulo: "Campos", obligatoria: true }]));
  });
});
