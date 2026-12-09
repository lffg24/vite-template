import { fireEvent, render, screen } from "@testing-library/react";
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
});
