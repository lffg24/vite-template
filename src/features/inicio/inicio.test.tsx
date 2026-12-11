import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as servicio from "@/services/inicioSgsstService";

import InicioSgsstPage from "./InicioSgsstPage";

vi.mock("@/services/inicioSgsstService", () => ({ obtenerInicioSgsst: vi.fn() }));
const mock = vi.mocked(servicio);

const completo = (extra: Partial<servicio.InicioSgsst> = {}): servicio.InicioSgsst => ({
  hoy: "2026-12-10",
  calificacion: null,
  mapa: {
    anio: 2026, total: 60, listos: 12, pendientes: 44, no_aplica: 4, avance: { valor: 0.2143, n: 56 }, ruta: "/sgsst/mapa",
    por_fase: [{ codigo: "planear", nombre: "Planear", total: 30, listos: 6, avance: { valor: 0.2, n: 30 } }],
  },
  programas: { anio: 2026, programas: 2, programadas: 24, hechas: 10, atrasadas: 3, cumplimiento_a_la_fecha: { valor: 0.7692, n: 13 }, con_atrasos: [], ruta: "/sgsst/programas" },
  examenes: { total: 20, estados: { vigente: 10, por_vencer: 2, vencido: 5, sin_examen: 3 }, cobertura: { valor: 0.6, n: 20, cubiertas: 12 }, ruta: "/sgsst/examenes" },
  documentos: { vigentes: 8, en_flujo: 2, ruta: "/sgsst/documentos" },
  siguientes: [{ titulo: "5 exámenes médicos vencidos", contexto: "Colaboradores con examen vencido", tono: "peligro", ruta: "/sgsst/examenes?estado=vencido" }],
  ...extra,
});

const abrir = () => {
  const enrutador = createMemoryRouter(
    [{ path: "/", element: <InicioSgsstPage /> }, { path: "/sgsst/examenes", element: <p>Exámenes</p> }, { path: "/sgsst/mapa", element: <p>Mapa</p> }],
    { initialEntries: ["/"] },
  );
  render(<RouterProvider router={enrutador} />);
  return enrutador;
};

describe("Inicio de SG-SST", () => {
  beforeEach(() => vi.resetAllMocks());

  it("muestra las cifras del servidor y lleva a la pantalla de cada una", async () => {
    mock.obtenerInicioSgsst.mockResolvedValue(completo());
    const enrutador = abrir();
    expect(await screen.findByText("Exámenes vencidos")).toBeInTheDocument();
    expect(screen.getByText(/Cobertura 60 %/)).toBeInTheDocument();
    expect(screen.getByText(/Cumplimiento a la fecha 77 %/)).toBeInTheDocument();
    expect(screen.getByText(/todavía no se calcula/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /5 exámenes médicos vencidos/ }));
    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/sgsst/examenes"));
  });

  it("lo que tu rol no incluye no aparece y se avisa, sin cifras en cero", async () => {
    mock.obtenerInicioSgsst.mockResolvedValue(completo({ examenes: null, programas: null, documentos: null }));
    abrir();
    expect(await screen.findByText("Ves solo una parte")).toBeInTheDocument();
    expect(screen.queryByText("Exámenes vencidos")).not.toBeInTheDocument();
    expect(screen.queryByText("Actividades atrasadas")).not.toBeInTheDocument();
  });

  it("sin pendientes lo dice y si el servidor niega el acceso lo explica", async () => {
    mock.obtenerInicioSgsst.mockResolvedValueOnce(completo({ siguientes: [] }));
    abrir();
    expect(await screen.findByText("Nada urgente por ahora")).toBeInTheDocument();
  });

  it("si no carga explica el motivo", async () => {
    mock.obtenerInicioSgsst.mockRejectedValue(new Error("No tienes acceso a ninguna parte del sistema de gestión."));
    abrir();
    expect(await screen.findByText("No tienes acceso a ninguna parte del sistema de gestión.")).toBeInTheDocument();
  });
});
