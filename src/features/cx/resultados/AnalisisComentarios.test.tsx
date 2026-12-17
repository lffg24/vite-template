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
  expect(await screen.findByText("Modo de prueba")).toBeInTheDocument();
  expect(screen.queryByText("Análisis automático")).toBeNull();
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
  expect(await screen.findByText("Resultados parciales")).toBeInTheDocument();
  expect(screen.queryByText("Análisis automático no disponible")).toBeNull();
  fireEvent.click(screen.getByText("Base y alcance del análisis"));
  expect(screen.getByText(/no necesitas configurar ni clasificar/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /procesar|activar|clasificar/i })).toBeNull();
  expect(obtenerAnaliticaComentarios).toHaveBeenCalledTimes(2);
});

it("el contador sin análisis no promete que existan trabajos en cola y la prueba no aparece como aviso de producción", async () => {
  vi.mocked(obtenerAnaliticaComentarios).mockResolvedValue({ ...datos, pendientes: 9 });
  render(<AnalisisComentarios filtros={{}} actualizacion={0} alElegirTema={vi.fn()} />);
  expect(await screen.findByText("9 comentarios sin análisis")).toBeInTheDocument();
  expect(screen.queryByText("9 pendientes de análisis")).toBeNull();
  expect(screen.queryByText("Piloto con datos sintéticos")).toBeNull();
  expect(screen.getByText("Modo de prueba")).toBeInTheDocument();
});

it("identifica resultados sintéticos por su procedencia y no por el modo vigente", async () => {
  vi.mocked(obtenerAnaliticaComentarios).mockResolvedValue({ ...datos, modo: "PAID_STANDARD", analizados_sinteticos: 5 });
  render(<AnalisisComentarios filtros={{}} actualizacion={0} alElegirTema={vi.fn()} />);
  expect(await screen.findByText("5 análisis de prueba")).toBeInTheDocument();
  expect(screen.queryByText("Modo de prueba")).toBeNull();
  fireEvent.click(screen.getByText("Base y alcance del análisis"));
  expect(screen.getByText(/no representan opiniones reales/)).toBeInTheDocument();
});

it("las vistas muestran aspectos con base real y propuestas con evidencia sin volver a consultar", async () => {
  vi.mocked(obtenerAnaliticaComentarios).mockResolvedValue({ ...datos,
    aspectos: [{ id: "t1", nombre: "Atención", n_comentarios: 5, n_valoraciones: 6,
      tonos: [{ tono: "POSITIVO", n: 4, porcentaje: 66.67 }, { tono: "NEGATIVO", n: 2, porcentaje: 33.33 }] }],
    propuestas_total: 2, propuestas_recientes: [{ comentario_id: "c1", envio_id: "e1", numero: 1, enviado_en: "2026-12-17T12:00:00Z",
      propuesta: "Evaluar capacidad de atención", evidencia: "Más personal" }],
  });
  const abrir = vi.fn(), elegir = vi.fn();
  render(<AnalisisComentarios filtros={{}} actualizacion={0} alElegirTema={elegir} alAbrirAnalisis={abrir} />);
  await screen.findByText("Qué dicen los comentarios");
  fireEvent.click(screen.getByRole("tab", { name: "Aspectos (ABSA)" }));
  expect(screen.getByText("5 comentarios · 6 valoraciones · mínimo 5 comentarios")).toBeInTheDocument();
  expect(screen.getByLabelText("Valoraciones de Atención")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Ver evidencia de Atención" }));
  expect(elegir).toHaveBeenCalledWith("t1", "Atención");
  fireEvent.click(screen.getByRole("tab", { name: "Oportunidades" }));
  expect(screen.queryByLabelText("Valoraciones de Atención")).toBeNull();
  expect(screen.getByText("Evaluar capacidad de atención")).toBeInTheDocument();
  expect(screen.getByText("«Más personal»")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Abrir análisis y evidencia" }));
  expect(abrir).toHaveBeenCalledWith("c1");
  expect(obtenerAnaliticaComentarios).toHaveBeenCalledTimes(1);
});

it("varias valoraciones no saltan el mínimo de comentarios y no se dibuja una distribución incompleta", async () => {
  vi.mocked(obtenerAnaliticaComentarios).mockResolvedValue({ ...datos, aspectos: [
    { id: "a", nombre: "Sin muestra", n_comentarios: 2, n_valoraciones: 8, tonos: [{ tono: "POSITIVO", n: 8, porcentaje: null }] },
    { id: "b", nombre: "Incompleto", n_comentarios: 5, n_valoraciones: 8, tonos: [{ tono: "POSITIVO", n: 3, porcentaje: 37.5 }] },
  ] });
  render(<AnalisisComentarios filtros={{}} actualizacion={0} alElegirTema={vi.fn()} />);
  await screen.findByText("Qué dicen los comentarios");
  fireEvent.click(screen.getByRole("tab", { name: "Aspectos (ABSA)" }));
  expect(screen.getByText("Sin muestra suficiente")).toBeInTheDocument();
  expect(screen.getByText("Distribución no disponible")).toBeInTheDocument();
  expect(screen.queryByLabelText("Valoraciones de Sin muestra")).toBeNull();
  expect(screen.queryByLabelText("Valoraciones de Incompleto")).toBeNull();
});

it("la selección del tono modifica la serie con porcentajes del servidor y conserva los huecos", async () => {
  vi.mocked(obtenerAnaliticaComentarios).mockResolvedValue({ ...datos, mensual: [
    { ...datos.mensual[0], tonos: [{ tono: "POSITIVO", n: 3, porcentaje: 60 }, { tono: "NEGATIVO", n: 1, porcentaje: 20 }] },
    { mes: "2027-01", comentarios: 1, revisados: 1, negativos: 0, porcentaje_negativo: null,
      tonos: [{ tono: "POSITIVO", n: 1, porcentaje: null }] },
  ] });
  render(<AnalisisComentarios filtros={{}} actualizacion={0} alElegirTema={vi.fn()} />);
  await screen.findByText("Qué dicen los comentarios");
  fireEvent.change(screen.getByLabelText("Tono de la evolución"), { target: { value: "POSITIVO" } });
  const grafica = screen.getByLabelText("Evolución del tono positivo");
  expect(grafica).toHaveTextContent("60,0 %");
  expect(grafica).toHaveTextContent("2027-01: sin muestra suficiente, n=1");
  expect(screen.queryByLabelText("Evolución del tono negativo")).toBeNull();
});
