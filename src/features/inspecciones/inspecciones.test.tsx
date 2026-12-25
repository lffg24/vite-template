import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DetalleInspeccion } from "@/services/inspeccionesService";

import { codigoDeLista } from "./PanelPlantilla";
import InspeccionesPage from "./InspeccionesPage";

const servicio = vi.hoisted(() => ({
  obtenerPermisosInspecciones: vi.fn(),
  resumenInspecciones: vi.fn(),
  listarInspecciones: vi.fn(),
  obtenerInspeccion: vi.fn(),
  listarPlantillas: vi.fn(),
  crearInspeccion: vi.fn(),
  guardarInspeccion: vi.fn(),
  enviarInspeccion: vi.fn(),
  validarInspeccion: vi.fn(),
  anularInspeccion: vi.fn(),
  abrirCasoDeHallazgo: vi.fn(),
  crearPlantilla: vi.fn(),
  editarPlantilla: vi.fn(),
  accionDePlantilla: vi.fn(),
}));
vi.mock("@/services/inspeccionesService", () => servicio);

const detalle: DetalleInspeccion = {
  id: "i1", plantilla: "Locativa", version: 1, lugar: "Bodega", fecha: "2026-12-20", estado: "BORRADOR",
  cumplimiento: null, hallazgos: 0, casos: 0, participantes: null, motivo_anulacion: null,
  respuestas: {}, observaciones: {}, hallazgos_en: [], casos_por_campo: {},
  esquema: {
    exige_observacion: true,
    campos: [{ codigo: "p01", tipo: "seleccion", etiqueta: "Salidas despejadas", requerido: true,
      opciones: ["Cumple", "No cumple"], hallazgo_en: ["No cumple"] }],
  },
};
const fila = { id: "i1", plantilla: "Locativa", version: 1, lugar: "Bodega", fecha: "2026-12-20", estado: "BORRADOR", cumplimiento: null, hallazgos: 0, casos: 0 };

beforeEach(() => {
  vi.clearAllMocks();
  servicio.obtenerPermisosInspecciones.mockResolvedValue({ diligenciar: true, enviar: true, validar: true, plantillas: true });
  servicio.resumenInspecciones.mockResolvedValue({ desde: "", hasta: "", enviadas: 0, borradores: 1, cumplimiento: null, respuestas_calificadas: 0, hallazgos: 0, hallazgos_sin_caso: 0 });
  servicio.listarInspecciones.mockResolvedValue({ total: 1, elementos: [fila] });
  servicio.listarPlantillas.mockResolvedValue([]);
  servicio.obtenerInspeccion.mockResolvedValue(detalle);
  servicio.guardarInspeccion.mockResolvedValue(undefined);
  servicio.enviarInspeccion.mockResolvedValue(undefined);
});

async function abrir() {
  render(<MemoryRouter><InspeccionesPage /></MemoryRouter>);
  fireEvent.click(await screen.findByRole("button", { name: "Locativa" }));
  return screen.findByRole("dialog");
}

describe("Inspecciones", () => {
  it("sin base dice «Sin dato», nunca 0 %", async () => {
    render(<MemoryRouter><InspeccionesPage /></MemoryRouter>);
    expect((await screen.findAllByText("Sin dato")).length).toBeGreaterThan(0);
    expect(screen.queryByText("0 %")).not.toBeInTheDocument();
  });

  it("no deja enviar un hallazgo sin observación y guarda antes de enviar", async () => {
    const panel = await abrir();
    const enviar = await within(panel).findByRole("button", { name: "Enviar" });
    expect(enviar).toBeDisabled();
    fireEvent.click(within(panel).getByRole("radio", { name: "No cumple" }));
    expect(enviar).toBeDisabled();
    fireEvent.change(within(panel).getByRole("textbox", { name: "Observación del hallazgo 1" }), { target: { value: "Caja en el paso" } });
    fireEvent.click(enviar);
    await waitFor(() => expect(servicio.enviarInspeccion).toHaveBeenCalledWith("i1"));
    expect(servicio.guardarInspeccion).toHaveBeenCalledWith("i1", expect.objectContaining({
      respuestas: { p01: "No cumple" }, observaciones: { p01: "Caja en el paso" },
    }));
  });

  it("lo enviado es de solo lectura y ofrece abrir el caso", async () => {
    servicio.obtenerInspeccion.mockResolvedValue({ ...detalle, estado: "ENVIADA", respuestas: { p01: "No cumple" }, observaciones: { p01: "Caja" }, hallazgos_en: ["p01"] });
    servicio.abrirCasoDeHallazgo.mockResolvedValue({ caso_id: "c1" });
    const panel = await abrir();
    expect(await within(panel).findByRole("radio", { name: "Cumple" })).toBeDisabled();
    expect(within(panel).queryByRole("button", { name: "Enviar" })).not.toBeInTheDocument();
    fireEvent.click(within(panel).getByRole("button", { name: "Abrir caso de seguimiento" }));
    await waitFor(() => expect(servicio.abrirCasoDeHallazgo).toHaveBeenCalledWith("i1", "p01"));
  });

  it("el código de una lista nueva sale del nombre", () => {
    expect(codigoDeLista("Vehículos — 2027 (patio)")).toBe("vehiculos_2027_patio");
    expect(codigoDeLista("123")).toBe("lista");
  });
});
