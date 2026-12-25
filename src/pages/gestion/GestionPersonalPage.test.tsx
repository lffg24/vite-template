import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/gestion/api", () => ({
  listarCompartidosGestion: vi.fn().mockResolvedValue([]),
  listarEspaciosGestionPersonales: vi.fn().mockResolvedValue({
    items: [{ id: "espacio-1", nombre: "Mi espacio", estado: "ACTIVO" }], siguiente: null,
  }),
  listarProyectosGestionPersonales: vi.fn().mockResolvedValue({
    items: [{ id: "proyecto-1", espacio_id: "espacio-1", clave: "PER", nombre: "Proyecto propio", descripcion: null }],
    siguiente: null,
  }),
}));

import * as api from "@/features/gestion/api";
import GestionPersonalPage from "./GestionPersonalPage";

describe("GestionPersonalPage", () => {
  it("expone cada proyecto personal como enlace a su contexto personal", async () => {
    render(<MemoryRouter><GestionPersonalPage /></MemoryRouter>);
    const enlace = await screen.findByRole("link", { name: "Abrir proyecto Proyecto propio" });
    expect(enlace).toHaveAttribute("href", "/gestion/personal/espacios/espacio-1/proyectos/proyecto-1");
  });

  it("muestra a quien solo está invitado sus proyectos, sin error de permisos", async () => {
    vi.mocked(api.listarEspaciosGestionPersonales).mockRejectedValueOnce(
      Object.assign(new Error("403"), { isAxiosError: true, response: { status: 403 } }),
    );
    vi.mocked(api.listarCompartidosGestion).mockResolvedValueOnce([{
      id: "p", espacio_id: "e", clave: "COM", nombre: "Compartido", descripcion: null, estado: "ACTIVO",
      creado_en: "2026-12-24", actualizado_en: "2026-12-24", mi_rol: "OBSERVADOR",
      espacio_nombre: "Obra", propietario_nombre: "Luis",
    }]);
    render(<MemoryRouter><GestionPersonalPage /></MemoryRouter>);
    const enlace = await screen.findByRole("link", { name: "Abrir proyecto Compartido" });
    expect(enlace).toHaveAttribute("href", "/gestion/personal/espacios/e/proyectos/p");
    expect(screen.getByText("Solo lectura")).toBeInTheDocument();
    expect(screen.queryByText("No pudimos completar la solicitud")).toBeNull();
    expect(screen.queryByRole("button", { name: "Nuevo espacio" })).toBeNull();
  });
});
