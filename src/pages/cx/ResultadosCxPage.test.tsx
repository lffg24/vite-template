import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { filtrosDesdeUrl } from "@/features/cx/resultados/filtros";
import { calcularHallazgos } from "@/features/cx/resultados/hallazgos";
import type { ResumenResultadosCx } from "@/types/cxResultados";

import ResultadosCxPage from "./ResultadosCxPage";
import { listarRespuestasCx } from "@/services/cxRespuestasService";
vi.mock("@/services/cxRespuestasService", () => ({ listarRespuestasCx: vi.fn(), obtenerRespuestaCx: vi.fn(), revelarContactoCx: vi.fn(), leerComentarioRespuestaCx: vi.fn() }));

const { obtenerResultadosCx } = vi.hoisted(() => ({ obtenerResultadosCx: vi.fn() }));
vi.mock("@/services/cxResultadosService", () => ({ obtenerResultadosCx }));

const nps = (valor: number | null, n: number) => ({
  tipo: "NPS_RELACIONAL" as const, valor, n,
  distribucion: { promotores: 36, pasivos: 14, detractores: 20 },
  histograma: Object.fromEntries(Array.from({ length: 11 }, (_, i) => [String(i), i === 9 ? n : 0])),
});

const resumen: ResumenResultadosCx = {
  total_envios: 70, contactos: 23, periodo: { desde: "2026-09-26", hasta: "2026-11-24" }, n_minimo: 5,
  indicador_principal: nps(22.86, 70), indicadores: [nps(22.86, 70)], comparacion: null,
  factores: [{ id: "f1", nombre: "Limpieza", media: 3.57, n: 35, distribucion: { "1": 5, "2": 4, "3": 3, "4": 12, "5": 11 } }],
  palancas: [{ id: "f1", nombre: "Limpieza", promotores: { media: 4.42, n: 18 }, pasivos: { media: 4.17, n: 7 }, detractores: { media: 1.6, n: 10 }, brecha: 2.82 }],
  mensual: [
    { mes: "2026-10", indicador: nps(17.14, 35) },
    { mes: "2026-11", indicador: nps(43.33, 30) },
  ],
  desglose: {
    sede: [
      { id: "s1", nombre: "Terminal de carga", n_envios: 20, indicador: nps(15, 20) },
      { id: "s2", nombre: "Terminal de pasajeros", n_envios: 50, indicador: nps(26, 50) },
    ],
    servicio: [], punto: [], campana: [], encuesta: [],
  },
  trazas: [{ campana_id: "c1", campana: "Muelle 3", estado: "ACTIVA", encuesta: "Carga", version: 1, n: 19, contactos: 0, primera_fecha: "2026-09-26T12:00:00Z", ultima_fecha: "2026-11-23T12:00:00Z" }],
  opciones: { encuesta: [], campana: [["c1", "Muelle 3"]], sede: [["s1", "Terminal de carga"], ["s2", "Terminal de pasajeros"]], servicio: [], punto: [] },
};

const montar = (ruta = "/cx/resultados") =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <ResultadosCxPage />
    </MemoryRouter>,
  );

describe("ResultadosCxPage", () => {
  beforeEach(() => {
    obtenerResultadosCx.mockReset();
    obtenerResultadosCx.mockResolvedValue(resumen);
  });

  it("abre en el resumen con las cifras de control y sin promediar factores", async () => {
    montar();
    expect(await screen.findByText("+22,86")).toBeInTheDocument();
    expect(screen.getByText("36 de 70 · puntúan 9 y 10")).toBeInTheDocument();
    expect(screen.getByText("20 de 70 · puntúan 0 a 6")).toBeInTheDocument();
    expect(screen.queryByText(/Media de factores/)).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Resumen/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getAllByRole("button", { name: "Ver la evidencia" })).toHaveLength(3);
  });

  it("Actualizar vuelve a consultar las respuestas recibidas", async () => {
    const fila = { id: "uno", encuesta_id: "q", campana_id: "c", encuesta: "Encuesta inicial", campana: "Campaña", version: 1,
      enviado_en: "2026-12-11T13:00:00Z", tiene_contacto: false, tiene_comentario: false };
    vi.mocked(listarRespuestasCx).mockResolvedValueOnce({ items: [fila], siguiente_cursor: null })
      .mockResolvedValue({ items: [fila, { ...fila, id: "dos", encuesta: "Respuesta nueva" }], siguiente_cursor: null });
    montar("/cx/resultados?vista=respuestas");
    expect(await screen.findByText("Encuesta inicial")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Actualizar" }));
    expect(await screen.findByText("Respuesta nueva")).toBeVisible();
    expect(listarRespuestasCx).toHaveBeenCalledTimes(2);
  });

  it("lleva del resumen a los factores del grupo que se pulsa", async () => {
    montar();
    fireEvent.click(await screen.findByRole("button", { name: /Detractores \(0–6\)/ }));
    expect(screen.getByRole("tab", { name: /Factores/ })).toHaveAttribute("aria-selected", "true");
    const grupos = screen.getByRole("group", { name: "Mostrar grupo NPS" });
    expect(within(grupos).getByRole("button", { name: "Detractores" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(within(grupos).getByRole("button", { name: "Todos" }));
    expect(screen.getByText("Brecha 2,82 puntos")).toBeInTheDocument();
  });

  it("filtra desde la comparación y deja quitar la ficha", async () => {
    montar("/cx/resultados?vista=comparativos");
    fireEvent.click(await screen.findByRole("button", { name: /Terminal de carga/ }));
    await waitFor(() => expect(obtenerResultadosCx).toHaveBeenLastCalledWith({ n_minimo: 5, sede_id: "s1" }, expect.anything()));
    fireEvent.click(await screen.findByRole("button", { name: "Quitar filtro Sede: Terminal de carga" }));
    await waitFor(() => expect(obtenerResultadosCx).toHaveBeenLastCalledWith({ n_minimo: 5 }, expect.anything()));
  });

  it("compara dos segmentos con los mismos filtros", async () => {
    montar("/cx/resultados?vista=comparativos&a=s1&b=s2&indicador=NPS_RELACIONAL");
    await waitFor(() => expect(obtenerResultadosCx).toHaveBeenCalledTimes(3));
    expect(obtenerResultadosCx).toHaveBeenCalledWith({ n_minimo: 5, tipo_indicador: "NPS_RELACIONAL", sede_id: "s1" }, expect.anything());
    expect(obtenerResultadosCx).toHaveBeenCalledWith({ n_minimo: 5, tipo_indicador: "NPS_RELACIONAL", sede_id: "s2" }, expect.anything());
  });

  it("deja trazabilidad, privacidad y método a un paso", async () => {
    montar("/cx/resultados?vista=datos");
    const tabla = await screen.findByRole("table", { name: "Trazabilidad por campaña" });
    expect(within(tabla).getByText("Muelle 3")).toBeInTheDocument();
    expect(screen.getByText(/23 respuestas dejaron datos de contacto/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Método" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("nombre, correo y teléfono no se consultan aquí");
  });

  it("dice que la muestra no alcanza en vez de inventar una cifra", async () => {
    obtenerResultadosCx.mockResolvedValue({ ...resumen, n_minimo: 100, indicador_principal: nps(null, 70) });
    montar("/cx/resultados?n=100");
    expect(await screen.findByText("Muestra insuficiente: n=70, mínimo 100")).toBeInTheDocument();
    expect(screen.queryByText("+22,86")).not.toBeInTheDocument();
  });

  it("distingue falta de permiso de un fallo, y no muestra cifras", async () => {
    obtenerResultadosCx.mockRejectedValue(Object.assign(new Error("El usuario no tiene permiso."), { estado: 403 }));
    montar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Sin permiso para ver resultados");
    expect(screen.queryByRole("button", { name: "Reintentar" })).not.toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });

  it("un fallo al cambiar de filtro no deja las cifras del filtro anterior", async () => {
    montar("/cx/resultados?vista=comparativos");
    await screen.findByRole("button", { name: /Terminal de carga/ });
    obtenerResultadosCx.mockRejectedValue(new Error("Se cayó"));
    fireEvent.click(screen.getByRole("button", { name: /Terminal de carga/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudieron cargar los resultados");
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });

  it("separa «no hay nada» de «el filtro no encaja»", async () => {
    const vacio = { ...resumen, total_envios: 0 };
    obtenerResultadosCx.mockResolvedValue(vacio);
    const primera = montar();
    expect(await screen.findByText("Aún no hay respuestas")).toBeInTheDocument();
    primera.unmount();
    montar("/cx/resultados?sede_id=s1");
    expect(await screen.findByRole("button", { name: "Quitar los filtros" })).toBeInTheDocument();
  });
});

describe("lógica de la pantalla de resultados", () => {
  it("convierte el período de la URL en fechas inclusivas", () => {
    const hoy = new Date(2026, 11, 5, 12);
    expect(filtrosDesdeUrl(new URLSearchParams("periodo=30"), hoy)).toEqual({ n_minimo: 5, desde: "2026-11-06", hasta: "2026-12-05" });
    expect(filtrosDesdeUrl(new URLSearchParams(""), hoy)).toEqual({ n_minimo: 5 });
    // Fechas sueltas sin «rango» no recortan, y una muestra imposible se ignora.
    expect(filtrosDesdeUrl(new URLSearchParams("desde=2026-01-01&n=0"), hoy)).toEqual({ n_minimo: 5 });
  });

  it("no produce hallazgos sin evidencia suficiente", () => {
    expect(calcularHallazgos(resumen).map((h) => h.clave)).toEqual(["brecha", "segmento", "tendencia"]);
    const sinBase: ResumenResultadosCx = {
      ...resumen,
      indicador_principal: nps(null, 3),
      palancas: [{ ...resumen.palancas[0], brecha: null }],
      mensual: [{ mes: "2026-11", indicador: nps(43.33, 30) }],
    };
    expect(calcularHallazgos(sinBase)).toEqual([]);
  });
});
