import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { ListaEnlaces } from "./ListaEnlaces";

describe("ListaEnlaces", () => {
  const enlaces = [{ id: "1", titulo: "Carpeta de actas", url: "https://example.com/actas" }];

  it("abre en otra pestaña sin entregar la ventana y avisa al retirar", () => {
    const retirar = vi.fn();
    render(<ListaEnlaces enlaces={enlaces} alRetirar={retirar} />);
    const enlace = screen.getByRole("link", { name: "Abrir en otra pestaña: Carpeta de actas" });
    expect(enlace).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText("example.com")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retirar: Carpeta de actas" }));
    expect(retirar).toHaveBeenCalledWith("1");
  });

  it("sin permiso no ofrece retirar y no enlaza lo que no es https", () => {
    render(<ListaEnlaces enlaces={[{ id: "2", titulo: "Raro", url: "javascript:alert(1)" }]} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("un documento del sistema se abre dentro de la plataforma, sin salir", () => {
    render(
      <MemoryRouter>
        <ListaEnlaces enlaces={[{ id: "3", titulo: "SST-PR-001 · Inspecciones", interno: { ruta: "/sgsst/documentos/abc" }, detalle: "versión 2 vigente" }]} />
      </MemoryRouter>,
    );
    const abrir = screen.getByRole("link", { name: "Abrir documento: SST-PR-001 · Inspecciones" });
    expect(abrir).toHaveAttribute("href", "/sgsst/documentos/abc");
    expect(abrir).not.toHaveAttribute("target");
    expect(screen.getByText(/Documento del sistema/)).toBeInTheDocument();
  });
});
