import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { expect, it } from "vitest";
import { VistaFactores } from "./VistaFactores";
import type { GrupoNpsCx, ResumenResultadosCx } from "@/types/cxResultados";

function datos(n = 5): ResumenResultadosCx {
  return { total_envios: 15, contactos: 0, periodo: { desde: null, hasta: null }, n_minimo: 5,
    indicador_principal: null, indicadores: [], comparacion: null, mensual: [], trazas: [],
    desglose: { sede: [], servicio: [], punto: [], campana: [], encuesta: [] },
    opciones: { sede: [], servicio: [], punto: [], campana: [], encuesta: [] },
    factores: [{ id: "f1", nombre: "Amabilidad", media: 3.2, n: 15, distribucion: { "1": 0, "2": 1, "3": 8, "4": 9, "5": 2 } }],
    palancas: [{ id: "f1", nombre: "Amabilidad", brecha: n >= 5 ? 2 : null,
      promotores: { media: n >= 5 ? 4 : null, n }, pasivos: { media: null, n: 0 }, detractores: { media: n >= 5 ? 2 : null, n } }],
  };
}
for (const n of [0, 1, 4]) it(`distingue muestra insuficiente con n=${n} sin inventar una brecha`, () => {
  render(<VistaFactores datos={datos(n)} alCambiarGrupo={() => {}} />);
  expect(screen.getByText("Todavía no hay muestra suficiente para dibujar esta comparación")).toBeVisible();
  expect(screen.queryByRole("figure", { name: "Medias por factor y grupo NPS" })).toBeNull();
  expect(screen.getAllByText(n === 0 ? "Sin respuestas" : `Muestra insuficiente: ${n} de 5`, { exact: false }).length).toBeGreaterThan(0);
});
it("el selector cambia las series visibles y conserva la media general", () => {
  function Ejemplo() {
    const [grupo, elegir] = useState<GrupoNpsCx>();
    return <VistaFactores datos={datos()} grupo={grupo} alCambiarGrupo={elegir} />;
  }
  render(<Ejemplo />);
  const grafica = screen.getByRole("figure", { name: "Medias por factor y grupo NPS" });
  expect(within(grafica).getByText("Detractores")).toBeVisible();
  fireEvent.click(screen.getAllByRole("button", { name: "Promotores", exact: true })[0]);
  expect(within(grafica).queryByText("Detractores")).toBeNull();
  expect(screen.getByLabelText("Medias por factor")).toHaveTextContent("3,20");
});
it("etiqueta puntuaciones y envíos como unidades distintas", () => {
  render(<VistaFactores datos={datos()} alCambiarGrupo={() => {}} />);
  expect(screen.getByRole("figure", { name: "Calificaciones de Amabilidad" })).toHaveTextContent("15 envíos · 20 calificaciones");
});

it("no dibuja el histograma de un factor por debajo del mínimo", () => {
  const corte = datos();
  corte.factores[0] = { ...corte.factores[0], media: null, n: 4 };
  render(<VistaFactores datos={corte} alCambiarGrupo={() => {}} />);
  expect(screen.queryByRole("figure", { name: "Calificaciones de Amabilidad" })).toBeNull();
  expect(screen.getByText("Muestra insuficiente para mostrar la distribución")).toBeVisible();
});

it("cambiar el factor cambia la distribución explorada", () => {
  const corte = datos();
  corte.factores.push({ id: "f2", nombre: "Solución", media: 4.8, n: 5, distribucion: { "4": 1, "5": 4 } });
  render(<VistaFactores datos={corte} alCambiarGrupo={() => {}} />);
  fireEvent.click(screen.getByRole("combobox", { name: "Factor que quieres explorar" }));
  fireEvent.click(screen.getByRole("option", { name: "Solución" }));
  expect(screen.getByRole("figure", { name: "Calificaciones de Solución" })).toHaveTextContent("5 envíos · 5 calificaciones");
  expect(screen.queryByRole("figure", { name: "Calificaciones de Amabilidad" })).toBeNull();
});
