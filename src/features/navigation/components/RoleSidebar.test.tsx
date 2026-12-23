import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import RoleSidebar from "./RoleSidebar";
import { projectNavigation } from "../navigationTree";

function sidebar(destinos: string[]) {
  return render(<MemoryRouter initialEntries={["/superadmin/empresas"]}><RoleSidebar
    items={projectNavigation(destinos)} storageKey="sidebar-navigation-test"
    avatarText="SA" userTitle="Administrador" userSubtitle="Plataforma"
    navLabel="Navegación principal" footerLink=""
  /></MemoryRouter>);
}

describe("navegación compartida", () => {
  it("presenta el esqueleto del kit y anuncia la carga del menú", () => {
    const vista = (loading: boolean) => <MemoryRouter><RoleSidebar items={[]} storageKey="sidebar-loading-test"
      avatarText="SA" userTitle="Administradora" userSubtitle="Plataforma" navLabel="Navegación principal"
      loading={loading} /></MemoryRouter>;
    const view = render(vista(true));
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Cargando menú");
    expect(status.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(within(status).getByText("Cargando menú…")).toHaveClass("sr-only");
    view.rerender(vista(false));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
  it("se expande temporalmente al pasar el cursor y se pliega al navegar", () => {
    localStorage.setItem("sidebar-hover-test", "1");
    const view = render(<MemoryRouter initialEntries={["/superadmin/empresas"]}><RoleSidebar
      items={projectNavigation(["/superadmin/empresas"])} storageKey="sidebar-hover-test"
      avatarText="SA" userTitle="Administradora" userSubtitle="Plataforma"
      navLabel="Navegación principal" footerLink=""
    /></MemoryRouter>);
    const aside = view.container.querySelector("aside");
    expect(aside).not.toBeNull();
    expect(aside).toHaveStyle({ width: "84px" });

    fireEvent.pointerEnter(aside as HTMLElement, { pointerType: "mouse" });
    expect(aside).toHaveStyle({ width: "292px" });
    fireEvent.pointerLeave(aside as HTMLElement, { pointerType: "mouse" });
    expect(aside).toHaveStyle({ width: "84px" });

    fireEvent.pointerEnter(aside as HTMLElement, { pointerType: "mouse" });
    fireEvent.click(within(aside as HTMLElement).getByRole("link", { name: "Empresas" }));
    expect(aside).toHaveStyle({ width: "84px" });
  });

  it("muestra una sola opción como enlace directo con icono", () => {
    sidebar(["/superadmin/empresas"]);
    const enlaces = screen.getAllByRole("link", { name: "Empresas" });
    expect(enlaces.length).toBeGreaterThan(0);
    expect(enlaces[0].querySelector("svg")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Administración" })).toBeNull();
  });

  it("agrupa opciones autorizadas, conserva iconos y abre panel móvil", () => {
    sidebar(["/superadmin/empresas", "/superadmin/usuarios"]);
    const group = screen.getAllByRole("button", { name: "Administración" })[0];
    expect(group).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("link", { name: "Usuarios" })[0].querySelector("svg")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Abrir menú" }));
    expect(screen.getByRole("dialog", { name: "Menú de Abril360" })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Menú de Abril360" })).not.toBeInTheDocument();
  });

  it("no dibuja destinos ausentes y comunica el error con reintento", () => {
    const view = sidebar(["/superadmin/empresas"]);
    view.rerender(<MemoryRouter><RoleSidebar items={[]} storageKey="sidebar-navigation-test"
      avatarText="SA" userTitle="Administrador" userSubtitle="Plataforma"
      navLabel="Navegación principal" error="No pudimos cargar tu navegación."
      onRetry={() => undefined} /></MemoryRouter>);
    expect(screen.queryByRole("link", { name: "Empresas" })).toBeNull();
    expect(screen.getAllByRole("alert")[0]).toHaveTextContent("No pudimos cargar");
  });
});
