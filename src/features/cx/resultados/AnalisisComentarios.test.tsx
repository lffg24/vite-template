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

it("con texto disponible y cero análisis conserva el volumen real sin inventar tonos", async () => {
  vi.mocked(obtenerAnaliticaComentarios).mockResolvedValue({ ...datos, revisados: 0, cobertura: null, tonos: [], temas: [],
    mensual: [{ mes: "2026-12", comentarios: 6, revisados: 0, negativos: 0, porcentaje_negativo: null }] });
  render(<AnalisisComentarios filtros={{}} actualizacion={0} alElegirTema={vi.fn()} />);
  expect(await screen.findByText("Aún no hay comentarios analizados")).toBeInTheDocument();
  expect(screen.getByLabelText("Comentarios disponibles por mes")).toBeInTheDocument();
  expect(screen.getByText("0 analizados de 6 disponibles")).toBeInTheDocument();
  expect(screen.queryByLabelText("Distribución del tono")).toBeNull();
  expect(screen.queryByText(/Tema recurrente:/)).toBeNull();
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

it("muestra composición y volumen sin recalcular indicadores numéricos", async () => {
  vi.mocked(obtenerAnaliticaComentarios).mockResolvedValue(datos);
  render(<AnalisisComentarios filtros={{ desde: "2026-12-01", hasta: "2026-12-17" }} actualizacion={0} alElegirTema={vi.fn()} />);
  expect(await screen.findByLabelText("Distribución del tono")).toBeInTheDocument();
  expect(screen.getByLabelText("Comentarios disponibles por mes")).toBeInTheDocument();
  expect(screen.getByText(/2026-12-01 — 2026-12-17/)).toBeInTheDocument();
  expect(screen.getByText("5 analizados de 6 disponibles")).toBeInTheDocument();
});

it("el hallazgo lleva a la evidencia y no inventa una causa", async () => {
  vi.mocked(obtenerAnaliticaComentarios).mockResolvedValue({ ...datos, temas: [{ ...datos.temas[0], n: 5, porcentaje: 100 }] });
  const elegir = vi.fn();
  render(<AnalisisComentarios filtros={{}} actualizacion={0} alElegirTema={elegir} />);
  expect(await screen.findByText("Tema recurrente: Espera")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Comprobar comentarios del tema" }));
  expect(elegir).toHaveBeenCalledWith("t1", "Espera");
  expect(screen.getByText(/No es una causa demostrada/)).toBeInTheDocument();
});

it("muestra pequeña y distribución incompleta no se convierten en porcentajes válidos", async () => {
  vi.mocked(obtenerAnaliticaComentarios).mockResolvedValue({ ...datos, revisados: 2, temas: [], tonos: [{ tono: "POSITIVO", n: 2, porcentaje: null }] });
  const { rerender } = render(<AnalisisComentarios filtros={{}} actualizacion={0} alElegirTema={vi.fn()} />);
  expect(await screen.findByText("Muestra insuficiente para interpretar el tono")).toBeInTheDocument();
  expect(screen.queryByLabelText("Distribución del tono")).toBeNull();
  expect(screen.queryByText(/Tema recurrente:/)).toBeNull();
  vi.mocked(obtenerAnaliticaComentarios).mockResolvedValue({ ...datos, tonos: [{ tono: "POSITIVO", n: 2, porcentaje: 40 }] });
  rerender(<AnalisisComentarios filtros={{}} actualizacion={1} alElegirTema={vi.fn()} />);
  expect(await screen.findByText("Composición no disponible")).toBeInTheDocument();
  expect(screen.queryByLabelText("Distribución del tono")).toBeNull();
});

it("403 no presenta cifras ni acción de reintento", async () => {
  vi.mocked(obtenerAnaliticaComentarios).mockRejectedValue({ response: { status: 403 } });
  render(<AnalisisComentarios filtros={{}} actualizacion={0} alElegirTema={vi.fn()} />);
  expect(await screen.findByText("Sin acceso al análisis de comentarios")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Reintentar consulta" })).toBeNull();
  expect(screen.queryByText("Texto disponible")).toBeNull();
});

it("el fallo temporal permite reconsultar y no le pide configurar el motor al cliente", async () => {
  vi.mocked(obtenerAnaliticaComentarios).mockRejectedValueOnce(new Error("Sin conexión"))
    .mockResolvedValue({ ...datos, ia_habilitada: false, modo: "SIN_CONFIGURAR", errores: 1 });
  render(<AnalisisComentarios filtros={{}} actualizacion={0} alElegirTema={vi.fn()} />);
  fireEvent.click(await screen.findByRole("button", { name: "Reintentar consulta" }));
  expect(await screen.findByText("Análisis automático no disponible")).toBeInTheDocument();
  expect(screen.getByText(/no necesitas configurar ni clasificar/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /procesar|activar|clasificar/i })).toBeNull();
  expect(obtenerAnaliticaComentarios).toHaveBeenCalledTimes(2);
});
