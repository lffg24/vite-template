import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PaginaVencimientos, ResumenFuente } from "@/services/vencimientosService";

import VencimientosPage from "./VencimientosPage";

const servicio = vi.hoisted(() => ({
  listarVencimientos: vi.fn(),
  obtenerPermisosVencimientos: vi.fn(),
  listarParametros: vi.fn(),
  guardarParametro: vi.fn(),
}));
vi.mock("@/services/vencimientosService", () => servicio);

const fuente = (extra: Partial<ResumenFuente>): ResumenFuente => ({
  fuente: "casos", nombre: "Plazos de casos", ruta: "/sgsst/casos", situacion: "consultada",
  dias_anticipacion: 30, vencidos: 0, por_vencer: 0, ...extra,
});
const pagina = (fuentes: ResumenFuente[], elementos: PaginaVencimientos["elementos"] = []): PaginaVencimientos => ({
  total: elementos.length, elementos, fuentes,
});
const pintar = () => render(<MemoryRouter><VencimientosPage /></MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  servicio.obtenerPermisosVencimientos.mockResolvedValue({ configurar: true });
  servicio.listarVencimientos.mockResolvedValue(pagina([fuente({})]));
});

describe("Vencimientos", () => {
  it("con todo revisado y sin pendientes lo dice", async () => {
    pintar();
    expect(await screen.findByText("Nada vencido ni por vencer")).toBeInTheDocument();
  });

  it("si una fuente no respondió, no afirma que todo esté al día", async () => {
    servicio.listarVencimientos.mockResolvedValue(pagina([
      fuente({}),
      fuente({ fuente: "examenes", nombre: "Exámenes médicos", situacion: "sin_consultar", vencidos: null, por_vencer: null }),
    ]));
    pintar();
    expect(await screen.findByText("Hay información sin consultar")).toBeInTheDocument();
    expect(screen.queryByText("Nada vencido ni por vencer")).not.toBeInTheDocument();
    expect(screen.getByText("1 de 2")).toBeInTheDocument();
  });

  it("sin ninguna fuente revisada muestra «Sin dato», no cero", async () => {
    servicio.listarVencimientos.mockResolvedValue(pagina([fuente({ situacion: "sin_permiso", vencidos: null, por_vencer: null })]));
    pintar();
    expect((await screen.findAllByText("Sin dato")).length).toBe(2);
  });

  it("guarda los avisos de cada fuente", async () => {
    servicio.listarParametros.mockResolvedValue([{ fuente: "casos", nombre: "Plazos de casos", dias_anticipacion: 30, activo: true }]);
    servicio.guardarParametro.mockResolvedValue(undefined);
    pintar();
    fireEvent.click(await screen.findByRole("button", { name: "Avisos" }));
    const panel = await screen.findByRole("dialog");
    const dias = await within(panel).findByRole("spinbutton", { name: "Días de anticipación de Plazos de casos" });
    fireEvent.change(dias, { target: { value: "0" } });
    expect(within(panel).getByRole("button", { name: "Guardar" })).toBeDisabled();
    fireEvent.change(dias, { target: { value: "45" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(servicio.guardarParametro).toHaveBeenCalledWith(expect.objectContaining({ dias_anticipacion: 45 })));
  });
});
