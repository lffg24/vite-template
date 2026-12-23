import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "@/features/gestion/api";
import { DEFINICION, MIEMBROS, issueDePrueba } from "@/features/gestion/pruebas";
import GestionProyectoPage from "./GestionProyectoPage";

vi.mock("@/features/gestion/api");

const PADRE = issueDePrueba();
const HIJA = issueDePrueba({
  id: "i-2", clave: "RELC-2", titulo: "Visitar planta", padre_issue_id: "i-1",
  tipo_codigo: "SUBTAREA", tipo_nombre: "Subtarea",
});

function montar() {
  render(
    <MemoryRouter initialEntries={["/gestion/personal/espacios/e/proyectos/p"]}>
      <Routes>
        <Route path="/gestion/personal/espacios/:espacioId/proyectos/:proyectoId" element={<GestionProyectoPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("GestionProyectoPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.mocked(api.obtenerProyectoGestion).mockResolvedValue({ id: "p", clave: "RELC", nombre: "Operación" } as never);
    vi.mocked(api.obtenerConfiguracionGestion).mockResolvedValue({ definicion: DEFINICION } as never);
    vi.mocked(api.listarIssuesGestion).mockResolvedValue({ items: [PADRE], siguiente: null });
    vi.mocked(api.listarAsignablesGestion).mockResolvedValue(MIEMBROS);
    vi.mocked(api.listarServiciosGestion).mockResolvedValue([]);
    vi.mocked(api.buscarClientesGestion).mockResolvedValue([]);
    vi.mocked(api.listarComentariosGestion).mockResolvedValue({ items: [], siguiente: null });
    vi.mocked(api.listarSubtareasGestion).mockResolvedValue({ items: [HIJA], siguiente: null, total: 1, cerradas: 0 });
    vi.mocked(api.crearIssueGestion).mockResolvedValue(
      issueDePrueba({ ...HIJA, id: "i-3", clave: "RELC-3", titulo: "Llamar al cliente" }));
  });

  it("abre un issue, trae sus subtareas, crea otra con Enter y no pide el historial", async () => {
    montar();
    fireEvent.click((await screen.findAllByText(PADRE.titulo))[0]);
    const ventana = await screen.findByRole("dialog");
    expect((await within(ventana).findAllByText("Visitar planta")).length).toBeGreaterThan(0);
    expect(api.listarHistorialGestion).not.toHaveBeenCalled();

    fireEvent.click(within(ventana).getByRole("button", { name: /nueva subtarea/i }));
    const nombre = within(ventana).getByRole("textbox", { name: /nombre de la subtarea/i });
    fireEvent.change(nombre, { target: { value: "Llamar al cliente" } });
    fireEvent.keyDown(nombre, { key: "Enter" });

    await waitFor(() => expect(api.crearIssueGestion).toHaveBeenCalledWith("e", "p",
      { tipo_codigo: "SUBTAREA", titulo: "Llamar al cliente", prioridad: "MEDIA", padre_issue_id: "i-1" }, "personal"));
    expect((await within(ventana).findAllByText("Llamar al cliente")).length).toBeGreaterThan(0);
    expect(within(ventana).getByText("0 de 2 finalizadas (0 %)")).toBeInTheDocument();
    expect(api.listarSubtareasGestion).toHaveBeenCalledTimes(1);

    // La subtarea no está en el tablero y aun así se abre en el panel lateral.
    fireEvent.click(within(ventana).getAllByText("Visitar planta")[0]);
    expect(await screen.findByRole("button", { name: /subtarea de relc-1/i })).toBeInTheDocument();
  });
});
