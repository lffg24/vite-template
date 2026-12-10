import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PanelEdicion } from "./PanelEdicion";

const montar = (props: Partial<Parameters<typeof PanelEdicion>[0]> = {}) => {
  const base = { abierto: true, alCerrar: vi.fn(), titulo: "Nuevo", alGuardar: vi.fn().mockResolvedValue(null), alGuardado: vi.fn(), completo: true };
  const finales = { ...base, ...props };
  render(<PanelEdicion {...finales}>campos</PanelEdicion>);
  return finales;
};

describe("PanelEdicion", () => {
  it("no deja guardar mientras falten datos", () => {
    montar({ completo: false });
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
  });

  it("con `faltan`, dice qué falta mientras el botón está deshabilitado y lo calla al completar", () => {
    const { rerender } = render(
      <PanelEdicion abierto alCerrar={() => {}} titulo="Nuevo" alGuardar={async () => {}} alGuardado={() => {}} completo={false} faltan={["Proceso", "Actividad"]}>campos</PanelEdicion>,
    );
    expect(screen.getByRole("status").textContent).toContain("Falta para guardar: Proceso, Actividad.");
    rerender(<PanelEdicion abierto alCerrar={() => {}} titulo="Nuevo" alGuardar={async () => {}} alGuardado={() => {}} completo faltan={[]}>campos</PanelEdicion>);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("guarda una sola vez aunque se insista y bloquea el cierre mientras tanto", async () => {
    let terminar: () => void = () => {};
    const alGuardar = vi.fn(() => new Promise<void>((listo) => (terminar = listo)));
    const { alGuardado } = montar({ alGuardar });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardando…" }));
    expect(alGuardar).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
    terminar();
    await waitFor(() => expect(alGuardado).toHaveBeenCalledOnce());
  });

  it("muestra el motivo del servidor y no da por guardado", async () => {
    const { alGuardado } = montar({ alGuardar: vi.fn().mockRejectedValue(new Error("Código repetido.")) });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText("Código repetido.")).toBeInTheDocument();
    expect(alGuardado).not.toHaveBeenCalled();
  });
});
