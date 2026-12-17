import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { Seleccion } from "./Seleccion";

it("delega la búsqueda al consumidor sin descartar coincidencias remotas", async () => {
  const buscar = vi.fn();
  render(<Seleccion aria-label="Área" opciones={[{ valor: "1", etiqueta: "Equipo central" }]} valor="" alCambiar={() => {}}
    buscable alBuscar={buscar} longitudMaximaBusqueda={80} />);
  fireEvent.click(screen.getByRole("combobox", { name: "Área" }));
  const entrada = screen.getByPlaceholderText("Buscar…");
  expect(entrada).toHaveAttribute("maxlength", "80");
  fireEvent.change(entrada, { target: { value: "logística" } });
  expect(buscar).toHaveBeenCalledWith("logística");
  expect(await screen.findByRole("option", { name: "Equipo central" })).toBeVisible();
});

const MUCHAS = Array.from({ length: 10 }, (_, i) => ({
  valor: `e${i}`,
  etiqueta: `Empresa ${i}`,
  descripcion: `NIT 90012${i}`,
}));

it("elige una opción y devuelve su valor", () => {
  const alCambiar = vi.fn();
  render(<Seleccion aria-label="Empresa" opciones={MUCHAS} valor="" alCambiar={alCambiar} />);
  fireEvent.click(screen.getByRole("combobox", { name: "Empresa" }));
  fireEvent.click(screen.getByRole("option", { name: /Empresa 3/ }));
  expect(alCambiar).toHaveBeenCalledWith("e3");
});

it("con más de siete opciones ofrece búsqueda y acota también por la descripción", () => {
  render(<Seleccion aria-label="Empresa" opciones={MUCHAS} valor="" alCambiar={() => {}} />);
  fireEvent.click(screen.getByRole("combobox", { name: "Empresa" }));
  fireEvent.change(screen.getByPlaceholderText("Buscar…"), { target: { value: "900127" } });
  expect(screen.getAllByRole("option")).toHaveLength(1);
  expect(screen.getByRole("option", { name: /Empresa 7/ })).toBeTruthy();
});

it("con pocas opciones no muestra el campo de búsqueda", () => {
  render(<Seleccion aria-label="Tipo" opciones={MUCHAS.slice(0, 3)} valor="e1" alCambiar={() => {}} />);
  const boton = screen.getByRole("combobox", { name: "Tipo" });
  expect(boton.textContent).toContain("Empresa 1");
  fireEvent.click(boton);
  expect(screen.queryByPlaceholderText("Buscar…")).toBeNull();
});

it("con registrarNuevo, la primera fila sigue visible aunque nada coincida y entrega lo escrito", () => {
  const alElegir = vi.fn();
  render(
    <Seleccion
      aria-label="Zona"
      opciones={MUCHAS.slice(0, 3)}
      valor=""
      alCambiar={() => {}}
      registrarNuevo={{ etiqueta: "Registrar nueva zona", alElegir }}
    />,
  );
  fireEvent.click(screen.getByRole("combobox", { name: "Zona" }));
  fireEvent.change(screen.getByPlaceholderText("Buscar…"), { target: { value: "Bodega fría" } });
  const nueva = screen.getByRole("option", { name: /Registrar nueva zona: «Bodega fría»/ });
  fireEvent.click(nueva);
  expect(alElegir).toHaveBeenCalledWith("Bodega fría");
});
