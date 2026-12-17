import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useState } from "react";
import { crearAreaCx, listarAreasCx } from "@/services/cxAreasService";
import CamposAreasServicioCx, { type AsignacionAreasCx } from "./CamposAreasServicioCx";

vi.mock("@/services/cxAreasService", () => ({ crearAreaCx: vi.fn(), listarAreasCx: vi.fn() }));
const operaciones = { id: 1, nombre: "Operaciones", descripcion: null, activo: true };
const calidad = { id: 2, nombre: "Calidad", descripcion: null, activo: true };
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listarAreasCx).mockResolvedValue({ items: [operaciones, calidad], siguiente_cursor: null });
});
function Ejemplo({ inicial = { principal_area_id: null, colaboradora_area_ids: [] } }: { inicial?: AsignacionAreasCx }) {
  const [valor, cambiar] = useState(inicial);
  return <><CamposAreasServicioCx valor={valor} alCambiar={cambiar} /><output aria-label="Asignación">{JSON.stringify(valor)}</output></>;
}

it("selecciona un área existente sin duplicar el catálogo y evita principal también colaboradora", async () => {
  render(<Ejemplo inicial={{ principal_area_id: null, colaboradora_area_ids: [1] }} />);
  await screen.findByLabelText("Operaciones");
  fireEvent.click(screen.getByRole("combobox", { name: "Área responsable" }));
  fireEvent.click(await screen.findByRole("option", { name: "Operaciones" }));
  expect(screen.getByLabelText("Asignación")).toHaveTextContent('"principal_area_id":1,"colaboradora_area_ids":[]');
  expect(crearAreaCx).not.toHaveBeenCalled();
});

it("busca en servidor áreas fuera de la primera página", async () => {
  const remota = { id: 900, nombre: "Servicio aeroportuario", descripcion: null, activo: true };
  vi.mocked(listarAreasCx).mockImplementation(async filtros => ({ items: filtros?.buscar ? [remota] : [operaciones], siguiente_cursor: null }));
  render(<Ejemplo />);
  await waitFor(() => expect(listarAreasCx).toHaveBeenCalled());
  fireEvent.click(screen.getByRole("combobox", { name: "Área responsable" }));
  fireEvent.change(screen.getByPlaceholderText("Buscar área por nombre…"), { target: { value: "aeropuerto" } });
  fireEvent.click(await screen.findByRole("option", { name: "Servicio aeroportuario" }));
  expect(listarAreasCx).toHaveBeenCalledWith({ buscar: "aeropuerto", activo: true, limite: 50 });
  expect(screen.getByLabelText("Asignación")).toHaveTextContent('"principal_area_id":900');
});

it("crea un área con lo escrito y selecciona su ID real", async () => {
  vi.mocked(crearAreaCx).mockResolvedValue({ id: 44, nombre: "Seguridad laboral", descripcion: null, activo: true });
  render(<Ejemplo />);
  await screen.findByLabelText("Operaciones");
  fireEvent.click(screen.getByRole("combobox", { name: "Área responsable" }));
  fireEvent.change(screen.getByPlaceholderText("Buscar área por nombre…"), { target: { value: "Seguridad laboral" } });
  fireEvent.click(await screen.findByRole("option", { name: /Crear nueva área/ }));
  expect(screen.getByLabelText("Nombre del área *")).toHaveValue("Seguridad laboral");
  fireEvent.click(screen.getByRole("button", { name: "Crear área", exact: true }));
  await waitFor(() => expect(screen.getByLabelText("Asignación")).toHaveTextContent('"principal_area_id":44'));
  expect(crearAreaCx).toHaveBeenCalledWith({ nombre: "Seguridad laboral", descripcion: null });
  expect(screen.getByRole("combobox", { name: "Área responsable" })).toHaveTextContent("Seguridad laboral");
});

it("un rechazo al crear no inventa un ID ni anuncia éxito", async () => {
  vi.mocked(crearAreaCx).mockRejectedValue(new Error("No tienes permiso para crear áreas"));
  render(<Ejemplo />);
  await screen.findByLabelText("Operaciones");
  fireEvent.click(screen.getByRole("combobox", { name: "Área responsable" }));
  fireEvent.click(await screen.findByRole("option", { name: /Crear nueva área/ }));
  fireEvent.change(screen.getByLabelText("Nombre del área *"), { target: { value: "Administración" } });
  fireEvent.click(screen.getByRole("button", { name: "Crear área", exact: true }));
  expect(await screen.findByRole("alert")).toHaveTextContent("No tienes permiso");
  expect(screen.getByLabelText("Asignación")).toHaveTextContent('"principal_area_id":null');
});
