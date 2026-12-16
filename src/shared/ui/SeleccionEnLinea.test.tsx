import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SeleccionEnLinea } from "./SeleccionEnLinea";

const OPCIONES = [
  { valor: "7", etiqueta: "Luis Freitez" },
  { valor: "9", etiqueta: "Ana Pérez" },
];

async function elegir(nombre: string) {
  fireEvent.click(screen.getByRole("combobox", { name: "Persona asignada" }));
  fireEvent.click(await screen.findByText(nombre));
}

describe("SeleccionEnLinea", () => {
  it("muestra la opción actual y al elegir otra guarda su valor", async () => {
    const guardar = vi.fn().mockResolvedValue(undefined);
    render(<SeleccionEnLinea etiqueta="Persona asignada" opciones={OPCIONES} valor="7" alGuardar={guardar} />);
    expect(screen.getByRole("combobox", { name: "Persona asignada" })).toHaveTextContent("Luis Freitez");
    await elegir("Ana Pérez");
    await waitFor(() => expect(guardar).toHaveBeenCalledWith("9"));
  });

  it("«Sin asignar» vacía el dato entregando null", async () => {
    const guardar = vi.fn().mockResolvedValue(undefined);
    render(<SeleccionEnLinea etiqueta="Persona asignada" opciones={OPCIONES} valor="7" textoSinValor="Sin asignar" alGuardar={guardar} />);
    await elegir("Sin asignar");
    await waitFor(() => expect(guardar).toHaveBeenCalledWith(null));
  });

  it("sin valor y con textoSinValor, ese texto es el mostrado", () => {
    render(<SeleccionEnLinea etiqueta="Persona asignada" opciones={OPCIONES} valor="" textoSinValor="Sin asignar" alGuardar={vi.fn()} />);
    expect(screen.getByRole("combobox", { name: "Persona asignada" })).toHaveTextContent("Sin asignar");
  });

  it("elegir lo que ya está seleccionado no guarda", async () => {
    const guardar = vi.fn();
    render(<SeleccionEnLinea etiqueta="Persona asignada" opciones={OPCIONES} valor="7" alGuardar={guardar} />);
    fireEvent.click(screen.getByRole("combobox", { name: "Persona asignada" }));
    fireEvent.click((await screen.findAllByText("Luis Freitez")).at(-1)!);
    expect(guardar).not.toHaveBeenCalled();
  });

  it("si guardar falla, el valor mostrado no cambia y el motivo se anuncia", async () => {
    const guardar = vi.fn().mockRejectedValue(new Error("Esa persona no es miembro del proyecto."));
    render(<SeleccionEnLinea etiqueta="Persona asignada" opciones={OPCIONES} valor="7" alGuardar={guardar} />);
    await elegir("Ana Pérez");
    expect(await screen.findByRole("alert")).toHaveTextContent("no es miembro del proyecto");
    const control = screen.getByRole("combobox", { name: "Persona asignada" });
    expect(control).toHaveTextContent("Luis Freitez");
    expect(control).toHaveAttribute("aria-invalid", "true");
  });

  it("un valor fuera de la lista se muestra con su texto y no se ofrece como opción elegible", async () => {
    render(<SeleccionEnLinea etiqueta="Cliente" opciones={OPCIONES} valor="x" valorVisible="Cliente de prueba" alGuardar={vi.fn()} />);
    expect(screen.getByRole("combobox", { name: "Cliente" })).toHaveTextContent("Cliente de prueba");
  });

  it("solo lectura muestra el texto sin control", () => {
    render(<SeleccionEnLinea etiqueta="Persona asignada" opciones={OPCIONES} valor="9" soloLectura alGuardar={vi.fn()} />);
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByText("Ana Pérez")).toBeInTheDocument();
  });
});
