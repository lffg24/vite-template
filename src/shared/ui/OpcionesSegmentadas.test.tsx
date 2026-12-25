import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OpcionesSegmentadas } from "./OpcionesSegmentadas";

const opciones = [
  { valor: "si", etiqueta: "Cumple" },
  { valor: "no", etiqueta: "No cumple" },
] as const;

describe("OpcionesSegmentadas", () => {
  it("es un grupo de radios con el nombre de la pregunta", () => {
    const alCambiar = vi.fn();
    render(<OpcionesSegmentadas leyenda="¿Salidas libres?" opciones={opciones} valor={null} alCambiar={alCambiar} />);
    expect(screen.getByRole("group", { name: "¿Salidas libres?" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Cumple" })).not.toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "No cumple" }));
    expect(alCambiar).toHaveBeenCalledWith("no");
  });

  it("marca la elegida y dos preguntas no comparten grupo", () => {
    render(
      <>
        <OpcionesSegmentadas leyenda="Uno" opciones={opciones} valor="si" alCambiar={() => {}} />
        <OpcionesSegmentadas leyenda="Dos" opciones={opciones} valor="no" alCambiar={() => {}} />
      </>,
    );
    const [a, b] = screen.getAllByRole<HTMLInputElement>("radio", { name: "Cumple" });
    expect(a).toBeChecked();
    expect(a.name).not.toBe(b.name);
  });

  it("deshabilitado bloquea todas", () => {
    render(<OpcionesSegmentadas leyenda="Uno" opciones={opciones} valor="si" alCambiar={() => {}} deshabilitado />);
    screen.getAllByRole("radio").forEach((r) => expect(r).toBeDisabled());
  });
});
