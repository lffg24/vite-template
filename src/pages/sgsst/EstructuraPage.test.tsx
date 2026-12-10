import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as servicio from "@/services/estructuraService";

import EstructuraPage from "./EstructuraPage";

vi.mock("@/services/estructuraService", () => ({
  listarValores: vi.fn(),
  listarCentros: vi.fn(),
  listarProcesos: vi.fn(),
  listarAreas: vi.fn(),
  guardarCentro: vi.fn(),
  guardarProceso: vi.fn(),
  cambiarEstado: vi.fn(),
  ubicarArea: vi.fn(),
  crearValor: vi.fn(),
  editarValor: vi.fn(),
  listarMaestra: vi.fn(),
  guardarMaestra: vi.fn(),
  cambiarEstadoMaestra: vi.fn(),
  obtenerPermisosEstructura: vi.fn(),
}));

const mock = vi.mocked(servicio);
const valor = (id: string, etiqueta: string, extra = {}) => ({
  id, codigo: id.toUpperCase(), etiqueta, orden: 1, vigente_desde: "2026-01-01",
  vigente_hasta: null, propio: false, vigente: true, ...extra,
});
const abrir = (ruta = "/sgsst/configuracion/estructura") =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <EstructuraPage />
    </MemoryRouter>,
  );

describe("EstructuraPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mock.listarValores.mockImplementation(async (catalogo) =>
      catalogo === "clase_riesgo" ? [valor("r1", "Clase I")] : [valor("t1", "Planta"), valor("t2", "Vieja", { vigente: false })],
    );
    mock.listarCentros.mockResolvedValue({ items: [], siguiente_cursor: null });
    mock.listarAreas.mockResolvedValue({ items: [], siguiente_cursor: null });
    mock.listarMaestra.mockResolvedValue({ items: [], siguiente_cursor: null });
    mock.obtenerPermisosEstructura.mockResolvedValue({ gestionar: true });
  });

  it("los cargos son una pestaña de la estructura y se crean desde ahí", async () => {
    mock.guardarMaestra.mockResolvedValue({} as never);
    abrir("/sgsst/configuracion/estructura?vista=cargos");
    fireEvent.click(await screen.findByRole("button", { name: /Nuevo cargo/ }));
    const panel = await screen.findByRole("dialog");
    fireEvent.change(within(panel).getByRole("textbox", { name: /Nombre/ }), { target: { value: "Operario" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(mock.guardarMaestra).toHaveBeenCalledWith("cargos", null, { nombre: "Operario", detalle: null, area_id: null }));
    expect(mock.listarMaestra).toHaveBeenCalledWith("cargos", expect.anything());
  });

  it("una área nueva se crea desde la pestaña de áreas", async () => {
    mock.guardarMaestra.mockResolvedValue({} as never);
    abrir("/sgsst/configuracion/estructura?vista=areas");
    fireEvent.click(await screen.findByRole("button", { name: /Nueva área/ }));
    const panel = await screen.findByRole("dialog");
    fireEvent.change(within(panel).getByRole("textbox", { name: /Nombre/ }), { target: { value: "Mantenimiento" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(mock.guardarMaestra).toHaveBeenCalledWith("areas", null, { nombre: "Mantenimiento", detalle: null }));
  });

  it("crea un centro con los datos elegidos y no ofrece valores retirados", async () => {
    mock.guardarCentro.mockResolvedValue({} as never);
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: /Nuevo centro/ }));
    const panel = await screen.findByRole("dialog");
    expect(within(panel).getByRole("button", { name: "Guardar" })).toBeDisabled();
    fireEvent.change(within(panel).getByRole("textbox", { name: /Código/ }), { target: { value: "pl01" } });
    fireEvent.change(within(panel).getByRole("textbox", { name: /Nombre/ }), { target: { value: "Planta norte" } });
    await within(panel).findByRole("option", { name: "Planta" });
    expect(within(panel).queryByRole("option", { name: "Vieja" })).not.toBeInTheDocument();
    fireEvent.change(within(panel).getByRole("combobox", { name: /Tipo/ }), { target: { value: "t1" } });
    fireEvent.change(within(panel).getByRole("combobox", { name: /Clase de riesgo/ }), { target: { value: "r1" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Guardar" }));
    await waitFor(() =>
      expect(mock.guardarCentro).toHaveBeenCalledWith(null, {
        codigo: "PL01", nombre: "Planta norte", tipo_valor_id: "t1",
        clase_riesgo_valor_id: "r1", municipio_id: null, direccion: null,
      }),
    );
  });

  it("muestra el motivo del servidor y deja reintentar", async () => {
    mock.listarCentros.mockRejectedValueOnce(new Error("No tienes permiso."));
    abrir();
    expect(await screen.findByText("No tienes permiso.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(mock.listarCentros).toHaveBeenCalledTimes(2));
  });

  it("no deja modificar los valores base ni agregar a las listas de ley", async () => {
    abrir("/sgsst/configuracion/estructura?vista=listas");
    expect((await screen.findAllByText("No se modifica")).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /Agregar valor/ })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Lista" }), { target: { value: "clase_riesgo" } });
    expect(screen.queryByRole("button", { name: /Agregar valor/ })).not.toBeInTheDocument();
  });

  it("al retirar un valor recién creado no pide una fecha anterior a su inicio", async () => {
    mock.listarValores.mockResolvedValue([valor("p1", "Propio", { propio: true, vigente_desde: "2999-01-01" })]);
    mock.editarValor.mockResolvedValue({} as never);
    abrir("/sgsst/configuracion/estructura?vista=listas");
    fireEvent.click(await screen.findByRole("button", { name: "Retirar" }));
    await waitFor(() => expect(mock.editarValor).toHaveBeenCalledWith("p1", { vigente_hasta: "2999-01-01" }));
  });

  it("a quien solo consulta no se le ofrecen los botones de crear", async () => {
    mock.obtenerPermisosEstructura.mockResolvedValue({ gestionar: false });
    abrir("/sgsst/configuracion/estructura?vista=cargos");
    await screen.findByRole("tab", { name: "Cargos" });
    await waitFor(() => expect(mock.obtenerPermisosEstructura).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole("button", { name: "Nuevo cargo" })).not.toBeInTheDocument());
  });
});
