import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LicitacionesLayout from "./LicitacionesLayout";

const estado = vi.hoisted(() => ({
  menu: { items: [], destinations: ["/licitaciones"], loading: false, error: null as string | null, retry: vi.fn() },
  contexto: { fase: "listo", cambiando: false, aviso: null as string | null, epoch: 0, reparar: vi.fn(), lista: null },
}));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ user: { nombre: "Consulta" }, permissions: [], roles: [] }) }));
vi.mock("@/features/navigation/useEffectiveNavigation", () => ({ useEffectiveNavigation: () => estado.menu }));
vi.mock("@/features/contexto/ProveedorContexto", () => ({
  ProveedorContexto: ({ children }: { children: ReactNode }) => children,
  useContexto: () => estado.contexto,
}));
vi.mock("@/features/contexto/SelectorContexto", () => ({ SelectorContexto: () => <div>Selector empresarial</div> }));
vi.mock("@/features/navigation/components/RoleSidebar", () => ({ default: ({ renderContexto }: { renderContexto: (compacto: boolean) => ReactNode }) => renderContexto(false) }));

function escena() {
  return <MemoryRouter initialEntries={["/licitaciones"]}><Routes>
    <Route element={<LicitacionesLayout />}><Route path="/licitaciones" element={<div>Consulta autorizada</div>} /></Route>
  </Routes></MemoryRouter>;
}

describe("Licitaciones por empresa activa", () => {
  beforeEach(() => {
    estado.menu.destinations = ["/licitaciones"];
    estado.menu.loading = false; estado.menu.error = null;
    estado.contexto.fase = "listo"; estado.contexto.cambiando = false; estado.contexto.aviso = null;
    vi.clearAllMocks();
  });

  it("abre el destino efectivo sin exigir permisos globales", () => {
    render(escena());
    expect(screen.getByText("Consulta autorizada")).toBeInTheDocument();
    expect(screen.getByText("Selector empresarial")).toBeInTheDocument();
  });

  it("retira el contenido al cambiar a una empresa sin acceso, sin redirección circular", () => {
    const view = render(escena());
    estado.menu.destinations = [];
    view.rerender(escena());
    expect(screen.queryByText("Consulta autorizada")).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Licitaciones no está disponible");
  });

  it.each(["contexto", "menu", "cambio"])("espera mientras carga %s sin solicitar el listado", (fase) => {
    if (fase === "contexto") estado.contexto.fase = "cargando";
    if (fase === "menu") estado.menu.loading = true;
    if (fase === "cambio") estado.contexto.cambiando = true;
    render(escena());
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByText("Consulta autorizada")).not.toBeInTheDocument();
  });

  it("un fallo del menú permite reintentar y no muestra datos", () => {
    estado.menu.error = "Servidor no disponible";
    render(escena());
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(estado.menu.retry).toHaveBeenCalledOnce();
    expect(screen.queryByText("Consulta autorizada")).not.toBeInTheDocument();
  });

  it("un contexto fallido conserva el error y el reintento", () => {
    estado.contexto.fase = "error";
    render(escena());
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(screen.getByRole("alert")).toHaveTextContent("No pudimos comprobar la empresa activa");
    expect(screen.queryByText("Consulta autorizada")).not.toBeInTheDocument();
  });

  it.each(["revocado", "desfasado", "otra-pestana"])("no entrega datos con contexto %s", (aviso) => {
    estado.contexto.aviso = aviso;
    render(escena());
    expect(screen.queryByText("Consulta autorizada")).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
