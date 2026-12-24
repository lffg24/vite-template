import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ErrorDeRuta } from "./ErrorDeRuta";

const contexto = vi.hoisted(() => ({ error: undefined as unknown }));
vi.mock("react-router-dom", () => ({ useRouteError: () => contexto.error }));

describe("recuperación de pantallas", () => {
  it.each([
    "Failed to fetch dynamically imported module: https://privado.test/assets/pantalla.js",
    "Importing a module script failed.",
    "Loading chunk 12 failed.",
    "error loading dynamically imported module",
  ])("recupera un archivo no disponible sin recarga automática: %s", (mensaje) => {
    contexto.error = new TypeError(mensaje);
    const recargar = vi.fn();
    render(<ErrorDeRuta recargar={recargar} />);
    expect(screen.getByText(/aplicación se actualizó/)).toBeInTheDocument();
    expect(screen.queryByText(mensaje, { exact: false })).not.toBeInTheDocument();
    expect(recargar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(recargar).toHaveBeenCalledOnce();
  });

  it.each([new Error("detalle privado"), { status: 500 }, null])("no expone detalles de otros errores: %s", (error) => {
    contexto.error = error;
    render(<ErrorDeRuta recargar={vi.fn()} />);
    expect(screen.getByText(/Ocurrió un problema/)).toBeInTheDocument();
    expect(screen.queryByText(/detalle privado|Unexpected Application Error|Hey developer/)).not.toBeInTheDocument();
  });
});
