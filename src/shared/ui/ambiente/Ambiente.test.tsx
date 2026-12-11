import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { Ambiente, COMPOSICIONES, SuperficieAmbiente, type ComposicionAmbiente } from "./Ambiente";

// Lo que se prueba son las promesas de la capa, no su dibujo: que NUNCA entre en
// el arbol de accesibilidad ni en el foco, que no cree scroll, que cada
// composicion exista y que ninguna forma lleve un color escrito a mano.

const NOMBRES = Object.keys(COMPOSICIONES) as ComposicionAmbiente[];

describe("Ambiente", () => {
  it.each(NOMBRES)("la composición «%s» es decorativa y no recibe eventos", (c) => {
    const { container } = render(<Ambiente composicion={c} />);
    const capa = container.querySelector("[data-ambiente]") as HTMLElement;
    expect(capa).toHaveAttribute("aria-hidden", "true");
    expect(capa.className).toContain("pointer-events-none");
    // Recorta lo que se sale: una forma desplazada al borde no puede crear
    // scroll horizontal en el telefono.
    expect(capa.className).toContain("overflow-hidden");
    expect(capa.className).toContain("-z-10");
    expect(capa.className).toContain("print:hidden");
  });

  it("no ofrece nada al lector de pantalla ni al teclado", () => {
    const { container } = render(<Ambiente composicion="esquina" />);
    expect(container.querySelectorAll("a, button, input, [tabindex]").length).toBe(0);
    expect(container.querySelectorAll("svg:not([aria-hidden='true'])").length).toBe(0);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("la intensidad media y la oscura se eligen por clase, no por color", () => {
    const { container } = render(<Ambiente composicion="ola" intensidad="media" sobreOscuro />);
    const capa = container.querySelector("[data-ambiente]") as HTMLElement;
    expect(capa.className).toContain("ambiente-media");
    expect(capa.className).toContain("ambiente-oscuro");
    expect(capa.dataset.intensidad).toBe("media");
  });

  it("SuperficieAmbiente deja el contenido por encima y el contenedor aislado", () => {
    render(
      <SuperficieAmbiente composicion="hojas" data-testid="x">
        <p>Contenido</p>
      </SuperficieAmbiente>,
    );
    const texto = screen.getByText("Contenido");
    const raiz = texto.parentElement as HTMLElement;
    expect(raiz.className).toContain("isolate");
    expect(raiz.className).toContain("relative");
    expect(raiz.querySelector("[data-ambiente]")).not.toBeNull();
  });

  it("cada forma se pinta con tokens, nunca con un color escrito a mano", () => {
    const dir = __dirname;
    const fuentes = readdirSync(dir)
      .filter((f) => /\.(tsx|ts)$/.test(f) && !f.includes(".test."))
      .map((f) => [f, readFileSync(join(dir, f), "utf8")] as const);
    for (const [archivo, texto] of fuentes) {
      // Un hex o un rgb() no sabe en que tema esta: justo el defecto de los
      // bocetos originales. Los comentarios no cuentan.
      const sinComentarios = texto.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      expect(sinComentarios, `${archivo} escribe un color a mano`).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
      expect(sinComentarios, `${archivo} usa una imagen raster`).not.toMatch(/<img|\.png|\.webp|\.jpe?g/);
    }
  });
});
