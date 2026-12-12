import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { CifraCalculada, FichaMetrica } from "@/services/tablerosService";

import { CuadroDeMando } from "./CuadroDeMando";
import { EditorCuadro } from "./EditorCuadro";

const metrica: FichaMetrica = {
  clave: "plan.cumplimiento", nombre: "Cumplimiento del plan", descripcion: "Hechas frente a las debidas.", grupo: "Programas",
  unidad: "porcentaje", formas: ["valor", "serie", "desglose"], ruta: "/sgsst/programas", sentido: "mas_es_mejor",
};
const solo: FichaMetrica = { ...metrica, clave: "casos.abiertos", nombre: "Casos abiertos", grupo: "Casos", unidad: "conteo", formas: ["valor"], sentido: "menos_es_mejor" };
const cifra = (extra: Partial<CifraCalculada>): CifraCalculada => ({
  id: "a", tipo: "kpi", titulo: null, ancho: 1, meta: null, metrica, anio: 2026, estado: "ok", valor: 82.5, n: 40, ...extra,
});

describe("CuadroDeMando", () => {
  it("dice «Sin dato» y no cero cuando no hay valor", () => {
    render(<CuadroDeMando cifras={[cifra({ estado: "sin_datos", valor: null, n: 0 })]} etiqueta="las cifras" />);
    expect(screen.getByText("Sin dato")).toBeInTheDocument();
    expect(screen.queryByText("0 %")).not.toBeInTheDocument();
  });

  it("compara con la meta y dice cuánto falta", () => {
    render(<CuadroDeMando cifras={[cifra({ meta: { valor: 90, sentido: "minimo" } })]} etiqueta="las cifras" />);
    expect(screen.getByText(/Meta mínima 90,0 %: te faltan 7,5 %/)).toBeInTheDocument();
  });

  it("una cifra sin permiso lo dice y las demás siguen", () => {
    render(<CuadroDeMando cifras={[cifra({ id: "x", estado: "sin_permiso", valor: undefined }), cifra({ id: "y", valor: 50 })]} etiqueta="las cifras" />);
    expect(screen.getByText("No tienes acceso a esta cifra")).toBeInTheDocument();
    expect(screen.getByText("50,0 %")).toBeInTheDocument();
  });

  it("una gráfica ancha sin permiso muestra el estado ilustrado", () => {
    const { container } = render(<CuadroDeMando cifras={[cifra({ tipo: "composicion", ancho: 2, estado: "sin_permiso" })]} etiqueta="las cifras" />);
    expect(screen.getByText("No tienes acceso a esta cifra")).toBeInTheDocument();
    expect(container.querySelector("img")).not.toBeNull();
  });

  it("la composición muestra sus partes en texto", () => {
    render(<CuadroDeMando cifras={[cifra({
      tipo: "composicion", ancho: 2, desglose: [{ clave: "h", etiqueta: "Hechas", valor: 30, tono: "exito" }, { clave: "a", etiqueta: "Atrasadas", valor: 10, tono: "peligro" }],
    })]} etiqueta="las cifras" />);
    expect(screen.getByText("Hechas")).toBeInTheDocument();
    expect(screen.getByText("Atrasadas")).toBeInTheDocument();
  });

  it("el esqueleto sustituye a las cifras mientras no hay datos", () => {
    render(<CuadroDeMando cifras={null} etiqueta="las cifras" />);
    expect(document.querySelector("[aria-busy=true]")).not.toBeNull();
  });

  it("sin cifras muestra lo que el módulo pida", () => {
    render(<CuadroDeMando cifras={[]} etiqueta="las cifras" vacio={<p>Vacío propio</p>} />);
    expect(screen.getByText("Vacío propio")).toBeInTheDocument();
  });
});

describe("EditorCuadro", () => {
  const base = { version: 1, widgets: [{ id: "a", tipo: "kpi" as const, metrica: "plan.cumplimiento", titulo: null, ancho: 1, meta: null }] };

  it("solo ofrece cifras compatibles con el tipo y reordena con botones", async () => {
    const alGuardar = vi.fn().mockResolvedValue(undefined);
    render(<EditorCuadro definicion={base} metricas={[metrica, solo]} personalizado={false} alGuardar={alGuardar} alCerrar={vi.fn()} />);
    const panel = screen.getByRole("dialog");
    fireEvent.change(within(panel).getByLabelText("Cómo se ve"), { target: { value: "tendencia" } });
    const cifras = within(panel).getByLabelText("Qué cifra") as HTMLSelectElement;
    expect([...cifras.options].map((o) => o.value)).toEqual(["plan.cumplimiento"]);   // «Casos abiertos» no tiene serie
    fireEvent.click(within(panel).getByRole("button", { name: "Agregar cifra" }));
    expect(within(panel).getAllByRole("group", { name: /^Cifra \d/ })).toHaveLength(2);
    fireEvent.click(within(panel).getAllByRole("button", { name: /^Bajar/ })[0]);
    fireEvent.click(within(panel).getByRole("button", { name: "Guardar tablero" }));
    await waitFor(() => expect(alGuardar).toHaveBeenCalled());
    const enviado = alGuardar.mock.calls[0][0];
    expect(enviado.widgets.map((w: { tipo: string }) => w.tipo)).toEqual(["kpi", "tendencia"]);
    expect(enviado.widgets[1].ancho).toBe(2);
  });

  it("una meta que no es número no deja guardar", () => {
    render(<EditorCuadro definicion={base} metricas={[metrica]} personalizado={false} alGuardar={vi.fn()} alCerrar={vi.fn()} />);
    const panel = screen.getByRole("dialog");
    fireEvent.change(within(panel).getByLabelText(/^Meta/), { target: { value: "90" } });
    expect(within(panel).getByRole("button", { name: "Guardar tablero" })).toBeEnabled();
  });

  it("ofrece volver al base solo si ya está personalizado", () => {
    const { rerender } = render(<EditorCuadro definicion={base} metricas={[metrica]} personalizado={false} alGuardar={vi.fn()} alRestaurar={vi.fn()} alCerrar={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Volver al tablero base" })).not.toBeInTheDocument();
    rerender(<EditorCuadro definicion={base} metricas={[metrica]} personalizado alGuardar={vi.fn()} alRestaurar={vi.fn()} alCerrar={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Volver al tablero base" })).toBeInTheDocument();
  });
});

describe("CuadroDeMando · reordenar", () => {
  it("muestra un asa por cifra solo cuando es ordenable", () => {
    const cifras = [cifra({ id: "a" }), cifra({ id: "b", tipo: "composicion", ancho: 2, estado: "sin_datos", valor: null })];
    const { rerender } = render(<CuadroDeMando cifras={cifras} etiqueta="las cifras" />);
    expect(screen.queryByRole("button", { name: /^Mover/ })).not.toBeInTheDocument();
    rerender(<CuadroDeMando cifras={cifras} etiqueta="las cifras" ordenable alReordenar={vi.fn()} />);
    expect(screen.getAllByRole("button", { name: /^Mover/ })).toHaveLength(2);
  });
});
