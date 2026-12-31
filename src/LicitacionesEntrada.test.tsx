import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

vi.hoisted(() => window.history.replaceState({}, "", "/licitaciones"));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({
  initialized: true, isAuthenticated: true, passwordChangeRequired: false,
  roles: ["PSICOLOGO_EVALUADOR"], permissions: [], userId: "consulta",
  user: { nombre: "Consulta" },
}) }));
vi.mock("@/features/contexto/contextoService", () => ({
  listarContextos: vi.fn(async () => ({ activo: { empresa_id: "prueba", nombre: "Empresa" }, items: [], puede_cambiar: false, contexto_revocado: false })),
  cambiarContexto: vi.fn(),
}));
vi.mock("@/features/navigation/useEffectiveNavigation", () => ({ useEffectiveNavigation: () => ({
  items: [], destinations: ["/licitaciones"], loading: false, error: null, retry: vi.fn(),
}) }));
vi.mock("@/features/contexto/SelectorContexto", () => ({ SelectorContexto: () => null }));
vi.mock("@/features/navigation/components/RoleSidebar", () => ({ default: () => null }));
vi.mock("@/pages/licitaciones/LicitacionesPage", () => ({ default: () => <div>Oportunidades de la empresa activa</div> }));
import App from "./App";

it("ruta real: lector empresarial sin permiso global abre Licitaciones sin rebote al inicio", async () => {
  render(<App />);
  expect(await screen.findByText("Oportunidades de la empresa activa")).toBeInTheDocument();
  expect(window.location.pathname).toBe("/licitaciones");
});
