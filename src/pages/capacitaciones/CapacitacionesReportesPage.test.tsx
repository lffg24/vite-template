import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";

import CapacitacionesReportesPage from "./CapacitacionesReportesPage";
import { descargarInformePdf } from "@/features/capacitaciones/reportes/informePdf";
import { descargarReporteExcel, obtenerReporte, obtenerResultados } from "@/services/capacitacionesReportesService";
import type {
  CuentasReporte, GrupoReporte, ReporteCapacitacion, ResultadoEvaluacion,
} from "@/types/capacitacionesReportes";

const toast = vi.fn();
vi.mock("@/services/capacitacionesReportesService", () => ({
  obtenerReporte: vi.fn(), obtenerResultados: vi.fn(), descargarReporteExcel: vi.fn(),
}));
vi.mock("@/features/capacitaciones/reportes/informePdf", () => ({ descargarInformePdf: vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }));

function cuentas(completadas: number, pendientes: number, porEnlace = 0): CuentasReporte {
  const convocatorias = completadas + pendientes;
  return {
    total: convocatorias + porEnlace, convocatorias, completadas,
    cumplimiento: convocatorias ? Math.round((completadas * 1000) / convocatorias) / 10 : null,
    por_enlace: porEnlace, por_enlace_terminaron: 0,
    situaciones: { COMPLETADO: completadas, EN_CURSO: porEnlace, SIN_EMPEZAR: pendientes, INVITACION_VENCIDA: 0, CONSTANCIA_ANULADA: 0 },
  };
}
const grupo = (id: string, nombre: string, c: CuentasReporte): GrupoReporte => ({ id, nombre, ...c });

function reporte(over: Partial<ReporteCapacitacion> = {}): ReporteCapacitacion {
  const medidas = {
    respondidas: 6, estados: { APROBADA: 3, PUEDE_REINTENTAR: 2, REPROBADA: 1 },
    aprobacion: 50, aprobacion_primer_intento: 33.3, nota_promedio: 71.5,
  };
  return {
    empresa: "Demo SAS",
    generado_en: "2026-12-23T15:00:00Z",
    periodo: { desde: null, hasta: null },
    personas: 9,
    cumplimiento: {
      ...cuentas(6, 4),
      mensual: [{ mes: "2026-11", ...cuentas(6, 4) }],
      por_curso: [grupo("c-alturas", "Alturas", cuentas(1, 3)), grupo("c-sst", "Inducción", cuentas(5, 1))],
      por_cargo: [grupo("operario", "Operario", cuentas(6, 4))],
      por_area: [grupo("bodega", "Bodega", cuentas(6, 4))],
      por_sede: [grupo("(sin sede)", "(sin sede)", cuentas(6, 4))],
    },
    evaluaciones: {
      ...medidas,
      por_evaluacion: [{ id: "l1", curso_id: "c-alturas", curso: "Alturas", evaluacion: "Final", ...medidas }],
      preguntas: [
        { id: "p1", curso_id: "c-alturas", curso: "Alturas", evaluacion: "Final", enunciado: "¿Qué arnés se usa?", respuestas: 6, fallos: 4, porcentaje_fallo: 66.7 },
        { id: "p2", curso_id: "c-alturas", curso: "Alturas", evaluacion: "Final", enunciado: "¿Quién autoriza?", respuestas: 2, fallos: 1, porcentaje_fallo: null },
      ],
      preguntas_total: 2,
      minimo_respuestas_pregunta: 5,
    },
    opciones: { curso: [{ id: "c-alturas", nombre: "Alturas" }, { id: "c-sst", nombre: "Inducción" }], cargo: [{ id: "operario", nombre: "Operario" }], area: [{ id: "bodega", nombre: "Bodega" }], sede: [{ id: "(sin sede)", nombre: "(sin sede)" }] },
    ...over,
  };
}

const persona: ResultadoEvaluacion = {
  participante_id: "p", nombres: "Ana", apellidos: "Ruiz", tipo_documento: "CC", numero_documento: "10",
  cargo: "Operario", curso_id: "c-alturas", curso: "Alturas", leccion_id: "l1", evaluacion: "Final",
  mejor_puntaje: 40, nota_minima: 70, intentos: 2, intentos_max: 2, estado: "REPROBADA", ultimo_intento: "2026-11-02T10:00:00Z",
};

let busqueda = "";
function Ubicacion() {
  busqueda = useLocation().search;
  return null;
}
const montar = (ruta = "") =>
  render(<MemoryRouter initialEntries={[`/capacitaciones/reportes${ruta}`]}><CapacitacionesReportesPage /><Ubicacion /></MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(obtenerReporte).mockResolvedValue(reporte());
  vi.mocked(obtenerResultados).mockResolvedValue({ filas: [persona], total: 60, pagina: 1, por_pagina: 25 });
});

describe("Reportes de capacitación", () => {
  it("dice el cumplimiento con la cuenta que lo sostiene", async () => {
    montar();
    expect(await screen.findByText("6 de 10 convocatorias")).toBeInTheDocument();
    expect(screen.getAllByText("60,0 %").length).toBeGreaterThan(0);
  });

  it("sin lista de convocados dice «Sin datos» y no 0 %", async () => {
    const solo = cuentas(0, 0, 4);
    vi.mocked(obtenerReporte).mockResolvedValue(reporte({ cumplimiento: { ...solo, mensual: [], por_curso: [], por_cargo: [], por_area: [], por_sede: [] } }));
    montar();
    expect(await screen.findByText(/Sin lista de convocados · por enlace: 0 de 4/)).toBeInTheDocument();
    expect(screen.getByText("Sin datos")).toBeInTheDocument();
    expect(screen.queryByText("0,0 %")).not.toBeInTheDocument();
  });

  it("el hallazgo de reprobadas lleva a la lista ya filtrada", async () => {
    montar();
    fireEvent.click(await screen.findByRole("button", { name: /Ver quiénes/ }));
    expect(await screen.findByText("Ruiz, Ana")).toBeInTheDocument();
    expect(obtenerResultados).toHaveBeenLastCalledWith({}, { estado: "REPROBADA", pagina: 1, por_pagina: 4 });
  });

  it("los filtros van a la URL, al servidor y al Excel por igual", async () => {
    montar("?vista=personas&pagina=3");
    fireEvent.change(await screen.findByLabelText("Curso"), { target: { value: "c-alturas" } });
    await waitFor(() => expect(obtenerReporte).toHaveBeenLastCalledWith({ curso_id: "c-alturas" }));
    expect(busqueda).not.toContain("pagina");
    fireEvent.click(await screen.findByRole("button", { name: "Descargar Excel" }));
    await waitFor(() => expect(descargarReporteExcel).toHaveBeenCalledWith({ curso_id: "c-alturas" }));
    fireEvent.click(screen.getByRole("button", { name: "Quitar filtro Curso: Alturas" }));
    await waitFor(() => expect(obtenerReporte).toHaveBeenLastCalledWith({}));
  });

  it("pulsar un curso en el comparativo filtra por él", async () => {
    montar("?vista=cumplimiento");
    const lista = await screen.findByRole("list", { name: "Cumplimiento por curso" });
    fireEvent.click(within(lista).getByRole("button", { name: /Alturas/ }));
    await waitFor(() => expect(busqueda).toBe("?curso=c-alturas"));
  });

  it("con pocas respuestas dice cuántas faltan en vez de un porcentaje", async () => {
    montar("?vista=preguntas");
    const lista = await screen.findByRole("list", { name: "Porcentaje de fallo por pregunta" });
    const [conDato, sinDato] = within(lista).getAllByRole("listitem");
    expect(conDato).toHaveTextContent("66,7 %");
    expect(sinDato).toHaveTextContent("hacen falta 5 respuestas");
    expect(sinDato).toHaveTextContent("Sin datos");
  });

  it("no deja cifras viejas junto a un filtro que falló", async () => {
    montar();
    await screen.findByText("6 de 10 convocatorias");
    vi.mocked(obtenerReporte).mockRejectedValue(Object.assign(new Error("Se cayó"), { status: 500 }));
    fireEvent.change(screen.getByLabelText("Cargo"), { target: { value: "operario" } });
    expect(await screen.findByText("Se cayó")).toBeInTheDocument();
    expect(screen.queryByText("6 de 10 convocatorias")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Descargar Excel" })).not.toBeInTheDocument();
    expect(within(screen.getByLabelText("Cargo")).getByText("Operario")).toBeInTheDocument();
  });

  it("sin permiso no ofrece reintentar", async () => {
    vi.mocked(obtenerReporte).mockRejectedValue(Object.assign(new Error("Sin permiso"), { status: 403 }));
    montar();
    expect(await screen.findByText("Sin permiso")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Reintentar/ })).not.toBeInTheDocument();
  });

  it("distingue «no hay nada» de «el filtro no encaja»", async () => {
    vi.mocked(obtenerReporte).mockResolvedValue(reporte({ cumplimiento: { ...cuentas(0, 0), mensual: [], por_curso: [], por_cargo: [], por_area: [], por_sede: [] } }));
    const { unmount } = montar();
    expect(await screen.findByText("Todavía no hay qué reportar")).toBeInTheDocument();
    unmount();
    montar("?cargo=operario");
    expect(await screen.findByRole("button", { name: "Quitar los filtros" })).toBeInTheDocument();
  });

  it("si el Excel falla, lo dice con el motivo del servidor", async () => {
    vi.mocked(descargarReporteExcel).mockRejectedValue(new Error("Acota las fechas"));
    montar();
    fireEvent.click(await screen.findByRole("button", { name: "Descargar Excel" }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({ description: "Acota las fechas" })));
  });

  it("el rango personalizado llega al servidor y se quita entero", async () => {
    montar("?periodo=rango&desde=2026-01-05&hasta=2026-02-10");
    await screen.findByText("6 de 10 convocatorias");
    expect(obtenerReporte).toHaveBeenLastCalledWith({ desde: "2026-01-05", hasta: "2026-02-10" });
    expect(screen.getByLabelText("Desde")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Quitar filtro Período/ }));
    await waitFor(() => expect(obtenerReporte).toHaveBeenLastCalledWith({}));
    expect(busqueda).toBe("");
  });

  it("pasa de página y vuelve a la primera al cambiar de resultado", async () => {
    montar("?vista=personas");
    await screen.findByText("Ruiz, Ana");
    fireEvent.click(screen.getByRole("button", { name: /Siguiente/ }));
    await waitFor(() => expect(obtenerResultados).toHaveBeenLastCalledWith({}, { estado: undefined, pagina: 2, por_pagina: 4 }));
    fireEvent.click(await screen.findByRole("button", { name: /Aprobada/ }));
    await waitFor(() => expect(obtenerResultados).toHaveBeenLastCalledWith({}, { estado: "APROBADA", pagina: 1, por_pagina: 4 }));
  });

  it("si falla el listado de personas, el resto del reporte sigue en pie", async () => {
    vi.mocked(obtenerResultados).mockRejectedValue(Object.assign(new Error("Listado caído"), { status: 500 }));
    montar("?vista=personas");
    expect(await screen.findByText("Listado caído")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Preguntas" }));
    expect(await screen.findByText("Preguntas que más se fallan")).toBeInTheDocument();
  });

  it("el método explica el mínimo que fijó el servidor", async () => {
    montar();
    await screen.findByText("6 de 10 convocatorias");
    fireEvent.click(screen.getByRole("button", { name: "Método" }));
    expect(await screen.findByText(/Con menos de 5 respuestas/)).toBeInTheDocument();
  });

  it("compara por área solo si alguien la tiene registrada", async () => {
    montar("?vista=cumplimiento");
    fireEvent.click(await screen.findByRole("tab", { name: "Área" }));
    const lista = await screen.findByRole("list", { name: "Cumplimiento por área" });
    expect(busqueda).toContain("por=area");
    expect(screen.queryByRole("tab", { name: "Sede" })).not.toBeInTheDocument();
    fireEvent.click(within(lista).getByRole("button", { name: /Bodega/ }));
    await waitFor(() => expect(obtenerReporte).toHaveBeenLastCalledWith({ area: "bodega" }));
    expect(await screen.findByRole("button", { name: "Quitar filtro Área: Bodega" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Más filtros (1)" })).toBeInTheDocument();
  });

  it("cada vista muestra solo lo suyo: nada se apila debajo", async () => {
    montar();
    const vistas = { Evaluaciones: "Por evaluación", Preguntas: "Preguntas que más se fallan", Personas: "Ruiz, Ana" };
    for (const [nombre, propio] of Object.entries(vistas)) {
      fireEvent.click(await screen.findByRole("tab", { name: nombre }));
      expect(await screen.findByText(propio)).toBeInTheDocument();
      for (const ajeno of Object.values(vistas)) if (ajeno !== propio) expect(screen.queryByText(ajeno)).not.toBeInTheDocument();
    }
  });

  it("un corte que ya no existe en la URL cae en curso", async () => {
    montar("?vista=cumplimiento&por=sede");
    expect(await screen.findByRole("list", { name: "Cumplimiento por curso" })).toBeInTheDocument();
  });

  it("con sitio de sobra pide seis personas por página", async () => {
    const ancho = window.innerWidth;
    window.innerWidth = 1440;
    try {
      montar("?vista=personas");
      await screen.findByText("Ruiz, Ana");
      expect(obtenerResultados).toHaveBeenLastCalledWith({}, { estado: undefined, pagina: 1, por_pagina: 6 });
    } finally {
      window.innerWidth = ancho;
    }
  });

  it("el resumen alterna entre lo que hay que mirar y la situación", async () => {
    montar();
    fireEvent.click(await screen.findByRole("tab", { name: "Situación" }));
    expect(screen.getByRole("figure", { name: "Participaciones por situación" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Ver quiénes/ })).not.toBeInTheDocument();
  });

  it("el PDF sale de lo que está en pantalla y dice el filtro puesto", async () => {
    montar("?cargo=operario");
    fireEvent.click(await screen.findByRole("button", { name: "Descargar PDF" }));
    await waitFor(() => expect(descargarInformePdf).toHaveBeenCalledWith(reporte(), ["Cargo: Operario"]));
    expect(descargarReporteExcel).not.toHaveBeenCalled();
  });
});
