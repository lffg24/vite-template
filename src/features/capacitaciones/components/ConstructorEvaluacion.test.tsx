import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ConstructorEvaluacion } from "./ConstructorEvaluacion";
import type { EvaluacionLeccion } from "@/types/capacitaciones";

it("conserva la pregunta abierta y sus correctas al editarla y eliminar una anterior", () => {
  const cambios = vi.fn();
  const inicial: EvaluacionLeccion = { nota_minima: 70, intentos_max: 2, preguntas: [
    { tipo: "OPCION_UNICA", enunciado: "Primera", opciones: ["A", "B"], correctas: [1], puntos: 2 },
    { tipo: "OPCION_MULTIPLE", enunciado: "Segunda", opciones: ["X", "Y", "Z"], correctas: [0, 1], puntos: 3 },
  ] };
  function Editor() {
    const [valor, cambiar] = useState(inicial);
    return <ConstructorEvaluacion valor={valor} alCambiar={v => { cambiar(v); cambios(v); }} />;
  }
  render(<Editor />);
  fireEvent.click(screen.getByRole("button", { name: /^Pregunta 2/ }));
  expect(screen.getByRole("button", { name: /^Pregunta 1/ })).toHaveAttribute("aria-expanded", "false");
  fireEvent.change(screen.getByRole("textbox", { name: "Enunciado de la pregunta 2" }), { target: { value: "Segunda editada" } });
  fireEvent.click(screen.getByRole("button", { name: "Eliminar la pregunta 1" }));
  expect(screen.getByRole("textbox", { name: "Enunciado de la pregunta 1" })).toHaveValue("Segunda editada");
  expect(cambios.mock.lastCall?.[0].preguntas[0]).toMatchObject({ correctas: [0, 1], puntos: 3, tipo: "OPCION_MULTIPLE" });
});
