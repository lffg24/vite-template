import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { crearServicio, editarServicio, listarContextos } from "@/services/cxContextosService";
import { guardarAreasServicioCx, listarAreasCx, obtenerAreasServicioCx } from "@/services/cxAreasService";
import ContextosCxPage from "./ContextosCxPage";

vi.mock("@/services/cxContextosService", () => ({
  listarContextos: vi.fn(),
  crearSede: vi.fn(), crearServicio: vi.fn(), editarSede: vi.fn(), editarServicio: vi.fn(),
  cambiarEstadoContexto: vi.fn(), listarServiciosDeSede: vi.fn(),
  vincularServicio: vi.fn(), desvincularServicio: vi.fn(),
}));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/services/cxAreasService", () => ({
  guardarAreasServicioCx: vi.fn(), listarAreasCx: vi.fn(), obtenerAreasServicioCx: vi.fn(), crearAreaCx: vi.fn(),
}));

const servicio = { id: "srv-1", codigo: "SRV-01", nombre: "Administración SG-SST", sector: "Salud", activo: true, creado_en: "", actualizado_en: "" };
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listarAreasCx).mockResolvedValue({ items: [
    { id: 1, nombre: "Operaciones", activo: true, descripcion: null },
    { id: 2, nombre: "Calidad", activo: true, descripcion: null },
  ], siguiente_cursor: null });
  vi.mocked(obtenerAreasServicioCx).mockResolvedValue({ servicio_id: servicio.id, principal_area_id: 2, colaboradora_area_ids: [1], items: [
    { area_id: 2, nombre: "Calidad", tipo_responsabilidad: "principal" },
    { area_id: 1, nombre: "Operaciones", tipo_responsabilidad: "colaboradora" },
  ] });
  vi.mocked(editarServicio).mockResolvedValue(servicio);
  vi.mocked(crearServicio).mockResolvedValue(servicio);
  vi.mocked(guardarAreasServicioCx).mockResolvedValue({ servicio_id: servicio.id, principal_area_id: 1, colaboradora_area_ids: [], items: [] });
});

it("muestra el estado vacío del catálogo y cambia de sedes a servicios", async () => {
  vi.mocked(listarContextos).mockResolvedValue({ items: [], siguiente_cursor: null });
  render(<MemoryRouter><ContextosCxPage /></MemoryRouter>);
  expect(await screen.findByText("No hay sedes para este filtro.")).toBeInTheDocument();
  expect(listarContextos).toHaveBeenCalledWith("sedes", expect.objectContaining({ activo: true, limite: 20 }));

  fireEvent.click(screen.getByRole("button", { name: "Servicios" }));
  expect(await screen.findByText("No hay servicios para este filtro.")).toBeInTheDocument();
  expect(listarContextos).toHaveBeenCalledWith("servicios", expect.objectContaining({ cursor: null }));
});

it("expone el error real y permite reintentar", async () => {
  vi.mocked(listarContextos).mockRejectedValueOnce(new Error("No tienes permiso CX"))
    .mockResolvedValueOnce({ items: [], siguiente_cursor: null });
  render(<MemoryRouter><ContextosCxPage /></MemoryRouter>);
  expect(await screen.findByRole("alert")).toHaveTextContent("No tienes permiso CX");
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  await waitFor(() => expect(screen.getByText("No hay sedes para este filtro.")).toBeInTheDocument());
});

async function abrirServicios(conFila = false) {
  vi.mocked(listarContextos).mockImplementation(async tipo => ({ items: tipo === "servicios" && conFila ? [servicio] : [], siguiente_cursor: null }));
  render(<MemoryRouter><ContextosCxPage /></MemoryRouter>);
  await screen.findByText("No hay sedes para este filtro.");
  fireEvent.click(screen.getByRole("button", { name: "Servicios" }));
  await screen.findByRole("button", { name: "Nuevo servicio" });
}

it("retira Sector, conserva su dato histórico y no reescribe las áreas al editar solo el nombre", async () => {
  await abrirServicios(true);
  fireEvent.click(await screen.findByRole("button", { name: "Editar", exact: true }));
  expect(await screen.findByRole("combobox", { name: "Área responsable" })).toHaveTextContent("Calidad");
  expect(screen.queryByText("Sector", { exact: true })).not.toBeInTheDocument();
  expect(screen.getByLabelText("Operaciones")).toBeChecked();
  fireEvent.change(screen.getByLabelText("Nombre *"), { target: { value: "Administración SST" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar", exact: true }));
  await waitFor(() => expect(editarServicio).toHaveBeenCalledWith(servicio.id, { nombre: "Administración SST", sector: "Salud" }));
  expect(guardarAreasServicioCx).not.toHaveBeenCalled();
});

it("crea el servicio con el área elegida y un fallo de asignación se puede reintentar sin duplicar", async () => {
  await abrirServicios();
  fireEvent.click(screen.getByRole("button", { name: "Nuevo servicio" }));
  fireEvent.change(screen.getByLabelText("Código *"), { target: { value: "SRV-01" } });
  fireEvent.change(screen.getByLabelText("Nombre *"), { target: { value: "Administración SG-SST" } });
  const area = await screen.findByRole("combobox", { name: "Área responsable" });
  fireEvent.click(area);
  fireEvent.click(await screen.findByRole("option", { name: "Operaciones" }));
  vi.mocked(guardarAreasServicioCx).mockRejectedValueOnce(new Error("Conexión interrumpida"));
  fireEvent.click(screen.getByRole("button", { name: "Guardar", exact: true }));
  expect(await screen.findByRole("alert")).toHaveTextContent("El servicio quedó guardado, pero no pudimos asignar las áreas");
  expect(screen.getByLabelText("Código *")).toBeDisabled();
  expect(screen.getByRole("combobox", { name: "Área responsable" })).toHaveTextContent("Operaciones");
  fireEvent.click(screen.getByRole("button", { name: "Guardar", exact: true }));
  await waitFor(() => expect(guardarAreasServicioCx).toHaveBeenCalledTimes(2));
  expect(crearServicio).toHaveBeenCalledTimes(1);
  expect(guardarAreasServicioCx).toHaveBeenLastCalledWith(servicio.id, { principal_area_id: 1, colaboradora_area_ids: [] });
});

it("si guardar el servicio falla no intenta asignarle áreas", async () => {
  await abrirServicios();
  fireEvent.click(screen.getByRole("button", { name: "Nuevo servicio" }));
  fireEvent.change(screen.getByLabelText("Código *"), { target: { value: "SRV-01" } });
  fireEvent.change(screen.getByLabelText("Nombre *"), { target: { value: "Servicio QA" } });
  fireEvent.click(await screen.findByRole("combobox", { name: "Área responsable" }));
  fireEvent.click(await screen.findByRole("option", { name: "Operaciones" }));
  vi.mocked(crearServicio).mockRejectedValue(new Error("No tienes permiso"));
  fireEvent.click(screen.getByRole("button", { name: "Guardar", exact: true }));
  expect(await screen.findByRole("alert")).toHaveTextContent("No tienes permiso");
  expect(guardarAreasServicioCx).not.toHaveBeenCalled();
});

it("no borra asignaciones cuando falla la lectura de áreas", async () => {
  vi.mocked(obtenerAreasServicioCx).mockRejectedValue(new Error("No tienes permiso de catálogo"));
  await abrirServicios(true);
  fireEvent.click(await screen.findByRole("button", { name: "Editar", exact: true }));
  expect(await screen.findByRole("alert")).toHaveTextContent("sin modificar las áreas actuales");
  fireEvent.click(screen.getByRole("button", { name: "Guardar", exact: true }));
  await waitFor(() => expect(editarServicio).toHaveBeenCalled());
  expect(guardarAreasServicioCx).not.toHaveBeenCalled();
});
