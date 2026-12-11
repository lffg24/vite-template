import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ProgramaDetalle, ProgramaResumen } from "@/services/programasService";

import ProgramaPage from "./ProgramaPage";
import ProgramasPage from "./ProgramasPage";

const servicio = vi.hoisted(() => ({
  listarProgramas: vi.fn(),
  obtenerPrograma: vi.fn(),
  obtenerPermisosProgramas: vi.fn(),
  listarPlantillas: vi.fn(),
  crearPrograma: vi.fn(),
  registrarEjecucion: vi.fn(),
  crearActividad: vi.fn(),
  editarActividad: vi.fn(),
  retirarActividad: vi.fn(),
  listarVinculos: vi.fn(),
  listarIndicadores: vi.fn(),
  listarEstandares: vi.fn(),
  editarPrograma: vi.fn(),
}));
vi.mock("@/services/programasService", () => servicio);

const razon = (valor: number | null, n: number) => ({ valor, n });
const bloque = { programadas: 4, hechas: 2, atrasadas: 1, por_hacer: 1, cumplimiento_a_la_fecha: razon(0.6667, 3) };
const metricas = {
  ...bloque, anio: 2026, cumplimiento_del_anio: razon(0.5, 4), puntualidad: razon(1, 2),
  por_mes: Array.from({ length: 12 }, (_, i) => ({ mes: i + 1, ...bloque, programadas: 0, hechas: 0, atrasadas: 0, por_hacer: 0, cumplimiento_a_la_fecha: razon(null, 0) })),
  por_ciclo: [{ nombre: "Hacer", ...bloque }],
  por_responsable: [{ nombre: "COPASST", ...bloque }],
  por_estandar: [{ nombre: "4.2.4", ...bloque }, { nombre: "Sin estándar", ...bloque }],
};
const resumen: ProgramaResumen = { id: "p1", clave: "plan", nombre: "Plan de trabajo anual", anio: 2026, objetivo: "Cumplir", meta_porcentaje: null, indicador_codigo: null, indicador_nombre: null, metricas };
const detalle: ProgramaDetalle = {
  ...resumen,
  actividades: [{
    id: "a1", nombre: "Inspección de extintores", ciclo: "Hacer", responsable: "COPASST", recursos: null, evidencia: "Formato", estandar: "4.2.4", vinculo: null,
    meses: { "1": { estado: "hecha", ejecutado_en: "2026-01-20", observacion: null }, "2": { estado: "atrasada", ejecutado_en: null, observacion: null } },
  }],
};

function pantalla(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/p" element={<ProgramasPage base="/p" />} />
        <Route path="/p/:programaId" element={<ProgramaPage base="/p" />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  servicio.obtenerPermisosProgramas.mockResolvedValue({ gestionar: true, ejecutar: true });
  servicio.listarPlantillas.mockResolvedValue([{ codigo: "plan_anual", nombre: "Plan de trabajo anual", descripcion: "x", actividades: 13 }]);
  servicio.listarProgramas.mockResolvedValue([resumen]);
  servicio.obtenerPrograma.mockResolvedValue(detalle);
  servicio.listarEstandares.mockResolvedValue([
    { codigo: "1.2.1", nombre: "Programa de capacitación" },
    { codigo: "4.2.4", nombre: "Inspecciones" },
  ]);
  servicio.listarIndicadores.mockResolvedValue([
    { codigo: "cumplimiento_a_la_fecha", nombre: "Cumplimiento a la fecha", descripcion: "Hechas ÷ lo que ya debía estar hecho." },
    { codigo: "puntualidad", nombre: "Puntualidad", descripcion: "Hechas dentro de su mes ÷ todas las hechas." },
  ]);
});

describe("programas", () => {
  it("lista los programas con su cumplimiento y atrasos", async () => {
    pantalla("/p");
    expect(await screen.findByText("Plan de trabajo anual")).toBeInTheDocument();
    expect(screen.getByText("1 atrasadas")).toBeInTheDocument();
    expect(screen.getByText("67 %")).toBeInTheDocument();
  });

  it("sin permiso de gestionar no ofrece crear", async () => {
    servicio.obtenerPermisosProgramas.mockResolvedValue({ gestionar: false, ejecutar: false });
    pantalla("/p");
    await screen.findByText("Plan de trabajo anual");
    await waitFor(() => expect(screen.queryByRole("button", { name: /Nuevo programa/ })).not.toBeInTheDocument());
  });

  it("sin programas explica cómo empezar", async () => {
    servicio.listarProgramas.mockResolvedValue([]);
    pantalla("/p");
    expect(await screen.findByText(/Aún no hay programas de/)).toBeInTheDocument();
  });

  it("el detalle dice las cifras con su base y no confunde un cero con la ausencia de datos", async () => {
    servicio.obtenerPrograma.mockResolvedValue({ ...detalle, metricas: { ...metricas, cumplimiento_a_la_fecha: razon(null, 0), cumplimiento_del_anio: razon(0, 4) } });
    pantalla("/p/p1");
    expect(await screen.findByText("Sin datos")).toBeInTheDocument();
    expect(screen.getByText("0 %")).toBeInTheDocument();
  });

  it("registra la ejecución de un mes atrasado desde el panel de la actividad", async () => {
    servicio.registrarEjecucion.mockResolvedValue(undefined);
    pantalla("/p/p1");
    fireEvent.click((await screen.findAllByRole("button", { name: /Inspección de extintores/ }))[0]);
    const panel = await screen.findByRole("dialog");
    fireEvent.click(within(panel).getByRole("button", { name: /Registrar ejecución/ }));
    fireEvent.click(within(panel).getByRole("button", { name: "Guardar ejecución" }));
    await waitFor(() => expect(servicio.registrarEjecucion).toHaveBeenCalledWith("p1", "a1", 2, expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), ""));
  });

  it("quien solo consulta no ve acciones de ejecución", async () => {
    servicio.obtenerPermisosProgramas.mockResolvedValue({ gestionar: false, ejecutar: false });
    pantalla("/p/p1");
    fireEvent.click((await screen.findAllByRole("button", { name: /Inspección de extintores/ }))[0]);
    const panel = await screen.findByRole("dialog");
    await waitFor(() => expect(within(panel).queryByRole("button", { name: /Registrar ejecución/ })).not.toBeInTheDocument());
    expect(within(panel).queryByRole("button", { name: "Editar" })).not.toBeInTheDocument();
  });

  it("sugiere la fecha de lo que ya registró la fuente y la usa solo cuando una persona lo confirma", async () => {
    servicio.registrarEjecucion.mockResolvedValue(undefined);
    const vinculada: ProgramaDetalle = {
      ...detalle,
      actividades: [{
        ...detalle.actividades[0],
        vinculo: { modulo: "capacitaciones", clave: "*", nombre: "Capacitaciones", ruta: "/capacitaciones", consultado: true },
        meses: { "2": { estado: "atrasada", ejecutado_en: null, observacion: null, sugerida: { fecha: "2026-02-18", cantidad: 12 } } },
      }],
    };
    servicio.obtenerPrograma.mockResolvedValue(vinculada);
    pantalla("/p/p1");
    expect(await screen.findByText("Hay trabajo registrado que aún no marcaste como hecho")).toBeInTheDocument();
    fireEvent.click((await screen.findAllByRole("button", { name: /Inspección de extintores/ }))[0]);
    const panel = await screen.findByRole("dialog");
    expect(within(panel).getByText(/Capacitaciones registra 12 el/)).toBeInTheDocument();
    expect(servicio.registrarEjecucion).not.toHaveBeenCalled();
    fireEvent.click(within(panel).getByRole("button", { name: "Usar esta fecha" }));
    await waitFor(() => expect(servicio.registrarEjecucion).toHaveBeenCalledWith("p1", "a1", 2, "2026-02-18"));
  });

  it("si no se puede consultar la fuente lo dice sin afirmar que no se hizo", async () => {
    servicio.obtenerPrograma.mockResolvedValue({
      ...detalle,
      actividades: [{ ...detalle.actividades[0], vinculo: { modulo: "capacitaciones", clave: "*", nombre: "Capacitaciones", ruta: "/capacitaciones", consultado: false } }],
    });
    pantalla("/p/p1");
    fireEvent.click((await screen.findAllByRole("button", { name: /Inspección de extintores/ }))[0]);
    const panel = await screen.findByRole("dialog");
    expect(within(panel).getByText("Sin consultar")).toBeInTheDocument();
    expect(within(panel).getByText(/Eso no quiere decir que no se haya hecho/)).toBeInTheDocument();
  });

  it("al editar una actividad ofrece las fuentes que se pueden consultar", async () => {
    servicio.listarVinculos.mockResolvedValue([
      { modulo: "capacitaciones", nombre: "Capacitaciones", ruta: "/capacitaciones", consultado: true, opciones: [{ clave: "*", nombre: "Cualquier curso" }] },
      { modulo: "examenes", nombre: "Exámenes médicos", ruta: "/sgsst/examenes", consultado: false, opciones: [] },
    ]);
    servicio.editarActividad.mockResolvedValue(undefined);
    pantalla("/p/p1");
    fireEvent.click((await screen.findAllByRole("button", { name: /Inspección de extintores/ }))[0]);
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Editar" }));
    const fuente = await screen.findByLabelText(/Vinculada a/);
    expect(within(fuente).queryByRole("option", { name: "Exámenes médicos" })).not.toBeInTheDocument();
    fireEvent.change(fuente, { target: { value: "capacitaciones" } });
    fireEvent.click(await screen.findByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(servicio.editarActividad).toHaveBeenCalledWith(
      "p1", "a1", expect.objectContaining({ vinculo_modulo: "capacitaciones", vinculo_clave: "*" })));
  });

  it("las métricas muestran el cumplimiento por estándar", async () => {
    pantalla("/p/p1?vista=metricas");
    expect(await screen.findByText("Por estándar")).toBeInTheDocument();
    expect(screen.getAllByText("4.2.4").length).toBeGreaterThan(0);
  });

  it("la meta es un número de 1 a 100 y el indicador sale de una lista", async () => {
    servicio.crearPrograma.mockResolvedValue({ id: "p2" });
    pantalla("/p");
    fireEvent.click(await screen.findByRole("button", { name: /Nuevo programa/ }));
    fireEvent.change(await screen.findByLabelText(/Nombre/), { target: { value: "Plan 2026" } });
    const meta = await screen.findByLabelText(/Meta/);
    expect(meta).toHaveAttribute("type", "number");
    fireEvent.change(meta, { target: { value: "150" } });
    expect(await screen.findByText("Escribe un número entero de 1 a 100.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Crear programa" })).toBeDisabled();
    fireEvent.change(meta, { target: { value: "90" } });
    const indicador = await screen.findByLabelText("Indicador");
    await within(indicador).findByRole("option", { name: "Puntualidad" });
    fireEvent.change(indicador, { target: { value: "puntualidad" } });
    expect(screen.getByText(/Hechas dentro de su mes/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Crear programa" }));
    await waitFor(() => expect(servicio.crearPrograma).toHaveBeenCalledWith(
      expect.objectContaining({ meta_porcentaje: 90, indicador_codigo: "puntualidad" })));
  });

  it("el programa dice cómo va frente a su meta con la cifra del servidor", async () => {
    servicio.obtenerPrograma.mockResolvedValue({ ...detalle, meta_porcentaje: 90, indicador_codigo: "puntualidad", indicador_nombre: "Puntualidad" });
    pantalla("/p/p1");
    expect(await screen.findByText("Meta: 90 %")).toBeInTheDocument();
    expect(screen.getByText(/Puntualidad: va en 100 %/)).toBeInTheDocument();
    expect(screen.getByText(/La meta se está cumpliendo/)).toBeInTheDocument();
  });

  it("un clic en cualquier parte de la fila de la actividad la abre", async () => {
    pantalla("/p/p1");
    await screen.findAllByText("Inspección de extintores");
    const fila = (await screen.findAllByRole("row")).find((r) => r.textContent?.includes("Inspección de extintores"))!;
    fireEvent.click(fila);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("el estándar se elige de una lista con su nombre, no se escribe", async () => {
    servicio.editarActividad.mockResolvedValue(undefined);
    pantalla("/p/p1");
    fireEvent.click((await screen.findAllByRole("button", { name: /Inspección de extintores/ }))[0]);
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Editar" }));
    const estandar = await screen.findByLabelText(/Estándar al que sirve/);
    expect(estandar.tagName).toBe("SELECT");
    await within(estandar).findByRole("option", { name: "1.2.1 · Programa de capacitación" });
    fireEvent.change(estandar, { target: { value: "1.2.1" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(servicio.editarActividad).toHaveBeenCalledWith("p1", "a1", expect.objectContaining({ estandar: "1.2.1" })));
  });

  it("se puede editar el programa: nombre, meta e indicador", async () => {
    servicio.editarPrograma.mockResolvedValue(undefined);
    servicio.obtenerPrograma.mockResolvedValue({ ...detalle, meta_porcentaje: 80, indicador_codigo: "puntualidad", indicador_nombre: "Puntualidad" });
    pantalla("/p/p1");
    fireEvent.click(await screen.findByRole("button", { name: /Editar programa/ }));
    const meta = await screen.findByLabelText(/Meta/);
    expect(meta).toHaveValue(80);
    expect(screen.queryByLabelText("Partir de")).not.toBeInTheDocument();
    fireEvent.change(meta, { target: { value: "95" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(servicio.editarPrograma).toHaveBeenCalledWith(
      "p1", expect.objectContaining({ meta_porcentaje: 95, indicador_codigo: "puntualidad" })));
  });
});
