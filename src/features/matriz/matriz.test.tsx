import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as servicio from "@/services/matrizService";

import { DEFINICION, METODO } from "./ejemplo";
import MatrizPage from "./MatrizPage";

vi.mock("@/services/matrizService", () => ({
  obtenerPortada: vi.fn(),
  obtenerMatriz: vi.fn(),
  crearMatriz: vi.fn(),
  guardarFila: vi.fn(),
  retirarFila: vi.fn(),
  obtenerRevision: vi.fn(),
  cambiarEstado: vi.fn(),
  abrirVersion: vi.fn(),
  guardarParticipantes: vi.fn(),
  guardarConfiguracion: vi.fn(),
  registrarEjecucion: vi.fn(),
  registrarComunicacion: vi.fn(),
  obtenerHistoria: vi.fn(),
}));

const mock = vi.mocked(servicio);

const portada = (extra: Partial<servicio.PortadaMatriz> = {}): servicio.PortadaMatriz => ({
  definicion: DEFINICION,
  configuracion: { alcance: "empresa", agrupacion: "proceso", requiere_aprobacion: false, sin_responsable: "advierte", riesgo_residual: false },
  referencias: { centros: [{ id: "c1", nombre: "Planta" }], procesos: [{ id: "p1", nombre: "Producción" }], areas: [], cargos: [] },
  matrices: [{ id: "m1", centro_trabajo_id: null, centro: null }],
  permisos: { elaborar: true, aprobar: false, configurar: true },
  ...extra,
});

const version = (extra: Partial<servicio.VersionMatriz> = {}): servicio.VersionMatriz => ({
  numero: 1, estado: "borrador", motivo: "inicial", participantes: null, publicado_en: null,
  revisar_antes: null, advertencias: [], revision_vencida: false, ...extra,
});

const fila: servicio.FilaMatriz = {
  id: "f1", linaje_id: "l1", centro_trabajo_id: "c1", proceso_id: "p1", area_id: null, cargos: [],
  datos: { actividad: "Prensar", clase: "Físico", tipo_peligro: "Ruido", descripcion: "Ruido de la prensa" },
  valoracion: { deficiencia: 6, exposicion: 4, consecuencia: 60 },
  valoracion_residual: {}, resultado_residual: null,
  resultado: { nivel: "I", aceptabilidad: "No aceptable", exige: "Actuar.", prioritario: true, valor: 1440, suspender: true, pasos: { probabilidad: { valor: 24, banda: "Muy alta" } } },
  controles: [{ id: "x1", jerarquia: "Eliminación", descripcion: "Cambiar la prensa", responsable: "", fecha: null, ejecucion: null }],
};

const detalle = (v: Partial<servicio.VersionMatriz> = {}): servicio.DetalleMatriz => ({
  id: "m1", centro_trabajo_id: null, versiones: [version(v)], version: version(v), metodo: METODO, filas: [fila], comunicaciones: [],
});

// Sin vista la pantalla abre en el resumen; las pruebas de la tabla piden la suya.
const abrir = (vista = "matriz") =>
  render(
    <RouterProvider
      router={createMemoryRouter([{ path: "/", element: <MatrizPage base="/api/m" antetitulo="Sistema" /> }], { initialEntries: [`/?vista=${vista}`] })}
    />,
  );

describe("matriz valorada", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mock.obtenerPortada.mockResolvedValue(portada());
    mock.obtenerMatriz.mockResolvedValue(detalle());
    mock.obtenerHistoria.mockResolvedValue([]);
    mock.obtenerRevision.mockResolvedValue({ bloqueos: [], advertencias: [] });
    mock.cambiarEstado.mockResolvedValue(undefined);
  });

  it("sin matriz ofrece crearla de toda la empresa", async () => {
    mock.obtenerPortada.mockResolvedValue(portada({ matrices: [] }));
    mock.crearMatriz.mockResolvedValue({ id: "m1" });
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: /Crear matriz/ }));
    await waitFor(() => expect(mock.crearMatriz).toHaveBeenCalledWith("/api/m", null));
  });

  it("muestra nivel y borrador en la matriz", async () => {
    abrir();
    expect(await screen.findByText("Borrador, versión 1")).toBeTruthy();
    expect(screen.getByText("Valor 1440")).toBeTruthy();
  });

  it("el mapa vive en el resumen y elegir un cruce lleva a la matriz", async () => {
    abrir("resumen");
    expect(screen.queryByText("Valor 1440")).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: /Probabilidad Muy alta, Nivel de consecuencia Opción 60: 1, nivel I/ }));
    expect(await screen.findByText("Valor 1440")).toBeTruthy();
    expect(screen.getByText(/Viendo solo el cruce elegido/)).toBeTruthy();
  });

  it("las versiones y lo informado al COPASST van en su pestaña", async () => {
    abrir("versiones");
    expect(await screen.findByText("Versión 1")).toBeTruthy();
    expect(screen.getByText(/Sin registro de haberla informado/)).toBeTruthy();
    expect(screen.queryByText("Valor 1440")).toBeNull();
  });

  it("al publicar enseña lo que bloquea y no deja confirmar", async () => {
    mock.obtenerRevision.mockResolvedValue({ bloqueos: [{ codigo: "sin_valorar", mensaje: "Hay filas sin valorar.", filas: ["l1"] }], advertencias: [] });
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Publicar" }));
    expect(await screen.findByText(/Hay filas sin valorar/)).toBeTruthy();
    const confirmar = screen.getByRole("alertdialog").querySelectorAll("button");
    expect((confirmar[confirmar.length - 1] as HTMLButtonElement).disabled).toBe(true);
  });

  it("con aprobación se envía en lugar de publicar", async () => {
    const base = portada();
    mock.obtenerPortada.mockResolvedValue({ ...base, configuracion: { ...base.configuracion, requiere_aprobacion: true } });
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Enviar a aprobación" }));
    fireEvent.click(await screen.findByRole("button", { name: "Enviar" }));
    await waitFor(() => expect(mock.cambiarEstado).toHaveBeenCalledWith("/api/m", "m1", "enviar"));
  });

  it("quien solo consulta no ve acciones de escritura", async () => {
    mock.obtenerPortada.mockResolvedValue(portada({ permisos: { elaborar: false, aprobar: false, configurar: false } }));
    abrir();
    await screen.findByText("Borrador, versión 1");
    expect(screen.queryByRole("button", { name: /Nueva fila|Publicar|Organización/ })).toBeNull();
  });

  it("en la vigente se marca el control sin editar la fila", async () => {
    mock.obtenerMatriz.mockResolvedValue(detalle({ estado: "vigente" }));
    mock.registrarEjecucion.mockResolvedValue(undefined);
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Ruido de la prensa" }));
    fireEvent.click(await screen.findByRole("button", { name: "Marcar ejecutado" }));
    await waitFor(() => expect(mock.registrarEjecucion).toHaveBeenCalledWith("/api/m", "m1", "x1", true));
    expect(screen.queryByRole("button", { name: "Guardar" })).toBeNull();
  });

  it("guarda la fila sin enviar ningún resultado", async () => {
    mock.guardarFila.mockResolvedValue(undefined);
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Ruido de la prensa" }));
    fireEvent.click(await screen.findByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(mock.guardarFila).toHaveBeenCalled());
    const cuerpo = mock.guardarFila.mock.calls[0][3];
    expect(Object.keys(cuerpo).sort()).toEqual(["area_id", "cargos", "centro_trabajo_id", "controles", "datos", "proceso_id", "valoracion", "valoracion_residual"]);
    expect(cuerpo.controles[0]).not.toHaveProperty("ejecucion");
  });

  it("el riesgo residual solo se pide si la empresa lo valora", async () => {
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Ruido de la prensa" }));
    await screen.findByRole("button", { name: "Guardar" });
    expect(screen.queryByRole("region", { name: "Riesgo residual" })).toBeNull();
  });

  it("con residual activo lo envía aparte del riesgo inicial", async () => {
    const base = portada();
    mock.obtenerPortada.mockResolvedValue({ ...base, configuracion: { ...base.configuracion, riesgo_residual: true } });
    mock.obtenerMatriz.mockResolvedValue({ ...detalle(), filas: [{ ...fila, valoracion_residual: { deficiencia: 2, exposicion: 1, consecuencia: 10 } }] });
    mock.guardarFila.mockResolvedValue(undefined);
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Ruido de la prensa" }));
    expect(await screen.findByRole("region", { name: "Riesgo residual" })).toBeTruthy();
    expect(screen.getByText(/Residual, nivel IV/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(mock.guardarFila).toHaveBeenCalled());
    const cuerpo = mock.guardarFila.mock.calls[0][3];
    expect(cuerpo.valoracion).toEqual(fila.valoracion);
    expect(cuerpo.valoracion_residual).toEqual({ deficiencia: 2, exposicion: 1, consecuencia: 10 });
  });

  it("los cargos expuestos se eligen de los de la empresa y viajan como identificadores", async () => {
    const base = portada();
    mock.obtenerPortada.mockResolvedValue({ ...base, referencias: { ...base.referencias, cargos: [{ id: 7, nombre: "Operario" }, { id: 8, nombre: "Soldador" }] } });
    mock.guardarFila.mockResolvedValue(undefined);
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Ruido de la prensa" }));
    fireEvent.click(await screen.findByRole("checkbox", { name: /Soldador/ }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(mock.guardarFila).toHaveBeenCalled());
    expect(mock.guardarFila.mock.calls[0][3].cargos).toEqual([8]);
  });

  it("la tabla muestra los cargos elegidos y, si no hay, el grupo escrito", async () => {
    const base = portada();
    mock.obtenerPortada.mockResolvedValue({ ...base, referencias: { ...base.referencias, cargos: [{ id: 7, nombre: "Operario" }] } });
    mock.obtenerMatriz.mockResolvedValue({ ...detalle(), filas: [{ ...fila, cargos: [7] }, { ...fila, id: "f2", linaje_id: "l2", cargos: [], datos: { ...fila.datos, descripcion: "Otro", grupo: "Visitantes" } }] });
    abrir();
    expect(await screen.findByText("Operario")).toBeTruthy();
    expect(screen.getByText("Visitantes")).toBeTruthy();
  });
});
