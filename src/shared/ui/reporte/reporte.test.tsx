import { fireEvent, render, screen, within } from "@testing-library/react";
import { Activity } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import {
  BarraFiltros,
  BarrasClasificadas,
  ComposicionBarra,
  construirCsv,
  DatosDeGrafica,
  FiltrosActivos,
  formatearCifra,
  HallazgoClave,
  Histograma,
  LineaTemporal,
  Mancuerna,
  porcentaje,
} from ".";

const cifra = (v: number) => formatearCifra(v);

it("con `porPagina` las barras pasan de página y no se quedan en una que ya no existe", () => {
  const filas = Array.from({ length: 5 }, (_, i) => ({ clave: `${i}`, nombre: `Fila ${i}`, valor: i, detalle: "n=5" }));
  const pintar = (n: number) => <BarrasClasificadas etiqueta="Barras" dominio={[0, 100]} formatear={cifra} porPagina={2} etiquetaElemento="cursos" filas={filas.slice(0, n)} />;
  const { rerender } = render(pintar(5));
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: /Última/ }));
  expect(screen.getByText("Fila 4")).toBeInTheDocument();
  rerender(pintar(3));
  expect(screen.getByText("Fila 2")).toBeInTheDocument();
  rerender(pintar(2));
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(screen.queryByRole("button", { name: /Siguiente/ })).not.toBeInTheDocument();
});

it("el hallazgo compacto conserva evidencia y acción en un solo control", () => {
  const ir = vi.fn();
  render(<HallazgoClave compacto icono={Activity} titulo="Alturas va atrás" accion={{ etiqueta: "Comparar", alActivar: ir }}>35 % de 20</HallazgoClave>);
  fireEvent.click(screen.getByRole("button", { name: /Alturas va atrás.*35 % de 20.*Comparar/ }));
  expect(ir).toHaveBeenCalledOnce();
});

it("en móvil la barra plegada guarda todos los filtros tras un botón", () => {
  const ancho = window.innerWidth;
  window.innerWidth = 390;
  try {
    render(<BarraFiltros plegarEnMovil avanzados={<label>Área<input /></label>}><label>Curso<input /></label></BarraFiltros>);
    expect(screen.queryByLabelText("Curso")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
    expect(screen.getByLabelText("Curso")).toBeInTheDocument();
    expect(screen.getByLabelText("Área")).toBeInTheDocument();
  } finally {
    window.innerWidth = ancho;
  }
});

it("las barras compactas conservan valores, ausencia de datos y acceso a evidencia", () => {
  const elegir = vi.fn();
  const { rerender } = render(<BarrasClasificadas compacta etiqueta="Temas compactos" dominio={[0, 100]} formatear={cifra} alElegir={elegir}
    filas={[{ clave: "a", nombre: "Atención", valor: 60, detalle: "n=5" }, { clave: "b", nombre: "Espera", valor: null, detalle: "n=2" }]} />);
  fireEvent.click(screen.getByRole("button", { name: /Atención/ }));
  expect(elegir).toHaveBeenCalledWith("a");
  expect(screen.getByText("Sin datos")).toBeVisible();
  expect(screen.getByText("60,00")).toBeVisible();
  rerender(<BarrasClasificadas compacta etiqueta="Temas compactos" dominio={[0, 100]} formatear={cifra}
    filas={[{ clave: "b", nombre: "Espera", valor: null, detalle: "n=2" }]} />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByText("Sin datos")).toBeVisible();
});

it("la composición compacta conserva etiquetas, cantidades y proporciones accesibles", () => {
  render(<ComposicionBarra compacta etiqueta="Distribución compacta" segmentos={[
    { clave: "p", etiqueta: "Positivo", valor: 4, tono: "exito" },
    { clave: "n", etiqueta: "Negativo", valor: 1, tono: "peligro" },
  ]} />);
  expect(screen.getByRole("figure", { name: "Distribución compacta" })).toBeInTheDocument();
  expect(screen.getByText("Positivo")).toBeVisible();
  expect(screen.getByText("4 · 80,0 %")).toBeVisible();
  expect(screen.getByText("1 · 20,0 %")).toBeVisible();
});

describe("formato de reportes", () => {
  it("escribe en es-CO y no inventa ceros cuando no hay dato", () => {
    expect(formatearCifra(22.86, { signo: true })).toBe("+22,86");
    expect(formatearCifra(-60, { signo: true, decimales: 0 })).toBe("-60");
    expect(formatearCifra(null)).toBe("Sin datos");
    expect(porcentaje(36, 70)).toBe("51,4 %");
    expect(porcentaje(0, 0)).toBe("Sin datos");
  });

  it("neutraliza las fórmulas del CSV sin estropear los números negativos", () => {
    const csv = construirCsv(["Nombre", "NPS"], [["=HYPERLINK(1)", -60], ["+57 300", 22.86], ["@x", null], ["Sede; norte", 1]]);
    expect(csv.split("\r\n")).toEqual([
      "Nombre;NPS",
      "'=HYPERLINK(1);-60",
      "'+57 300;22,86",
      "'@x;",
      '"Sede; norte";1',
    ]);
  });
});

describe("piezas de gráficas", () => {
  it("la composición dice cantidad y porcentaje, y avisa qué segmento se pulsó", () => {
    const alElegir = vi.fn();
    render(
      <ComposicionBarra
        etiqueta="Composición"
        alElegir={alElegir}
        elegido="p"
        segmentos={[
          { clave: "p", etiqueta: "Promotores", valor: 36, tono: "exito" },
          { clave: "d", etiqueta: "Detractores", valor: 34, tono: "peligro" },
        ]}
      />,
    );
    expect(screen.getByRole("button", { name: /Promotores/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Promotores/ })).toHaveTextContent("36 · 51,4 %");
    fireEvent.click(screen.getByRole("button", { name: /Detractores/ }));
    expect(alElegir).toHaveBeenCalledWith("d");
  });

  it("el histograma y la línea se leen sin ver la gráfica", () => {
    const { container } = render(
      <>
        <Histograma etiqueta="Distribución" barras={[{ clave: "10", etiqueta: "10", valor: 21 }]} />
        <LineaTemporal
          etiqueta="Tendencia"
          dominio={[-100, 100]}
          formatear={cifra}
          puntos={[
            { clave: "a", etiqueta: "sep", valor: 10, n: 12 },
            { clave: "b", etiqueta: "oct", valor: null, n: 2 },
            { clave: "c", etiqueta: "nov", valor: 20, n: 9 },
          ]}
        />
      </>,
    );
    expect(screen.getByText("10: 21 respuestas")).toBeInTheDocument();
    expect(screen.getByText("oct: sin muestra suficiente, n=2")).toBeInTheDocument();
    // El mes sin muestra corta la línea: no queda ningún tramo de dos puntos.
    expect(container.querySelectorAll("polyline")).toHaveLength(0);
  });

  it("las barras clasificadas dejan actuar sobre una fila", () => {
    const alElegir = vi.fn();
    render(
      <BarrasClasificadas
        etiqueta="Sedes"
        dominio={[-100, 100]}
        formatear={cifra}
        alElegir={alElegir}
        filas={[
          { clave: "n", nombre: "Norte", valor: -12, detalle: "n=20" },
          { clave: "s", nombre: "Sur", valor: null, detalle: "n=2" },
        ]}
      />,
    );
    const lista = screen.getByRole("list", { name: "Sedes" });
    expect(within(lista).getByText("-12,00")).toBeInTheDocument();
    expect(within(lista).getByText("Sin datos")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Norte/ }));
    expect(alElegir).toHaveBeenCalledWith("n");
  });

  it("la mancuerna escribe cada valor con su muestra", () => {
    render(
      <Mancuerna
        etiqueta="Brechas"
        dominio={[1, 5]}
        formatear={cifra}
        series={[
          { clave: "p", nombre: "Promotores", tono: "exito" },
          { clave: "d", nombre: "Detractores", tono: "peligro" },
        ]}
        filas={[{ clave: "1", nombre: "Atención", puntos: { p: { valor: 4.4, n: 8 }, d: { valor: null, n: 2 } } }]}
      />,
    );
    expect(screen.getByText("Promotores: 4,40 · n=8")).toBeInTheDocument();
    expect(screen.getByText("Detractores: Sin datos · n=2")).toBeInTheDocument();
  });

  it("un hallazgo lleva evidencia y una salida para comprobarla", () => {
    const alActivar = vi.fn();
    render(
      <>
        <HallazgoClave icono={Activity} titulo="Brecha en limpieza" accion={{ etiqueta: "Ver factores", alActivar }}>
          Promotores 4,42 frente a detractores 1,60.
        </HallazgoClave>
        <DatosDeGrafica>
          <p>tabla</p>
        </DatosDeGrafica>
      </>,
    );
    expect(screen.getByText(/Promotores 4,42/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver factores" }));
    expect(alActivar).toHaveBeenCalled();
    expect(screen.getByText("Ver datos en tabla")).toBeInTheDocument();
  });
});

describe("filtros de reporte", () => {
  it("guarda los filtros avanzados en un panel y deja quitar cada ficha", () => {
    const alQuitar = vi.fn();
    const alLimpiar = vi.fn();
    render(
      <>
        <BarraFiltros activosAvanzados={2} avanzados={<p>Punto de contacto</p>}>
          <p>Período</p>
        </BarraFiltros>
        <FiltrosActivos fichas={[{ clave: "sede", etiqueta: "Sede: Norte", alQuitar }]} alLimpiar={alLimpiar} />
      </>,
    );
    expect(screen.queryByText("Punto de contacto")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Quitar filtro Sede: Norte" }));
    fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    fireEvent.click(screen.getByRole("button", { name: "Más filtros (2)" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Punto de contacto");
    expect(alQuitar).toHaveBeenCalled();
    expect(alLimpiar).toHaveBeenCalled();
  });
});
