import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "@/features/gestion/api";
import { CompartirProyectoDialog } from "./CompartirProyectoDialog";

vi.mock("@/features/gestion/api");

const duena = { usuario_id: 1, rol: "ADMIN_PROYECTO" as const, nombre: "Dueña", creado_en: "2026-12-24" };
const ana = { usuario_id: 2, rol: "MIEMBRO" as const, nombre: "Ana", creado_en: "2026-12-24" };

describe("CompartirProyectoDialog", () => {
  const alActualizar = vi.fn();
  const montar = () => render(<CompartirProyectoDialog abierto alCambiar={() => undefined} espacioId="e" proyectoId="p" alActualizar={alActualizar} />);

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.listarMiembrosGestion).mockResolvedValue({ items: [duena], siguiente: null });
  });

  it("comparte por correo y avisa del nuevo equipo", async () => {
    vi.mocked(api.compartirProyectoGestion).mockResolvedValue(ana);
    montar();
    await screen.findByText("Propietario");
    fireEvent.change(screen.getByLabelText("Correo de la persona"), { target: { value: "ana@otra.co" } });
    fireEvent.click(screen.getByRole("button", { name: "Compartir" }));
    await screen.findByText("Ana");
    expect(api.compartirProyectoGestion).toHaveBeenCalledWith("e", "p", "ana@otra.co", "MIEMBRO");
    expect(alActualizar).toHaveBeenCalledWith([duena, ana]);
  });

  it("no ofrece cambiar ni quitar a la persona dueña", async () => {
    montar();
    await screen.findByText("Propietario");
    expect(screen.queryByRole("button", { name: /Quitar el acceso/ })).toBeNull();
  });

  it("quita el acceso solo tras confirmar", async () => {
    vi.mocked(api.listarMiembrosGestion).mockResolvedValue({ items: [duena, ana], siguiente: null });
    vi.mocked(api.retirarInvitadoGestion).mockResolvedValue(undefined);
    montar();
    fireEvent.click(await screen.findByRole("button", { name: "Quitar el acceso a Ana" }));
    expect(api.retirarInvitadoGestion).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Quitar acceso" }));
    await waitFor(() => expect(alActualizar).toHaveBeenCalledWith([duena]));
  });
});
