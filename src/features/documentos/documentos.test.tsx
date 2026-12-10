import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as servicio from "@/services/documentosService";

import DocumentoPage from "./DocumentoPage";
import DocumentosPage from "./DocumentosPage";

vi.mock("@/services/documentosService", () => ({
  listarSiglas: vi.fn(),
  obtenerPermisosDocumentos: vi.fn(),
  obtenerFlujo: vi.fn(),
  enviarDocumento: vi.fn(),
  pedirCodigoFirma: vi.fn(),
  decidirDocumento: vi.fn(),
  crearNuevaVersion: vi.fn(),
  listarDocumentos: vi.fn(),
  obtenerEsquema: vi.fn(),
  obtenerPlantilla: vi.fn(),
  siguienteCodigo: vi.fn(),
  crearDocumento: vi.fn(),
  obtenerDocumento: vi.fn(),
  datosAutomaticos: vi.fn(),
  guardarBorrador: vi.fn(),
}));
vi.mock("@/services/estructuraService", () => ({ listarCentros: vi.fn(), listarProcesos: vi.fn() }));

// El editor mide el texto y jsdom no sabe medir.
const sinMedidas = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
Range.prototype.getClientRects = sinMedidas;
Range.prototype.getBoundingClientRect = () => new DOMRect();

const mock = vi.mocked(servicio);
const sigla = (valor_id: string, clase: "sistema" | "tipo", etiqueta: string, codigo: string, s = codigo) => ({ valor_id, clase, codigo, etiqueta, sigla: s, personalizada: false });

const abrir = (ruta: string) => {
  const enrutador = createMemoryRouter(
    [
      { path: "/docs", element: <DocumentosPage base="/docs" sistemaSugerido="SST" /> },
      { path: "/docs/:documentoId", element: <DocumentoPage base="/docs" /> },
    ],
    { initialEntries: [ruta] },
  );
  render(<RouterProvider router={enrutador} />);
  return enrutador;
};

const DOC = {
  id: "d1",
  codigo: "SST-PR-001",
  codigo_propio: false,
  empresa_nombre: "Empresa de prueba",
  sistema_etiqueta: "Seguridad y salud",
  tipo_etiqueta: "Procedimiento",
  clasificacion_etiqueta: "Interno",
  proceso_id: null,
  centro_trabajo_id: null,
  actual: {
    numero: 1,
    estado: "borrador" as const,
    titulo: "Inspecciones",
    cambios: null,
    revision: 4,
    actualizado_en: "2026-12-06T10:00:00Z",
    secciones: [{ id: "s1", titulo: "Objetivo", obligatoria: true, contenido: { type: "doc", content: [{ type: "paragraph" }] } }],
  },
  versiones: [{ numero: 1, estado: "borrador" as const, titulo: "Inspecciones", cambios: null, revision: 4, actualizado_en: "2026-12-06T10:00:00Z" }],
};

describe("control documental", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // La empresa renombró la sigla y hay otros antes: se preselecciona por el código.
    mock.obtenerPermisosDocumentos.mockResolvedValue({ elaborar: true, revisar: false, aprobar: false, configurar: false });
    mock.obtenerFlujo.mockRejectedValue(new Error("sin flujo"));
    mock.listarSiglas.mockResolvedValue([
      sigla("cal", "sistema", "Calidad", "CAL"), sigla("sis", "sistema", "Seguridad y salud", "SST"),
      sigla("po", "tipo", "Política", "PO"), sigla("pr", "tipo", "Procedimiento", "PR", "PRO"),
    ]);
    mock.listarDocumentos.mockResolvedValue({ items: [], siguiente_cursor: null });
    mock.obtenerEsquema.mockResolvedValue({ piezas: [{ pieza: "sistema" }, { pieza: "tipo" }], separador: "-", digitos: 3, propio: false });
    mock.obtenerPlantilla.mockResolvedValue({ secciones: [{ id: "s1", titulo: "Objetivo", obligatoria: true }], propia: false });
    mock.siguienteCodigo.mockResolvedValue({ codigo: "SST-PR-001" });
    mock.crearDocumento.mockResolvedValue(DOC as never);
    mock.obtenerDocumento.mockResolvedValue(DOC as never);
    mock.datosAutomaticos.mockResolvedValue([{ clave: "razon_social", etiqueta: "Razón social", valor: "Empresa de prueba" }]);
  });

  it("muestra el código que tocará, crea el borrador y lo abre", async () => {
    const enrutador = abrir("/docs");
    const boton = await screen.findByRole("button", { name: /Nuevo documento/ });
    await waitFor(() => expect(boton).toBeEnabled());
    fireEvent.click(boton);
    const panel = await screen.findByRole("dialog");
    expect(await within(panel).findByText("SST-PR-001")).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "Crear borrador" })).toBeDisabled();
    fireEvent.change(within(panel).getByRole("textbox", { name: /Título/ }), { target: { value: " Inspecciones " } });
    fireEvent.click(within(panel).getByRole("button", { name: "Crear borrador" }));
    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/docs/d1"));
    expect(mock.crearDocumento).toHaveBeenCalledWith({
      titulo: "Inspecciones", sistema_valor_id: "sis", tipo_valor_id: "pr",
      proceso_id: null, centro_trabajo_id: null, codigo: null, version_inicial: null,
    });
  });

  it("a quien solo consulta no se le ofrece crear documentos", async () => {
    mock.obtenerPermisosDocumentos.mockResolvedValue({ elaborar: false, revisar: false, aprobar: false, configurar: false });
    abrir("/docs");
    await waitFor(() => expect(mock.obtenerPermisosDocumentos).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole("button", { name: /Nuevo documento/ })).not.toBeInTheDocument());
  });

  it("abrir un documento no lo guarda", async () => {
    abrir("/docs/d1");
    await screen.findByRole("textbox", { name: "Objetivo" });
    await new Promise((listo) => setTimeout(listo, 2000));
    expect(mock.guardarBorrador).not.toHaveBeenCalled();
    expect(screen.getByText("Sin cambios por guardar")).toBeInTheDocument();
  }, 8000);

  it("guarda solo con la revisión que tenía y usa la nueva la siguiente vez", async () => {
    mock.guardarBorrador.mockResolvedValue({ revision: 5, actualizado_en: "" });
    abrir("/docs/d1");
    const titulo = await screen.findByRole("textbox", { name: /Título/ });
    fireEvent.change(titulo, { target: { value: "Inspecciones de seguridad" } });
    await waitFor(() => expect(mock.guardarBorrador).toHaveBeenCalledTimes(1), { timeout: 4000 });
    expect(mock.guardarBorrador.mock.calls[0][1]).toMatchObject({ revision: 4, titulo: "Inspecciones de seguridad", cambios: null });
    expect(await screen.findByText("Borrador guardado")).toBeInTheDocument();
    fireEvent.change(titulo, { target: { value: "Otro" } });
    await waitFor(() => expect(mock.guardarBorrador).toHaveBeenCalledTimes(2), { timeout: 4000 });
    expect(mock.guardarBorrador.mock.calls[1][1]).toMatchObject({ revision: 5 });
  }, 12000);

  it("ante un cambio ajeno avisa y no vuelve a intentar", async () => {
    mock.guardarBorrador.mockRejectedValue(Object.assign(new Error("El borrador cambió."), { status: 409 }));
    abrir("/docs/d1");
    fireEvent.change(await screen.findByRole("textbox", { name: /Título/ }), { target: { value: "Mi cambio" } });
    expect(await screen.findByText("Este borrador cambió mientras lo editabas", {}, { timeout: 4000 })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cargar la versión guardada" }));
    await waitFor(() => expect(mock.obtenerDocumento).toHaveBeenCalledTimes(2));
    expect(mock.guardarBorrador).toHaveBeenCalledTimes(1);
  }, 12000);

  it("al salir guarda primero lo pendiente", async () => {
    mock.guardarBorrador.mockResolvedValue({ revision: 5, actualizado_en: "" });
    const enrutador = abrir("/docs/d1");
    fireEvent.change(await screen.findByRole("textbox", { name: /Título/ }), { target: { value: "Antes de salir" } });
    await enrutador.navigate("/docs");
    await waitFor(() => expect(enrutador.state.location.pathname).toBe("/docs"));
    expect(mock.guardarBorrador).toHaveBeenCalledOnce();
  });

  it("sin permiso de elaborar queda de solo lectura", async () => {
    mock.datosAutomaticos.mockRejectedValue(Object.assign(new Error("Sin permiso"), { status: 403 }));
    abrir("/docs/d1");
    expect((await screen.findAllByText("Sin aprobar")).length).toBeGreaterThan(0);
    expect(screen.getByText("Empresa de prueba")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("un fallo que no es de permiso se muestra, no se disfraza de solo lectura", async () => {
    mock.datosAutomaticos.mockRejectedValue(Object.assign(new Error("El servidor no respondió."), { status: 500 }));
    abrir("/docs/d1");
    expect(await screen.findByText(/El servidor no respondió/)).toBeInTheDocument();
    expect(screen.queryByText("Inspecciones")).not.toBeInTheDocument();
  });

  describe("flujo de aprobación", () => {
    const config = { requiere_revision: true, aprobacion: "interna" as const, requiere_firma: true, separar_funciones: true };
    const flujo = (estado: "borrador" | "revision" | "aprobacion" | "vigente", extra: Record<string, unknown> = {}) => ({
      estado,
      configuracion: config,
      turno: estado === "revision" ? "reviso" : estado === "aprobacion" ? "aprobo" : null,
      ultima_devolucion: null,
      pasos: [
        { paso: "elaboro", rol: "Elaboró", hecho: estado !== "borrador", nombre: estado !== "borrador" ? "Ana Autora" : null, cargo: null, metodo: "registro", en: null },
        { paso: "reviso", rol: "Revisó", hecho: estado === "aprobacion" || estado === "vigente", nombre: null, cargo: null, metodo: null, en: null },
        { paso: "aprobo", rol: "Aprobó", hecho: estado === "vigente", nombre: null, cargo: null, metodo: null, en: null },
      ],
      ...extra,
    });
    const permisos = (p: Partial<{ elaborar: boolean; revisar: boolean; aprobar: boolean }>) =>
      mock.obtenerPermisosDocumentos.mockResolvedValue({ elaborar: false, revisar: false, aprobar: false, configurar: false, ...p });

    it("quien elabora envía a revisión el borrador", async () => {
      mock.obtenerFlujo.mockResolvedValue(flujo("borrador") as never);
      mock.enviarDocumento.mockResolvedValue(flujo("revision") as never);
      abrir("/docs/d1");
      fireEvent.click(await screen.findByRole("button", { name: "Enviar a revisión" }));
      await waitFor(() => expect(mock.enviarDocumento).toHaveBeenCalledWith("d1"));
    });

    it("quien revisa pide el código, lo escribe y firma", async () => {
      permisos({ revisar: true });
      mock.obtenerDocumento.mockResolvedValue({ ...DOC, actual: { ...DOC.actual, estado: "revision" } } as never);
      mock.obtenerFlujo.mockResolvedValue(flujo("revision") as never);
      mock.pedirCodigoFirma.mockResolvedValue({ enviado_a: "an***@correo.com", minutos: 10 });
      mock.decidirDocumento.mockResolvedValue(flujo("aprobacion") as never);
      abrir("/docs/d1");
      fireEvent.click(await screen.findByRole("button", { name: "Revisar y firmar" }));
      const panel = await screen.findByRole("dialog");
      expect(within(panel).getByRole("button", { name: /Firmar versión 1/ })).toBeDisabled();
      fireEvent.click(within(panel).getByRole("checkbox", { name: /Acepto/ }));
      fireEvent.click(within(panel).getByRole("button", { name: "Enviarme el código" }));
      expect(await within(panel).findByText(/an\*\*\*@correo\.com/)).toBeInTheDocument();
      fireEvent.change(within(panel).getByLabelText(/Código de 6 dígitos/), { target: { value: "123456" } });
      fireEvent.click(within(panel).getByRole("button", { name: /Firmar versión 1/ }));
      await waitFor(() => expect(mock.decidirDocumento).toHaveBeenCalledWith("d1", { accion: "aprobar", codigo: "123456", externa: undefined }));
    });

    it("un tipo sin firma se aprueba sin código", async () => {
      permisos({ aprobar: true });
      mock.obtenerDocumento.mockResolvedValue({ ...DOC, actual: { ...DOC.actual, estado: "aprobacion" } } as never);
      mock.obtenerFlujo.mockResolvedValue(flujo("aprobacion", { configuracion: { ...config, requiere_firma: false, requiere_revision: false } }) as never);
      mock.decidirDocumento.mockResolvedValue(flujo("vigente") as never);
      abrir("/docs/d1");
      fireEvent.click(await screen.findByRole("button", { name: "Aprobar" }));
      const panel = await screen.findByRole("dialog");
      expect(within(panel).queryByRole("button", { name: "Enviarme el código" })).not.toBeInTheDocument();
      fireEvent.click(within(panel).getByRole("button", { name: /Aprobar versión 1/ }));
      await waitFor(() => expect(mock.decidirDocumento).toHaveBeenCalledWith("d1", { accion: "aprobar", codigo: undefined, externa: undefined }));
    });

    it("devolver exige un motivo de al menos diez caracteres", async () => {
      permisos({ revisar: true });
      mock.obtenerDocumento.mockResolvedValue({ ...DOC, actual: { ...DOC.actual, estado: "revision" } } as never);
      mock.obtenerFlujo.mockResolvedValue(flujo("revision") as never);
      mock.decidirDocumento.mockResolvedValue(flujo("borrador") as never);
      abrir("/docs/d1");
      fireEvent.click(await screen.findByRole("button", { name: "Devolver" }));
      const dialogo = await screen.findByRole("dialog");
      const confirmar = within(dialogo).getByRole("button", { name: "Devolver" });
      expect(confirmar).toBeDisabled();
      fireEvent.change(within(dialogo).getByLabelText(/Motivo/), { target: { value: "Falta el alcance de contratistas" } });
      fireEvent.click(confirmar);
      await waitFor(() => expect(mock.decidirDocumento).toHaveBeenCalledWith("d1", { accion: "devolver", motivo: "Falta el alcance de contratistas" }));
    });

    it("la aprobación externa pide la constancia antes de dejar firmar", async () => {
      permisos({ aprobar: true });
      mock.obtenerDocumento.mockResolvedValue({ ...DOC, actual: { ...DOC.actual, estado: "aprobacion" } } as never);
      mock.obtenerFlujo.mockResolvedValue(flujo("aprobacion", { configuracion: { ...config, aprobacion: "externa", requiere_firma: false } }) as never);
      mock.decidirDocumento.mockResolvedValue(flujo("vigente") as never);
      abrir("/docs/d1");
      fireEvent.click(await screen.findByRole("button", { name: "Aprobar" }));
      const panel = await screen.findByRole("dialog");
      const confirmar = within(panel).getByRole("button", { name: /Aprobar versión 1/ });
      expect(confirmar).toBeDisabled();
      fireEvent.change(within(panel).getByLabelText(/Entidad que aprobó/), { target: { value: "ARL" } });
      fireEvent.change(within(panel).getByLabelText(/Persona que aprobó/), { target: { value: "Ana Ruiz" } });
      fireEvent.change(within(panel).getByLabelText(/Referencia/), { target: { value: "Acta 12" } });
      fireEvent.click(confirmar);
      await waitFor(() => expect(mock.decidirDocumento).toHaveBeenCalledWith("d1", { accion: "aprobar", codigo: undefined, externa: { entidad: "ARL", nombre: "Ana Ruiz", referencia: "Acta 12" } }));
    });

    it("un documento vigente ofrece una versión nueva a quien elabora, y no al lector", async () => {
      mock.obtenerDocumento.mockResolvedValue({ ...DOC, actual: { ...DOC.actual, estado: "vigente" } } as never);
      mock.obtenerFlujo.mockResolvedValue(flujo("vigente") as never);
      mock.crearNuevaVersion.mockResolvedValue({ numero: 2 });
      abrir("/docs/d1");
      fireEvent.click(await screen.findByRole("button", { name: "Crear una versión nueva" }));
      const dialogo = await screen.findByRole("dialog");
      fireEvent.change(within(dialogo).getByLabelText(/Qué cambia/), { target: { value: "Se actualiza el alcance" } });
      fireEvent.click(within(dialogo).getByRole("button", { name: "Crear versión" }));
      await waitFor(() => expect(mock.crearNuevaVersion).toHaveBeenCalledWith("d1", "Se actualiza el alcance"));
    });

    it("quien solo lee no ve acciones de flujo", async () => {
      permisos({});
      mock.datosAutomaticos.mockRejectedValue(Object.assign(new Error("Sin permiso"), { status: 403 }));
      mock.obtenerDocumento.mockResolvedValue({ ...DOC, actual: { ...DOC.actual, estado: "vigente" } } as never);
      mock.obtenerFlujo.mockResolvedValue(flujo("vigente") as never);
      abrir("/docs/d1");
      await screen.findByText("Revisión y aprobación");
      expect(screen.queryByRole("button", { name: /versión nueva|Enviar|Aprobar|Revisar|Devolver/ })).not.toBeInTheDocument();
    });
  });
});
