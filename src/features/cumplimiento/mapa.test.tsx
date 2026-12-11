import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as servicio from "@/services/cumplimientoService";

import MapaCumplimientoPage from "./MapaCumplimientoPage";

vi.mock("@/services/cumplimientoService", () => ({
  obtenerMapa: vi.fn(),
  obtenerHistorial: vi.fn(),
  guardarMarca: vi.fn(),
  agregarSoporte: vi.fn(),
  retirarSoporte: vi.fn(),
  listarDocumentosVigentes: vi.fn(),
  agregarSoporteDocumento: vi.fn(),
}));

const mock = vi.mocked(servicio);

const requisito = (codigo: string, extra: Partial<servicio.RequisitoMapa> = {}): servicio.RequisitoMapa => ({
  codigo,
  titulo: `Requisito ${codigo}`,
  se_demuestra_con: "Soporte",
  fase: "planear",
  componente: "Personas",
  gestion: null,
  perfiles: [],
  estado: "pendiente",
  justificacion: null,
  marcado_por: null,
  marcado_en: null,
  soportes: [],
  soportes_anteriores: [],
  ...extra,
});

const mapa = (extra: Partial<servicio.MapaCumplimiento> = {}): servicio.MapaCumplimiento => ({
  marco: "m",
  nombre: "Estándares de ejemplo",
  anio: 2026,
  anio_actual: 2026,
  puede_marcar: true,
  fases: [{ codigo: "planear", nombre: "Planear" }],
  componentes: ["Personas", "Documentos"],
  perfiles: [{ codigo: "7", nombre: "Aplican 7" }, { codigo: "60", nombre: "Aplican 60" }],
  requisitos: [requisito("1.1.1", { perfiles: ["7"] }), requisito("1.1.2"), requisito("2.5.1", { componente: "Documentos", gestion: "Control documental" })],
  ...extra,
});

const abrir = (ruta = "/mapa") => {
  const enrutador = createMemoryRouter(
    [
      { path: "/mapa", element: <MapaCumplimientoPage base="/api/mapa" rutas={{ Documentos: "/docs" }} /> },
      { path: "/docs", element: <p>Listado maestro</p> },
    ],
    { initialEntries: [ruta] },
  );
  render(<RouterProvider router={enrutador} />);
  return enrutador;
};

// Los desplegables nacen cerrados y solo uno se abre a la vez.
const desplegar = async (componente: string) =>
  fireEvent.click(await screen.findByRole("button", { name: new RegExp(`^${componente}`) }));

describe("Mapa del sistema", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.localStorage.clear();
    mock.obtenerMapa.mockResolvedValue(mapa());
    mock.obtenerHistorial.mockResolvedValue([]);
    mock.guardarMarca.mockResolvedValue(undefined);
    mock.agregarSoporte.mockResolvedValue(undefined);
    mock.listarDocumentosVigentes.mockResolvedValue([]);
  });

  it("marca lo declarativo y no ofrece casilla en lo gestionado", async () => {
    abrir();
    await desplegar("Personas");
    fireEvent.click(await screen.findByRole("checkbox", { name: /Requisito 1\.1\.1/ }));
    await waitFor(() => expect(mock.guardarMarca).toHaveBeenCalledWith("/api/mapa", "1.1.1", 2026, "listo"));
    await waitFor(() => expect(mock.obtenerMapa).toHaveBeenCalledTimes(2));
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
    expect(screen.getByText("Control documental")).toBeInTheDocument();
  });

  it("filtra por el perfil de la dirección y lleva a la pantalla del componente", async () => {
    abrir("/mapa?aplican=7");
    await desplegar("Personas");
    await screen.findByRole("checkbox", { name: /Requisito 1\.1\.1/ });
    expect(screen.queryByText(/Requisito 1\.1\.2/)).not.toBeInTheDocument();
  });

  it("arranca con todo cerrado y al abrir uno se cierra el otro", async () => {
    abrir();
    const personas = await screen.findByRole("button", { name: /^Personas/ });
    const documentos = screen.getByRole("button", { name: /^Documentos/ });
    expect(personas).toHaveAttribute("aria-expanded", "false");
    expect(documentos).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(personas);
    expect(personas).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(documentos);
    expect(documentos).toHaveAttribute("aria-expanded", "true");
    expect(personas).toHaveAttribute("aria-expanded", "false");
  });

  it("abre la pantalla que gestiona el componente", async () => {
    const enrutador = abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Abrir Documentos" }));
    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/docs"));
  });

  it("muestra el estado que el servidor lee de la pantalla y lleva a ella", async () => {
    mock.obtenerMapa.mockResolvedValue(mapa({
      requisitos: [requisito("4.1.2", { componente: "Documentos", gestion: "Matriz", derivado: { estado: "pendiente", detalle: "Hay 2 peligros sin valorar.", ruta: "/docs" } })],
    }));
    const enrutador = abrir();
    await desplegar("Documentos");
    expect(await screen.findByText("Hay 2 peligros sin valorar.")).toBeInTheDocument();
    expect(screen.getByText("Pendiente")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Abrir 4.1.2" }));
    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/docs"));
  });

  it("en solo consulta no deja marcar ni agregar enlaces", async () => {
    mock.obtenerMapa.mockResolvedValue(mapa({ puede_marcar: false }));
    abrir();
    await desplegar("Personas");
    expect(await screen.findByRole("checkbox", { name: /Requisito 1\.1\.1/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Ver soporte: 1.1.1 Requisito 1.1.1" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Agregar enlace" })).not.toBeInTheDocument();
  });

  it("solo envía enlaces https y muestra el motivo si el servidor rechaza", async () => {
    mock.agregarSoporte.mockRejectedValue(new Error("Ese enlace ya es soporte de este requisito."));
    abrir();
    await desplegar("Personas");
    fireEvent.click(await screen.findByRole("button", { name: "Agregar soporte: 1.1.1 Requisito 1.1.1" }));
    const enviar = await screen.findByRole("button", { name: "Agregar enlace" });
    fireEvent.change(screen.getByLabelText(/Nombre del soporte/), { target: { value: "Acta" } });
    fireEvent.change(screen.getByLabelText(/Dirección donde está/), { target: { value: "http://example.com/a" } });
    expect(enviar).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Dirección donde está/), { target: { value: "https://example.com/a" } });
    fireEvent.click(enviar);
    expect(await screen.findByText("Ese enlace ya es soporte de este requisito.")).toBeInTheDocument();
    expect(mock.agregarSoporte).toHaveBeenCalledWith("/api/mapa", "1.1.1", 2026, "Acta", "https://example.com/a");
  });

  it("agrega un documento vigente del sistema y muestra si ya no lo es", async () => {
    mock.listarDocumentosVigentes.mockResolvedValue([{ id: "d1", codigo: "SST-PR-001", titulo: "Inspecciones", version: 2 }]);
    mock.agregarSoporteDocumento.mockResolvedValue(undefined);
    mock.obtenerMapa.mockResolvedValue(mapa({
      requisitos: [requisito("1.1.1", {
        soportes: [{ id: "s1", titulo: "SST-PR-002 · Plan", url: null, creado_en: "2026-03-03T10:00:00Z", documento: { id: "d2", codigo: "SST-PR-002", titulo: "Plan", version: null, vigente: false } }],
      })],
    }));
    abrir();
    await desplegar("Personas");
    fireEvent.click(await screen.findByRole("button", { name: /soporte: 1\.1\.1 Requisito/ }));
    expect(await screen.findByText(/ya no tiene versión vigente/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Abrir documento: SST-PR-002/ })).toHaveAttribute("href", "/docs/d2");
    const agregar = await screen.findByRole("button", { name: "Agregar documento" });
    expect(agregar).toBeDisabled();
    const lista = await screen.findByLabelText(/O un documento del sistema/);
    await screen.findByRole("option", { name: "SST-PR-001 · Inspecciones" });
    fireEvent.change(lista, { target: { value: "d1" } });
    fireEvent.click(agregar);
    await waitFor(() => expect(mock.agregarSoporteDocumento).toHaveBeenCalledWith("/api/mapa", "1.1.1", 2026, "SST-PR-001 · Inspecciones", "d1"));
  });

  it("si no carga explica el motivo y no deja cifras", async () => {
    mock.obtenerMapa.mockRejectedValue(new Error("El módulo no está contratado."));
    abrir();
    expect(await screen.findByText("El módulo no está contratado.")).toBeInTheDocument();
    expect(screen.queryByText(/resueltos/)).not.toBeInTheDocument();
  });
});
