import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/apiClient", () => ({
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import { api } from "@/lib/apiClient";
import { listarIssuesGestion, obtenerProyectoGestion } from "./api";

describe("rutas de Gestión por ámbito", () => {
  beforeEach(() => vi.clearAllMocks());

  it("abre un proyecto personal sin usar la ruta de empresa", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { id: "p-1" } });
    await obtenerProyectoGestion("e-1", "p-1", undefined, "personal");
    expect(api.get).toHaveBeenCalledWith("/gestion/personal/espacios/e-1/proyectos/p-1", {
      signal: undefined,
    });
  });

  it("mantiene la ruta empresarial existente como opción predeterminada", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { items: [], siguiente: null } });
    await listarIssuesGestion("e-1", "p-1");
    expect(api.get).toHaveBeenCalledWith("/gestion/espacios/e-1/proyectos/p-1/issues", {
      params: { limite: 50, sin_subtareas: true }, signal: undefined,
    });
  });
});
