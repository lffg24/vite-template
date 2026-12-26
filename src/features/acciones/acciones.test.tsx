import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Accion } from "@/services/accionesService";

import AccionesPage from "./AccionesPage";
import { DialogoDeAccion } from "./DialogoDeAccion";

const servicio = vi.hoisted(() => ({
  listarAcciones: vi.fn(),
  obtenerPermisosAcciones: vi.fn(),
  obtenerAccion: vi.fn(),
  obtenerOrigen: vi.fn(),
  crearAccion: vi.fn(),
  avanzarAccion: vi.fn(),
  verificarAccion: vi.fn(),
  reprogramarAccion: vi.fn(),
  anularAccion: vi.fn(),
}));
vi.mock("@/services/accionesService", () => servicio);

const accion = (extra: Partial<Accion> = {}): Accion => ({
  id: "a1", numero: 7, tipo: "correctiva", titulo: "Poner baranda", paso: "por_iniciar",
  origen: { tipo: "manual", id: null, rotulo: "Registrada directamente", ruta: null },
  responsable: "Bodega", vence_el: "2027-01-10", vence_original: "2027-01-10", vencida: false,
  causa: null, ejecucion: null, verificacion: null, version: 3, la_hizo_usted: false, ...extra,
});
const pintar = (ruta = "/sgsst/acciones") =>
  render(<MemoryRouter initialEntries={[ruta]}><AccionesPage /></MemoryRouter>);
const dialogo = (a: Accion, movimiento: "avanzar" | "verificar") =>
  render(<DialogoDeAccion accion={a} movimiento={movimiento} alCerrar={vi.fn()} alHecho={vi.fn()} />);
const nota = (nombre: RegExp) => screen.getByRole("textbox", { name: nombre });
const confirmar = () => screen.getByRole("button", { name: /Confirmar|Devolver a ejecución/ });

beforeEach(() => {
  vi.clearAllMocks();
  servicio.obtenerPermisosAcciones.mockResolvedValue({ gestionar: true, verificar: true });
  servicio.listarAcciones.mockResolvedValue([]);
});

describe("Acciones", () => {
  it("vacío: ofrece crear solo a quien puede gestionar", async () => {
    servicio.obtenerPermisosAcciones.mockResolvedValue({ gestionar: false, verificar: false });
    pintar();
    expect(await screen.findByText("Todavía no hay acciones")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nueva acción" })).not.toBeInTheDocument();
  });

  it("al llegar desde una inspección abre la acción con su origen y lo envía", async () => {
    servicio.obtenerOrigen.mockResolvedValue({ tipo: "inspeccion", id: "i9", rotulo: "Inspección · Locativa" });
    servicio.crearAccion.mockResolvedValue({ id: "n" });
    pintar("/sgsst/acciones?origen=inspeccion&id=i9");
    const panel = await screen.findByRole("dialog");
    expect(within(panel).getByText("Inspección · Locativa")).toBeInTheDocument();
    fireEvent.change(within(panel).getByRole("textbox", { name: /Qué hay que hacer/ }), { target: { value: "Baranda" } });
    fireEvent.change(within(panel).getByRole("textbox", { name: /A cargo/ }), { target: { value: "Bodega" } });
    fireEvent.change(panel.querySelector('input[type="date"]')!, { target: { value: "2027-02-01" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Crear" }));
    await waitFor(() => expect(servicio.crearAccion).toHaveBeenCalledWith(
      expect.objectContaining({ origen_tipo: "inspeccion", origen_id: "i9", titulo: "Baranda" })));
  });

  it("una correctiva no se inicia sin causa", async () => {
    servicio.avanzarAccion.mockResolvedValue(undefined);
    dialogo(accion(), "avanzar");
    expect(confirmar()).toBeDisabled();
    fireEvent.change(nota(/Qué causó el problema/), { target: { value: "Sin borde" } });
    fireEvent.click(confirmar());
    await waitFor(() => expect(servicio.avanzarAccion).toHaveBeenCalledWith("a1", 3, "Sin borde"));
  });

  it("verificar pide si funcionó, avisa cuando es el propio trabajo y devuelve si no", async () => {
    servicio.verificarAccion.mockResolvedValue(undefined);
    dialogo(accion({ paso: "por_verificar", la_hizo_usted: true }), "verificar");
    expect(screen.getByText("Vas a verificar tu propio trabajo")).toBeInTheDocument();
    fireEvent.change(nota(/Cómo se comprobó/), { target: { value: "Quedó floja" } });
    expect(confirmar()).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: "No" }));
    fireEvent.click(screen.getByRole("button", { name: "Devolver a ejecución" }));
    await waitFor(() => expect(servicio.verificarAccion).toHaveBeenCalledWith("a1", 3, false, "Quedó floja"));
  });

  it("si otra persona la movió, el diálogo lo dice y no pierde lo escrito", async () => {
    servicio.avanzarAccion.mockRejectedValue(new Error("Otra persona cambió esta acción. Vuelve a abrirla."));
    dialogo(accion(), "avanzar");
    fireEvent.change(nota(/Qué causó el problema/), { target: { value: "Sin borde" } });
    fireEvent.click(confirmar());
    expect(await screen.findByText(/Otra persona cambió esta acción/)).toBeInTheDocument();
    expect(nota(/Qué causó el problema/)).toHaveValue("Sin borde");
  });
});
