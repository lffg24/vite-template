import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";
import LicitacionesLayout from "./LicitacionesLayout";
import { listarContextos } from "@/features/contexto/contextoService";

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ userId: "prueba", user: { nombre: "Consulta" }, permissions: [], roles: [] }) }));
vi.mock("@/features/contexto/contextoService", () => ({ listarContextos: vi.fn(), cambiarContexto: vi.fn() }));
vi.mock("@/features/navigation/useEffectiveNavigation", () => ({ useEffectiveNavigation: () => ({
  items: [], destinations: ["/licitaciones"], loading: false, error: null, retry: vi.fn(),
}) }));
vi.mock("@/features/contexto/SelectorContexto", () => ({ SelectorContexto: () => null }));
vi.mock("@/features/navigation/components/RoleSidebar", () => ({ default: () => null }));

it("proveedor real: fallo inicial y reintento exitoso abren el contenido sin recargar la sesión", async () => {
  vi.mocked(listarContextos).mockRejectedValueOnce(new Error("Transitorio"));
  vi.mocked(listarContextos).mockResolvedValueOnce({
    activo: { empresa_id: "empresa-prueba", nombre: "Empresa" },
    items: [], puede_cambiar: false, contexto_revocado: false,
  } as Awaited<ReturnType<typeof listarContextos>>);
  render(<MemoryRouter initialEntries={["/licitaciones"]}><Routes>
    <Route element={<LicitacionesLayout />}><Route path="/licitaciones" element={<div>Listado autorizado</div>} /></Route>
  </Routes></MemoryRouter>);
  expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos comprobar la empresa activa");
  expect(screen.queryByText("Listado autorizado")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  expect(await screen.findByText("Listado autorizado")).toBeInTheDocument();
  expect(listarContextos).toHaveBeenCalledTimes(2);
});
