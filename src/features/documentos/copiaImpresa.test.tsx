import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import VerificarCopiaPage from "@/pages/participacion/VerificarCopiaPage";
import * as participacion from "@/services/participacionService";

import CopiaImpresaPage from "./CopiaImpresaPage";

const servicio = vi.hoisted(() => ({
  obtenerDocumento: vi.fn(),
  obtenerVerificacion: vi.fn(),
  datosAutomaticos: vi.fn(),
}));
vi.mock("@/services/documentosService", () => servicio);
vi.mock("@/services/participacionService", () => ({ verificarCopiaDocumento: vi.fn() }));

const sinMedidas = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
Range.prototype.getClientRects = sinMedidas;
Range.prototype.getBoundingClientRect = () => new DOMRect();

const doc = {
  id: "d1", codigo: "SST-PR-001", empresa_nombre: "Empresa de prueba",
  actual: {
    numero: 2, estado: "vigente", titulo: "Inspecciones", cambios: null, revision: 1, actualizado_en: "2026-12-01T10:00:00Z",
    secciones: [{ id: "s1", titulo: "Objetivo", obligatoria: true, contenido: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Inspeccionar." }] }] } }],
  },
  versiones: [],
};
const ver = {
  codigo: "abcdefghijklmnop", ruta: "/d/verificar/abcdefghijklmnop", url: "https://abril360.example/d/verificar/abcdefghijklmnop",
  qr: "data:image/svg+xml;base64,AAAA", documento: "SST-PR-001", titulo: "Inspecciones", numero: 2, estado: "vigente",
};

describe("copia impresa", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    servicio.obtenerDocumento.mockResolvedValue(doc);
    servicio.obtenerVerificacion.mockResolvedValue(ver);
    servicio.datosAutomaticos.mockResolvedValue([]);
  });

  it("la hoja siempre dice copia no controlada, lleva el QR y el enlace de verificación", async () => {
    render(
      <MemoryRouter initialEntries={["/docs/d1/imprimir?numero=2"]}>
        <Routes><Route path="/docs/:documentoId/imprimir" element={<CopiaImpresaPage base="/docs" />} /></Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByRole("img", { name: /Código QR para verificar la copia SST-PR-001 versión 2/ })).toHaveAttribute("src", ver.qr);
    expect(screen.getAllByText(/copia no controlada/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(ver.url)).toBeInTheDocument();
    expect(screen.getByText("Inspeccionar.")).toBeInTheDocument();
    expect(servicio.obtenerDocumento).toHaveBeenCalledWith("d1", 2);
  });
});

describe("verificar una copia", () => {
  const pagina = () =>
    render(
      <MemoryRouter initialEntries={["/d/verificar/abcdefghijklmnop"]}>
        <Routes><Route path="/d/verificar/:codigo" element={<VerificarCopiaPage />} /></Routes>
      </MemoryRouter>,
    );
  const verificar = vi.mocked(participacion.verificarCopiaDocumento);
  beforeEach(() => {
    verificar.mockReset();
  });

  it("dice que está vigente", async () => {
    verificar.mockResolvedValue({ documento: "SST-PR-001", titulo: "Inspecciones", numero: 2, estado: "vigente", vigente_numero: 2 });
    pagina();
    expect(await screen.findByText("Esta copia está vigente")).toBeInTheDocument();
  });

  it("si es obsoleta dice cuál es la vigente", async () => {
    verificar.mockResolvedValue({ documento: "SST-PR-001", titulo: "Inspecciones", numero: 1, estado: "obsoleto", vigente_numero: 2 });
    pagina();
    expect(await screen.findByText("Esta copia está obsoleta")).toBeInTheDocument();
    expect(screen.getByText(/La versión vigente es la 2/)).toBeInTheDocument();
  });

  it("un código que no existe no revela nada más", async () => {
    const noExiste = Object.assign(new Error("No encontrada"), { status: 404, motivo: "desconocido" });
    verificar.mockRejectedValue(noExiste);
    pagina();
    expect(await screen.findByText("No encontramos esta copia")).toBeInTheDocument();
  });

  it("consulta una sola vez por código", async () => {
    verificar.mockResolvedValue({ documento: "A", titulo: "B", numero: 1, estado: "vigente", vigente_numero: 1 });
    pagina();
    await waitFor(() => expect(verificar).toHaveBeenCalledTimes(1));
  });
});
