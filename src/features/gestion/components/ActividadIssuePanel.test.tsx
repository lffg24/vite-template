import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ActividadIssuePanel } from "./ActividadIssuePanel";

const datos = (extra = {}) => ({
  vista: "comentarios" as const, cambiarVista: vi.fn(), actividad: [], cargando: false, error: null,
  hayMas: false, cargarMas: vi.fn(), recargar: vi.fn(), ...extra,
});
const campo = () => screen.getByRole("textbox", { name: "Agregar comentario" });

describe("ActividadIssuePanel", () => {
  it("comentar publica el texto y limpia el campo", async () => {
    const comentar = vi.fn().mockResolvedValue(undefined);
    render(<ActividadIssuePanel datos={datos()} alComentar={comentar} />);
    fireEvent.change(campo(), { target: { value: "Listo para revisión" } });
    fireEvent.click(screen.getByRole("button", { name: "Comentar" }));
    await waitFor(() => expect(comentar).toHaveBeenCalledWith("Listo para revisión"));
    await waitFor(() => expect(campo()).toHaveValue(""));
  });

  it("si comentar falla conserva el texto y explica por qué", async () => {
    render(<ActividadIssuePanel datos={datos()} alComentar={vi.fn().mockRejectedValue(new Error("No tienes permiso."))} />);
    fireEvent.change(campo(), { target: { value: "Hola" } });
    fireEvent.click(screen.getByRole("button", { name: "Comentar" }));
    expect(await screen.findByText("No tienes permiso.")).toBeInTheDocument();
    expect(campo()).toHaveValue("Hola");
  });

  it("el historial va en su pestaña y se puede pedir lo anterior", () => {
    const d = datos({ hayMas: true });
    render(<ActividadIssuePanel datos={d} alComentar={vi.fn()} />);
    fireEvent.click(screen.getByRole("tab", { name: /historial/i }));
    expect(d.cambiarVista).toHaveBeenCalledWith("historial");
    fireEvent.click(screen.getByRole("button", { name: "Ver anteriores" }));
    expect(d.cargarMas).toHaveBeenCalled();
  });
});
