import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { AnalisisComentarios } from "./AnalisisComentarios";
import { obtenerAnaliticaComentarios, type AnaliticaComentarios } from "@/services/cxComentariosService";

vi.mock("@/services/cxComentariosService", async importar => ({
  ...await importar<typeof import("@/services/cxComentariosService")>(), obtenerAnaliticaComentarios: vi.fn(),
}));
beforeEach(() => vi.clearAllMocks());
const datos: AnaliticaComentarios = { metodo: "GEMINI", ia_habilitada: true, modo: "FREE_SYNTHETIC", errores: 0, agotados: 0, oportunidades: 2, recibidos: 8, elegibles: 6,
  caducados: 2, revisados: 5, pendientes: 1, cobertura: 83.33, sugerencias: 3, n_minimo: 5,
  tonos: [{ tono: "MIXTO", n: 5, porcentaje: 100 }], temas: [{ id: "t1", nombre: "Espera", n: 4, negativos: 3, porcentaje: 80 }],
  intenciones: [{ intencion: "SUGERENCIA", n: 3 }], mensual: [{ mes: "2026-12", comentarios: 6, revisados: 5, negativos: 1, porcentaje_negativo: 20 }] };

it("explicita método, bases y lleva al tema que sustenta el hallazgo", async () => {
  vi.mocked(obtenerAnaliticaComentarios).mockResolvedValue(datos);
  const elegir = vi.fn();
  render(<AnalisisComentarios filtros={{}} actualizacion={0} alElegirTema={elegir} />);
  expect(await screen.findByText("Análisis automático")).toBeInTheDocument();
  expect(screen.getByText("2 retirados por retención · 8 recibidos")).toBeInTheDocument();
  expect(screen.getByText("5 de 6 disponibles · mínimo 5")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Espera/ }));
  expect(elegir).toHaveBeenCalledWith("t1", "Espera");
});

it("no muestra gráficos inventados sin resultados automáticos", async () => {
  vi.mocked(obtenerAnaliticaComentarios).mockResolvedValue({ ...datos, revisados: 0, cobertura: null, tonos: [], temas: [], mensual: [] });
  render(<AnalisisComentarios filtros={{}} actualizacion={0} alElegirTema={vi.fn()} />);
  expect(await screen.findByText("Aún no hay comentarios analizados")).toBeInTheDocument();
  expect(screen.queryByLabelText("Distribución del tono")).toBeNull();
  expect(screen.getByText("Sin muestra suficiente")).toBeInTheDocument();
});

it("un cambio de filtros oculta el corte anterior aunque su petición termine tarde", async () => {
  let resolver: (valor: AnaliticaComentarios) => void = () => {};
  vi.mocked(obtenerAnaliticaComentarios).mockImplementationOnce(() => new Promise(r => { resolver = r; })).mockResolvedValue({ ...datos, elegibles: 0, revisados: 0 });
  const { rerender } = render(<AnalisisComentarios filtros={{}} actualizacion={0} alElegirTema={vi.fn()} />);
  rerender(<AnalisisComentarios filtros={{ encuesta_id: "otra" }} actualizacion={0} alElegirTema={vi.fn()} />);
  await screen.findByText("Aún no hay comentarios analizados");
  resolver(datos);
  await waitFor(() => expect(screen.queryByText("5 de 6 disponibles · mínimo 5")).toBeNull());
});
