import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DetalleIndicador, Indicador, PorCerrar } from "@/services/indicadoresService";

import { cifra, periodo } from "./formato";
import IndicadoresPage from "./IndicadoresPage";

const servicio = vi.hoisted(() => ({
  listarIndicadores: vi.fn(),
  obtenerPermisosIndicadores: vi.fn(),
  listarFichasBase: vi.fn(),
  obtenerIndicador: vi.fn(),
  guardarFicha: vi.fn(),
  cerrarPeriodo: vi.fn(),
}));
vi.mock("@/services/indicadoresService", () => servicio);
vi.mock("@/services/accionesService", () => ({
  obtenerPermisosAcciones: vi.fn().mockResolvedValue({ gestionar: true, verificar: false }),
}));

const indicador: Indicador = {
  id: "i1", nombre: "Frecuencia", grupo: "resultado", formula: "a ÷ b", fuente: "Casos", calculo: "frecuencia", requisito: "3.3.1",
  unidad: "", constante: 100, periodicidad: "mensual", meta: 1, sentido: "maximo", responde: "SST", recibe: "Gerencia",
  activo: true, estado: "sin_dato",
  serie: [{ periodo: "2026-10-01", valor: 0 }, { periodo: "2026-11-01", valor: null }],
};
const porCerrar: PorCerrar = {
  periodo: "2026-11-01", version: 0, numerador: 2, denominador: 40, numerador_calculado: true,
  denominador_calculado: false, nombre_denominador: "Trabajadores del mes", nombre_adicional: null,
};
const detalle = (extra: Partial<DetalleIndicador> = {}): DetalleIndicador => ({
  ...indicador, mediciones: [], por_cerrar: porCerrar, ...extra,
});
const pintar = () => render(<MemoryRouter><IndicadoresPage /></MemoryRouter>);
const abrir = async () => {
  fireEvent.click(await screen.findByRole("button", { name: /Frecuencia/ }));
  return screen.findByRole("dialog");
};

beforeEach(() => {
  vi.clearAllMocks();
  servicio.obtenerPermisosIndicadores.mockResolvedValue({ gestionar: true, cerrar: true });
  servicio.listarIndicadores.mockResolvedValue([indicador]);
  servicio.obtenerIndicador.mockResolvedValue(detalle());
});

describe("Indicadores", () => {
  it("escribe cifras y periodos sin inventar ceros", () => {
    expect(cifra(null, "%")).toBe("—");
    expect(cifra(2.5, "%")).toBe("2,5 %");
    expect(periodo("2026-11-01", "mensual")).toBe("nov 2026");
    expect(periodo("2025-01-01", "anual")).toBe("2025");
  });

  it("un periodo sin cerrar se muestra sin dato", async () => {
    pintar();
    const tarjeta = await screen.findByRole("button", { name: /Frecuencia/ });
    expect(within(tarjeta).getByText("—")).toBeInTheDocument();
    expect(within(tarjeta).getByText("Falta cerrar")).toBeInTheDocument();
  });

  it("cierra enviando solo lo declarado: lo calculado no viaja", async () => {
    servicio.cerrarPeriodo.mockResolvedValue({ version: 1 });
    pintar();
    const panel = await abrir();
    const boton = await within(panel).findByRole("button", { name: "Cerrar nov 2026" });
    expect(boton).toBeDisabled();
    expect(within(panel).getByDisplayValue("40")).toBeInTheDocument();
    fireEvent.change(within(panel).getByRole("textbox", { name: /Análisis/ }), { target: { value: "Dos caídas" } });
    fireEvent.click(boton);
    await waitFor(() => expect(servicio.cerrarPeriodo).toHaveBeenCalledWith("i1", {
      periodo: "2026-11-01", version_vista: 0, denominador: 40, analisis: "Dos caídas",
    }));
  });

  it("corregir un periodo cerrado exige motivo", async () => {
    servicio.obtenerIndicador.mockResolvedValue(detalle({ por_cerrar: { ...porCerrar, version: 1 } }));
    pintar();
    const panel = await abrir();
    fireEvent.click(await within(panel).findByRole("button", { name: "Corregir nov 2026" }));
    fireEvent.change(within(panel).getByRole("textbox", { name: /Análisis/ }), { target: { value: "x" } });
    const guardar = within(panel).getByRole("button", { name: "Guardar corrección" });
    expect(guardar).toBeDisabled();
    fireEvent.change(within(panel).getByRole("textbox", { name: /Por qué se corrige/ }), { target: { value: "Error" } });
    expect(guardar).toBeEnabled();
  });

  it("sin permiso de cerrar no hay formulario", async () => {
    servicio.obtenerPermisosIndicadores.mockResolvedValue({ gestionar: false, cerrar: false });
    pintar();
    const panel = await abrir();
    await within(panel).findByText("Cómo se calcula");
    expect(within(panel).queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("la ficha de un cálculo no deja reescribir lo que hace", async () => {
    servicio.listarFichasBase.mockResolvedValue([{
      clave: "f", estandar: "3.3.1", nombre: "Frecuencia de accidentalidad", grupo: "resultado", formula: "F",
      fuente: "Casos", calculo: "frecuencia", unidad: "", constante: 100, periodicidad: "mensual", sentido: "maximo",
    }]);
    pintar();
    fireEvent.click(await screen.findByRole("button", { name: "Nuevo indicador" }));
    const panel = await screen.findByRole("dialog");
    await within(panel).findByRole("option", { name: "3.3.1 · Frecuencia de accidentalidad" });
    fireEvent.change(within(panel).getByRole("combobox"), { target: { value: "f" } });
    expect(within(panel).getByRole("textbox", { name: /Cómo se calcula/ })).toHaveAttribute("readonly");
    expect(within(panel).getByRole("button", { name: "Guardar" })).toBeDisabled();
  });
});
