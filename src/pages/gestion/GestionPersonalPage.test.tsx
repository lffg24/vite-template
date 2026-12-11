import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/gestion/api", () => ({
  listarEspaciosGestionPersonales: vi.fn().mockResolvedValue({
    items: [{ id: "espacio-1", nombre: "Mi espacio", estado: "ACTIVO" }], siguiente: null,
  }),
  listarProyectosGestionPersonales: vi.fn().mockResolvedValue({
    items: [{ id: "proyecto-1", espacio_id: "espacio-1", clave: "PER", nombre: "Proyecto propio", descripcion: null }],
    siguiente: null,
  }),
}));

import GestionPersonalPage from "./GestionPersonalPage";

describe("GestionPersonalPage", () => {
  it("expone cada proyecto personal como enlace a su contexto personal", async () => {
    render(<MemoryRouter><GestionPersonalPage /></MemoryRouter>);
    const enlace = await screen.findByRole("link", { name: "Abrir proyecto Proyecto propio" });
    expect(enlace).toHaveAttribute("href", "/gestion/personal/espacios/espacio-1/proyectos/proyecto-1");
  });
});
