import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as servicio from "@/services/documentosService";

import DocumentoPage from "./DocumentoPage";
import DocumentosPage from "./DocumentosPage";

vi.mock("@/services/documentosService", () => ({
  listarSiglas: vi.fn(),
  obtenerPermisosDocumentos: vi.fn(),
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
    mock.obtenerPermisosDocumentos.mockResolvedValue({ elaborar: true });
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
    mock.obtenerPermisosDocumentos.mockResolvedValue({ elaborar: false });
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
});
