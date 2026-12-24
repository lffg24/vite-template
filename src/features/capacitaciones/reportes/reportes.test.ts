import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/lib/apiClient";
import { descargarReporteExcel, obtenerReporte, obtenerResultados } from "@/services/capacitacionesReportesService";

import { filtrosDesdeUrl } from "./filtros";

vi.mock("@/lib/apiClient", () => ({ api: { get: vi.fn() } }));

describe("filtrosDesdeUrl", () => {
  const hoy = new Date(2026, 11, 23);
  it.each([30, 90, 365])("«últimos %i días» incluye hoy y suma esos días", (dias) => {
    const { desde, hasta } = filtrosDesdeUrl(new URLSearchParams({ periodo: String(dias) }), hoy);
    const entre = (Date.parse(`${hasta}T00:00Z`) - Date.parse(`${desde}T00:00Z`)) / 86_400_000;
    expect(hasta).toBe("2026-12-23");
    expect(entre + 1).toBe(dias);
  });
  it("ignora fechas sueltas y períodos inventados", () => {
    expect(filtrosDesdeUrl(new URLSearchParams("desde=2026-01-01"), hoy)).toEqual({});
    expect(filtrosDesdeUrl(new URLSearchParams("periodo=7&desde=2026-01-01"), hoy)).toEqual({});
  });
});

describe("descargarReporteExcel", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
  });
  it("lee el motivo aunque el error llegue como archivo", async () => {
    const data = new Blob([JSON.stringify({ detail: "Acota las fechas" })]);
    vi.mocked(api.get).mockRejectedValue({ response: { status: 422, data } });
    await expect(descargarReporteExcel({})).rejects.toMatchObject({ message: "Acota las fechas", status: 422 });
  });
  it("si no se puede leer, da un mensaje propio", async () => {
    vi.mocked(api.get).mockRejectedValue({ response: { status: 502, data: new Blob(["<html>"]) } });
    await expect(descargarReporteExcel({})).rejects.toMatchObject({ message: "No pudimos preparar el Excel." });
  });
  it("descarga con el filtro puesto y libera el archivo", async () => {
    const crear = vi.fn(() => "blob:x");
    const liberar = vi.fn();
    Object.assign(URL, { createObjectURL: crear, revokeObjectURL: liberar });
    const clic = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const data = new Blob(["x"]);
    vi.mocked(api.get).mockResolvedValue({ data });
    await descargarReporteExcel({ cargo: "jefe" });
    expect(api.get).toHaveBeenCalledWith("/capacitaciones/reportes/excel", { params: { cargo: "jefe" }, responseType: "blob" });
    expect(crear).toHaveBeenCalledWith(data);
    expect(clic).toHaveBeenCalledOnce();
    expect(liberar).toHaveBeenCalledWith("blob:x");
    clic.mockRestore();
  });
});

describe("consultas del reporte", () => {
  it("mandan el mismo filtro y traducen el error", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: "ok" });
    await expect(obtenerReporte({ curso_id: "c" })).resolves.toBe("ok");
    await obtenerResultados({ curso_id: "c" }, { pagina: 2 });
    expect(api.get).toHaveBeenLastCalledWith("/capacitaciones/reportes/resultados", { params: { curso_id: "c", pagina: 2 } });
    vi.mocked(api.get).mockRejectedValue({ response: { status: 403, data: { detail: "Sin permiso" } } });
    await expect(obtenerReporte({})).rejects.toMatchObject({ message: "Sin permiso", status: 403 });
    await expect(obtenerResultados({}, { pagina: 1 })).rejects.toMatchObject({ status: 403 });
  });
});
