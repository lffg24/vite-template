import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LogoEmpresa, elegirLogo } from "./LogoEmpresa";

const todos = { principal: "/p.png", horizontal: "/h.png", sobreOscuro: "/o.png" };

describe("elegirLogo", () => {
  it("sin logos no hay nada que elegir", () => {
    expect(elegirLogo(null, "principal", "claro")).toBeNull();
    expect(elegirLogo({}, "horizontal", "oscuro")).toBeNull();
  });

  it("sobre fondo claro pide la variante de su forma", () => {
    expect(elegirLogo(todos, "principal", "claro")).toEqual({ url: "/p.png", enFicha: false });
    expect(elegirLogo(todos, "horizontal", "claro")).toEqual({ url: "/h.png", enFicha: false });
  });

  it("si falta una forma usa la otra", () => {
    expect(elegirLogo({ principal: "/p.png" }, "horizontal", "claro")?.url).toBe("/p.png");
    expect(elegirLogo({ horizontal: "/h.png" }, "principal", "claro")?.url).toBe("/h.png");
  });

  it("sobre fondo oscuro prefiere la variante para fondo oscuro, sin ficha", () => {
    expect(elegirLogo(todos, "horizontal", "oscuro")).toEqual({ url: "/o.png", enFicha: false });
  });

  it("sobre fondo oscuro y sin variante propia usa ficha blanca", () => {
    expect(elegirLogo({ principal: "/p.png" }, "principal", "oscuro")).toEqual({ url: "/p.png", enFicha: true });
  });
});

describe("LogoEmpresa", () => {
  it("sin logo dibuja las iniciales, con el nombre accesible", () => {
    render(<LogoEmpresa nombre="Aeropuertos del Oriente" />);
    expect(screen.getByRole("img", { name: "Aeropuertos del Oriente" })).toHaveTextContent("AD");
  });

  it("con logo dibuja la imagen con el nombre como alt", () => {
    render(<LogoEmpresa nombre="Frutas del Llano" logos={todos} />);
    expect(screen.getByRole("img", { name: "Frutas del Llano" })).toHaveAttribute("src", "/p.png");
  });

  it("decorativo no repite el nombre", () => {
    const { container } = render(<LogoEmpresa nombre="Frutas del Llano" logos={todos} decorativo />);
    expect(container.querySelector("img")).toHaveAttribute("alt", "");
  });

  it("si la imagen no carga, vuelve a las iniciales", () => {
    render(<LogoEmpresa nombre="Frutas del Llano" logos={todos} />);
    fireEvent.error(screen.getByRole("img", { name: "Frutas del Llano" }));
    expect(screen.getByRole("img", { name: "Frutas del Llano" })).toHaveTextContent("FD");
  });
});
