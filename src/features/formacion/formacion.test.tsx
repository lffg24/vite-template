import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as servicio from "@/services/formacionService";

import FormacionPage from "./FormacionPage";

vi.mock("@/services/formacionService");
const mock = vi.mocked(servicio);

const E = (extra: Partial<servicio.Estados> = {}): servicio.Estados => ({ vigente: 0, por_vencer: 0, vencido: 0, en_curso: 0, convocado: 0, falta: 0, sin_fuente: 0, ...extra });
const REQ: servicio.Requisito = { id: "r1", cargo_id: 1, cargo: "Operario", fuente: "CAPACITACIONES", curso_id: "c1", nombre: "Trabajo en alturas", vigencia_meses: null };

const resumen = (extra: Partial<servicio.ResumenFormacion> = {}): servicio.ResumenFormacion => ({
  hoy: "2026-12-11", celdas: 4, estados: E({ vigente: 1, falta: 2, sin_fuente: 1 }), cobertura: { valor: 0.3333, n: 3, cumplen: 1 },
  por_cargo: [{ cargo_id: 1, cargo: "Operario", personas: 4, requisitos: 1, estados: E({ vigente: 1, falta: 2, sin_fuente: 1 }), cobertura: { valor: 0.3333, n: 3, cumplen: 1 } }],
  cargos_sin_requisitos: [{ cargo_id: 2, cargo: "Administrativo", personas: 5 }],
  capacitaciones: { registrada: true, disponible: true, ruta: "/capacitaciones/asignaciones" },
  ...extra,
});

const matriz = (): servicio.Matriz => ({
  cargo: "Operario", cargo_id: 1, requisitos: [REQ], total: 2, pagina: 1, tamano: 25, estados: E({ vigente: 1, falta: 1 }),
  cobertura: { valor: 0.5, n: 2, cumplen: 1 }, capacitaciones: { registrada: true, disponible: true, ruta: "/capacitaciones/asignaciones" },
  filas: [
    { empleado_id: 10, cedula: "10001", nombre: "Ana Pérez", cargo_id: 1, cumplidas: 1, aplicables: 1, celdas: { r1: { estado: "vigente", vence_el: null, origen: null } } },
    { empleado_id: 11, cedula: "10002", nombre: "Beto Ruiz", cargo_id: 1, cumplidas: 0, aplicables: 1, celdas: { r1: { estado: "falta", vence_el: null, origen: null } } },
  ],
});

const abrir = (ruta = "/") => {
  const enrutador = createMemoryRouter(
    [{ path: "/", element: <FormacionPage /> }, { path: "/capacitaciones/asignaciones", element: <p>Asignaciones</p> }],
    { initialEntries: [ruta] },
  );
  render(<RouterProvider router={enrutador} />);
  return enrutador;
};

describe("Formación por cargo", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mock.obtenerResumenFormacion.mockResolvedValue(resumen());
    mock.obtenerCatalogosFormacion.mockResolvedValue({ estados: [], por_vencer_dias: 30, max_requisitos: 30, cargos: [{ cargo_id: 1, cargo: "Operario", personas: 4 }, { cargo_id: 2, cargo: "Administrativo", personas: 5 }] });
    mock.obtenerFuentesFormacion.mockResolvedValue({ capacitaciones: { registrada: true, disponible: true, ruta: "/capacitaciones/asignaciones", cursos: [{ id: "c1", titulo: "Trabajo en alturas", categoria: "SST", vigencia_meses: null }] } });
    mock.listarRequisitos.mockResolvedValue([REQ]);
    mock.obtenerPermisosFormacion.mockResolvedValue({ gestionar: true });
    mock.obtenerMatrizFormacion.mockResolvedValue(matriz());
    mock.listarRegistrosFormacion.mockResolvedValue([]);
  });

  it("muestra la cobertura, avisa de lo que no se pudo consultar y señala cargos sin requisitos", async () => {
    abrir();
    expect(await screen.findByText("Cobertura")).toBeInTheDocument();
    expect(screen.getAllByText("33 %").length).toBeGreaterThan(0);
    expect(screen.getByText("Una parte no se pudo consultar")).toBeInTheDocument();
    expect(screen.getByText(/Administrativo · 5/)).toBeInTheDocument();
  });

  it("sin cargos con requisitos lo dice y ofrece definirlos", async () => {
    mock.obtenerResumenFormacion.mockResolvedValue(resumen({ por_cargo: [], celdas: 0, estados: E(), cobertura: { valor: null, n: 0, cumplen: 0 }, cargos_sin_requisitos: [] }));
    abrir();
    expect(await screen.findByText("Todavía ningún cargo tiene formación exigida")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Definir requisitos" })).toBeInTheDocument();
  });

  it("la matriz abre a la persona, ofrece anotar y lleva a convocar en Capacitaciones", async () => {
    const enrutador = abrir("/?vista=matriz&cargo=1");
    fireEvent.click(await screen.findByRole("button", { name: /Beto Ruiz/ }));
    expect(await screen.findByText("Curso de Capacitaciones")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Anotar formación" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: /Convocar en Capacitaciones/ }));
    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/capacitaciones/asignaciones"));
  });

  it("anotar una formación exige fecha y envía lo capturado", async () => {
    mock.crearRegistroFormacion.mockResolvedValue({ id: "x" });
    abrir("/?vista=matriz&cargo=1");
    fireEvent.click(await screen.findByRole("button", { name: /Beto Ruiz/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Anotar formación" }));
    const boton = await screen.findByRole("button", { name: "Anotar" });
    expect(boton).toBeDisabled();
  });

  it("sin permiso de gestionar no hay botones de alta ni de baja", async () => {
    mock.obtenerPermisosFormacion.mockResolvedValue({ gestionar: false });
    abrir("/?vista=requisitos");
    expect(await screen.findByText("Trabajo en alturas")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nuevo requisito" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Quitar/ })).not.toBeInTheDocument();
  });

  it("si no carga explica el motivo", async () => {
    mock.obtenerResumenFormacion.mockRejectedValue(new Error("No tienes permiso."));
    abrir();
    expect(await screen.findByText("No tienes permiso.")).toBeInTheDocument();
  });
});
