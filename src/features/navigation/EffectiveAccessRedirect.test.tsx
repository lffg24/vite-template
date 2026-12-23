import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EffectiveAccessRedirect } from "./EffectiveAccessRedirect";

const estado = vi.hoisted(() => ({ loading: true, error: null as string | null, destinations: [] as string[], retry: vi.fn() }));
vi.mock("./useEffectiveNavigation", () => ({ useEffectiveNavigation: () => estado }));

function escena() {
  return <MemoryRouter initialEntries={["/"]}><Routes>
    <Route path="/" element={<EffectiveAccessRedirect />} />
    <Route path="/superadmin/empresas" element={<div>Destino autorizado</div>} />
  </Routes></MemoryRouter>;
}

describe("entrada con navegación efectiva", () => {
  beforeEach(() => { estado.loading = true; estado.error = null; estado.destinations = []; estado.retry.mockReset(); });

  it("espera con la pieza del kit y después abre el destino autorizado", () => {
    const view = render(escena());
    expect(screen.getByRole("status")).toHaveTextContent("Preparando tu espacio");
    expect(screen.queryByText("Destino autorizado")).not.toBeInTheDocument();
    estado.loading = false;
    estado.destinations = ["/superadmin/empresas"];
    view.rerender(escena());
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText("Destino autorizado")).toBeInTheDocument();
  });

  it("conserva el error y el reintento sin abrir contenido", () => {
    estado.loading = false;
    estado.error = "Error de navegación";
    render(escena());
    expect(screen.getByRole("alert")).toHaveTextContent("No pudimos abrir tu espacio");
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(estado.retry).toHaveBeenCalledOnce();
    expect(screen.queryByText("Destino autorizado")).not.toBeInTheDocument();
  });
});
