import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as estructuraServicio from "@/services/estructuraService";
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
  obtenerCatalogos: vi.fn(),
  registrarValor: vi.fn(),
}));

vi.mock("@/services/estructuraService", () => ({
  guardarProceso: vi.fn(),
  guardarCentro: vi.fn(),
  guardarMaestra: vi.fn(),
  listarValores: vi.fn(),
}));

const mock = vi.mocked(servicio);
const estructura = vi.mocked(estructuraServicio);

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
const abrir = (vista = "matriz", accionesEn?: string) =>
  render(
    <RouterProvider
      router={createMemoryRouter([{ path: "/", element: <MatrizPage base="/api/m" antetitulo="Sistema" accionesEn={accionesEn} /> }], { initialEntries: [`/?vista=${vista}`] })}
    />,
  );

describe("matriz valorada", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mock.obtenerPortada.mockResolvedValue(portada());
    mock.obtenerMatriz.mockResolvedValue(detalle());
    mock.obtenerHistoria.mockResolvedValue([]);
    mock.obtenerCatalogos.mockResolvedValue({});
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

  it("desde un control vigente se puede abrir su acción de mejora", async () => {
    mock.obtenerMatriz.mockResolvedValue(detalle({ estado: "vigente" }));
    abrir("matriz", "/sgsst/acciones");
    fireEvent.click(await screen.findByRole("button", { name: "Ruido de la prensa" }));
    const enlace = await screen.findByRole("link", { name: "Abrir acción" });
    expect(enlace.getAttribute("href")).toMatch(/^\/sgsst\/acciones\?origen=control_[a-z0-9_]+&id=x1$/);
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
    fireEvent.click(await screen.findByRole("combobox", { name: "Cargos expuestos" }));
    fireEvent.click(screen.getByRole("option", { name: "Soldador" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(mock.guardarFila).toHaveBeenCalled());
    expect(mock.guardarFila.mock.calls[0][3].cargos).toEqual([8]);
  });

  it("la tabla muestra los cargos elegidos y, si no hay, «Sin indicar»", async () => {
    const base = portada();
    mock.obtenerPortada.mockResolvedValue({ ...base, referencias: { ...base.referencias, cargos: [{ id: 7, nombre: "Operario" }] } });
    mock.obtenerMatriz.mockResolvedValue({ ...detalle(), filas: [{ ...fila, cargos: [7] }, { ...fila, id: "f2", linaje_id: "l2", cargos: [], datos: { ...fila.datos, descripcion: "Otro", grupo: "Visitantes" } }] });
    abrir();
    expect(await screen.findByText("Operario")).toBeTruthy();
    expect(screen.getByText("Sin indicar")).toBeTruthy();
  });
  describe("registro por contexto", () => {
    const conCatalogos = () => {
      const base = portada();
      mock.obtenerPortada.mockResolvedValue({
        ...base,
        definicion: {
          ...DEFINICION,
          campos: [
            { ...DEFINICION.campos[0], clase: "catalogo", grupo: "Dónde y qué se hace" },
            { ...DEFINICION.campos[1], grupo: "Peligro" },
            { ...DEFINICION.campos[2], grupo: "Peligro" },
            { ...DEFINICION.campos[3], clase: "catalogo", grupo: "Peligro" },
          ],
        },
      });
      mock.obtenerCatalogos.mockResolvedValue({ actividad: ["Prensar"], descripcion: [], control: [] });
      mock.obtenerMatriz.mockResolvedValue({ ...detalle(), filas: [] });
    };

    it("un valor que no está en la lista se registra ahí mismo y queda elegido", async () => {
      conCatalogos();
      mock.registrarValor.mockResolvedValue({ valor: "Soldar tuberías" });
      abrir();
      fireEvent.click(await screen.findByRole("button", { name: /Nueva fila/ }));
      fireEvent.click(await screen.findByRole("combobox", { name: /Actividad/ }));
      fireEvent.change(screen.getByPlaceholderText("Buscar…"), { target: { value: "Soldar tuberías" } });
      fireEvent.click(screen.getByRole("option", { name: /Registrar nuevo: actividad: «Soldar tuberías»/ }));
      fireEvent.click(await screen.findByRole("button", { name: "Registrar y elegir" }));
      await waitFor(() => expect(mock.registrarValor).toHaveBeenCalledWith("/api/m", "actividad", "Soldar tuberías"));
      expect((await screen.findByRole("combobox", { name: /Actividad/ })).textContent).toContain("Soldar tuberías");
    });

    it("un proceso que no existe se registra desde el mismo modal y queda elegido", async () => {
      conCatalogos();
      estructura.listarValores.mockResolvedValue([{ id: "t1", codigo: "MISIONAL", etiqueta: "Misional", orden: 1, vigente_desde: "2026-01-01", vigente_hasta: null, propio: false, vigente: true }]);
      estructura.guardarProceso.mockResolvedValue({ id: "p9", nombre: "Mantenimiento" } as never);
      abrir();
      fireEvent.click(await screen.findByRole("button", { name: /Nueva fila/ }));
      fireEvent.click(await screen.findByRole("combobox", { name: /^Proceso/ }));
      fireEvent.change(screen.getByPlaceholderText("Buscar…"), { target: { value: "Mantenimiento" } });
      fireEvent.click(screen.getByRole("option", { name: /Registrar nuevo: proceso: «Mantenimiento»/ }));
      await screen.findByDisplayValue("Mantenimiento");
      fireEvent.click(await screen.findByRole("button", { name: "Registrar y elegir" }));
      await waitFor(() => expect(estructura.guardarProceso).toHaveBeenCalledWith(null, expect.objectContaining({ nombre: "Mantenimiento", tipo_valor_id: "t1", padre_id: null })));
      // Se vuelve a pedir la portada para que la lista incluya el proceso nuevo.
      await waitFor(() => expect(mock.obtenerPortada.mock.calls.length).toBeGreaterThan(1));
    });

    it("si la matriz exige cargos, falta mientras no se elija uno", async () => {
      conCatalogos();
      const base = portada();
      mock.obtenerPortada.mockResolvedValue({ ...base, definicion: { ...DEFINICION, exige_cargos: true }, referencias: { ...base.referencias, cargos: [{ id: 7, nombre: "Operario" }] } });
      abrir();
      fireEvent.click(await screen.findByRole("button", { name: /Nueva fila/ }));
      await screen.findByText(/Falta para guardar:/);
      expect(document.body.textContent).toMatch(/Falta para guardar:.*Cargos expuestos/);
    });

    it("con el botón deshabilitado dice qué falta", async () => {
      conCatalogos();
      abrir();
      fireEvent.click(await screen.findByRole("button", { name: /Nueva fila/ }));
      await screen.findByText(/Falta para guardar:/);
      const texto = document.body.textContent ?? "";
      expect(texto).toContain("Falta para guardar:");
      expect(texto).toMatch(/Falta para guardar:.*Proceso.*Actividad/);
    });

    it("guardar y agregar otro conserva el contexto y vacía el peligro", async () => {
      conCatalogos();
      mock.guardarFila.mockResolvedValue(undefined);
      abrir();
      fireEvent.click(await screen.findByRole("button", { name: /Nueva fila/ }));
      fireEvent.click(await screen.findByRole("combobox", { name: /Actividad/ }));
      fireEvent.click(screen.getByRole("option", { name: "Prensar" }));
      fireEvent.change(screen.getByLabelText(/Clasificación/), { target: { value: "Físico" } });
      fireEvent.change(screen.getByLabelText(/^Tipo/), { target: { value: "Ruido" } });
      fireEvent.click(screen.getByRole("combobox", { name: /Centro de trabajo/ }));
      fireEvent.click(screen.getByRole("option", { name: "Planta" }));
      fireEvent.click(screen.getByRole("combobox", { name: /^Proceso/ }));
      fireEvent.click(screen.getByRole("option", { name: "Producción" }));
      fireEvent.click(screen.getByRole("combobox", { name: /Qué puede pasar/ }));
      fireEvent.change(screen.getByPlaceholderText("Buscar…"), { target: { value: "Ruido continuo" } });
      mock.registrarValor.mockResolvedValue({ valor: "Ruido continuo" });
      fireEvent.click(screen.getByRole("option", { name: /Registrar nuevo/ }));
      fireEvent.click(await screen.findByRole("button", { name: "Registrar y elegir" }));
      await waitFor(() => expect(screen.getByRole("button", { name: /Guardar y agregar otro/ }).hasAttribute("disabled")).toBe(false));
      fireEvent.click(screen.getByRole("button", { name: /Guardar y agregar otro/ }));
      await waitFor(() => expect(mock.guardarFila).toHaveBeenCalledTimes(1));
      // El panel sigue abierto, con la actividad y sin el peligro anterior.
      expect((await screen.findByRole("combobox", { name: /Actividad/ })).textContent).toContain("Prensar");
      expect(screen.getByRole("combobox", { name: /Qué puede pasar/ }).textContent).not.toContain("Ruido continuo");
    });
  });

  it("la matriz se lee agrupada por proceso y contexto, y también en lista", async () => {
    const base = portada();
    mock.obtenerPortada.mockResolvedValue({ ...base, definicion: { ...DEFINICION, campos: DEFINICION.campos.map((c, i) => (i === 0 ? { ...c, clase: "catalogo" as const, grupo: "Dónde" } : c)) } });
    abrir();
    expect(await screen.findByRole("region", { name: "Prensar" })).toBeTruthy();
    expect(screen.getAllByText("Producción").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Lista" }));
    await waitFor(() => expect(screen.queryByRole("region", { name: "Prensar" })).toBeNull());
    expect(screen.getByText("Ruido de la prensa")).toBeTruthy();
  });
});
