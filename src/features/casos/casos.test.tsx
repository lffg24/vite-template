import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CasoDetalle, CasoFila, ResumenCasos, TipoCaso } from "@/services/casosService";

import CasosPage from "./CasosPage";

const servicio = vi.hoisted(() => ({
  listarTiposCaso: vi.fn(),
  obtenerPermisosCasos: vi.fn(),
  resumenCasos: vi.fn(),
  listarCasos: vi.fn(),
  obtenerCaso: vi.fn(),
  crearCaso: vi.fn(),
  editarCaso: vi.fn(),
  avanzarCaso: vi.fn(),
  anularCaso: vi.fn(),
  agregarSoporteCaso: vi.fn(),
  quitarSoporteCaso: vi.fn(),
  buscarPersonasCaso: vi.fn(),
}));
vi.mock("@/services/casosService", () => servicio);

const tipo: TipoCaso = {
  clave: "accidente", nombre: "Accidente o incidente de trabajo", descripcion: "Algo que le pasó a alguien trabajando.",
  estandar: "3.2.2", pide_persona: true,
  pasos: [{ clave: "reportado", etiqueta: "Reportado" }, { clave: "atendido", etiqueta: "Atendido" }, { clave: "cerrado", etiqueta: "Cerrado" }],
  campos: [
    { clave: "clase", etiqueta: "Qué fue", tipo: "opcion", ayuda: "", opciones: [{ valor: "incidente", etiqueta: "Incidente" }, { valor: "con_incapacidad", etiqueta: "Accidente con incapacidad" }] },
    { clave: "dias_incapacidad", etiqueta: "Días de incapacidad", tipo: "numero", ayuda: "", opciones: [] },
  ],
  soportes: [{ clave: "informe_investigacion", etiqueta: "Informe de investigación" }],
  plazos: [],
};
const fila: CasoFila = {
  id: "c1", numero: 7, tipo: "accidente", tipo_nombre: tipo.nombre, titulo: "Caída en bodega", ocurrio_el: "2026-03-02", lugar: "Bodega 2",
  paso: "reportado", paso_etiqueta: "Reportado", estado: "abierto", responsable: "Coordinadora SST", persona: { oculta: true }, plazo_vencido: true,
};
const resumen: ResumenCasos = {
  anio: 2026, total: 1, abiertos: 1, cerrados: 0, anulados: 0, plazos_vencidos: 1,
  por_tipo: [{ tipo: "accidente", nombre: tipo.nombre, total: 1, abiertos: 1, cerrados: 0 }], por_mes: Array(12).fill(0),
  dias_incapacidad: { casos_con_dato: 0, total: 0 },
};
const detalle: CasoDetalle = {
  ...fila, descripcion: "Resbaló", datos: { clase: "con_incapacidad" }, anulado_motivo: null,
  plazos: [{ clave: "reportado_arl_el", etiqueta: "Reporte a la ARL", vence_el: "2026-03-04", estado: "vencido", dias_restantes: -3, fuente: "x", validado: false }],
  siguiente: { clave: "atendido", etiqueta: "Atendido", faltan: [] },
  soportes: [], eventos: [{ accion: "creado", de_paso: null, a_paso: "reportado", nota: null, en: "2026-03-02T10:00:00Z" }],
};

beforeEach(() => {
  vi.clearAllMocks();
  servicio.listarTiposCaso.mockResolvedValue([tipo]);
  servicio.obtenerPermisosCasos.mockResolvedValue({ gestionar: true, personas: false });
  servicio.resumenCasos.mockResolvedValue(resumen);
  servicio.listarCasos.mockResolvedValue({ total: 1, pagina: 1, tamano: 25, items: [fila] });
  servicio.obtenerCaso.mockResolvedValue(detalle);
  servicio.buscarPersonasCaso.mockResolvedValue([]);
});

describe("Casos con seguimiento", () => {
  it("lista los casos con su paso, el plazo vencido y la persona reservada", async () => {
    render(<MemoryRouter><CasosPage /></MemoryRouter>);
    expect(await screen.findAllByText("Caída en bodega")).not.toHaveLength(0);
    expect(screen.getByText("Plazo vencido")).toBeInTheDocument();
    expect(screen.getByText("Reservada")).toBeInTheDocument();
    expect(await screen.findByText("de 1 casos en " + new Date().getFullYear())).toBeInTheDocument();
  });

  it("sin casos muestra el vacío con la acción de registrar", async () => {
    servicio.resumenCasos.mockResolvedValue({ ...resumen, total: 0, abiertos: 0, plazos_vencidos: 0 });
    servicio.listarCasos.mockResolvedValue({ total: 0, pagina: 1, tamano: 25, items: [] });
    render(<MemoryRouter><CasosPage /></MemoryRouter>);
    expect(await screen.findByText(/Aún no hay casos en/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Registrar caso/ }).length).toBeGreaterThan(0);
  });

  it("quien solo consulta no ve registrar", async () => {
    servicio.obtenerPermisosCasos.mockResolvedValue({ gestionar: false, personas: false });
    render(<MemoryRouter><CasosPage /></MemoryRouter>);
    await screen.findAllByText("Caída en bodega");
    expect(screen.queryByRole("button", { name: /Registrar caso/ })).not.toBeInTheDocument();
  });

  it("abre el caso al pulsar la fila, muestra el plazo como sugerido y avanza con una nota", async () => {
    servicio.avanzarCaso.mockResolvedValue({ paso: "atendido" });
    render(<MemoryRouter><CasosPage /></MemoryRouter>);
    fireEvent.click((await screen.findAllByText("Reportado"))[0]);
    const panel = await screen.findByRole("dialog");
    expect(await within(panel).findByText(/Plazos sugeridos, pendientes de validar/)).toBeInTheDocument();
    expect(within(panel).getByText(/Reservada/)).toBeInTheDocument();
    fireEvent.change(within(panel).getByLabelText(/Nota del cambio/), { target: { value: "Se atendió" } });
    fireEvent.click(within(panel).getByRole("button", { name: /Pasar a «Atendido»/ }));
    await waitFor(() => expect(servicio.avanzarCaso).toHaveBeenCalledWith("c1", "Se atendió"));
  });

  it("no deja avanzar mientras falten requisitos y dice cuáles", async () => {
    servicio.obtenerCaso.mockResolvedValue({
      ...detalle, siguiente: { clave: "atendido", etiqueta: "Atendido", faltan: [{ tipo: "soporte", clave: "informe_investigacion", etiqueta: "Informe de investigación" }] },
    });
    render(<MemoryRouter><CasosPage /></MemoryRouter>);
    fireEvent.click((await screen.findAllByText("Reportado"))[0]);
    const panel = await screen.findByRole("dialog");
    expect(await within(panel).findByText(/Para avanzar falta/)).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: /Pasar a «Atendido»/ })).toBeDisabled();
  });

  it("registra un caso: los campos salen del tipo y el número se valida", async () => {
    servicio.crearCaso.mockResolvedValue({ id: "c2", numero: 8 });
    render(<MemoryRouter><CasosPage /></MemoryRouter>);
    await screen.findAllByText("Caída en bodega");
    fireEvent.click(screen.getAllByRole("button", { name: /Registrar caso/ })[0]);
    const panel = await screen.findByRole("dialog");
    fireEvent.change(within(panel).getByLabelText(/Tipo de caso/), { target: { value: "accidente" } });
    fireEvent.change(within(panel).getByLabelText(/^Título/), { target: { value: "Golpe en el muelle" } });
    fireEvent.change(await within(panel).findByLabelText(/Días de incapacidad/), { target: { value: "12.5" } });
    expect(within(panel).getByRole("button", { name: "Registrar caso" })).toBeDisabled();
    fireEvent.change(within(panel).getByLabelText(/Días de incapacidad/), { target: { value: "3" } });
    fireEvent.change(within(panel).getByLabelText(/Qué fue/), { target: { value: "con_incapacidad" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Registrar caso" }));
    await waitFor(() => expect(servicio.crearCaso).toHaveBeenCalled());
    const enviado = servicio.crearCaso.mock.calls[0][0];
    expect(enviado).toMatchObject({ tipo: "accidente", titulo: "Golpe en el muelle", datos: { clase: "con_incapacidad", dias_incapacidad: 3 } });
    expect(enviado).not.toHaveProperty("empleado_id");
  });
});
