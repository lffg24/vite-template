import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it, vi } from "vitest";

import { SeleccionVarios } from "./SeleccionVarios";

const LISTA = ["Guardas", "Pausas activas", "Ninguno específico"];

function Caso({ alNuevo = () => {} }: { alNuevo?: (b: string) => void }) {
  const [v, setV] = useState<string[]>([]);
  return (
    <SeleccionVarios
      etiqueta="Control en la fuente"
      opciones={LISTA}
      valores={v}
      alCambiar={setV}
      registrarNuevo={{ etiqueta: "Registrar nuevo control", alElegir: alNuevo }}
    />
  );
}

it("agrega valores como fichas, sin repetirlos en la lista, y se quitan", () => {
  render(<Caso />);
  fireEvent.click(screen.getByRole("combobox", { name: "Control en la fuente" }));
  fireEvent.click(screen.getByRole("option", { name: "Guardas" }));
  expect(screen.getByRole("list", { name: "Control en la fuente: elegidos" }).textContent).toContain("Guardas");
  fireEvent.click(screen.getByRole("combobox", { name: "Control en la fuente" }));
  expect(screen.queryByRole("option", { name: "Guardas" })).toBeNull();
  fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
  fireEvent.click(screen.getByRole("button", { name: "Quitar Guardas" }));
  expect(screen.queryByRole("list", { name: "Control en la fuente: elegidos" })).toBeNull();
});

it("ofrece registrar uno nuevo con lo que se escribió", () => {
  const alNuevo = vi.fn();
  render(<Caso alNuevo={alNuevo} />);
  fireEvent.click(screen.getByRole("combobox", { name: "Control en la fuente" }));
  fireEvent.change(screen.getByPlaceholderText("Buscar…"), { target: { value: "Barandas" } });
  fireEvent.click(screen.getByRole("option", { name: /Registrar nuevo control: «Barandas»/ }));
  expect(alNuevo).toHaveBeenCalledWith("Barandas");
});
