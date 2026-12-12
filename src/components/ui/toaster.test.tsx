import { describe, expect, it } from "vitest";

import { duracionAviso } from "./toaster";

// El tiempo que un aviso se queda en pantalla es una promesa de producto, no un
// detalle: un error que desaparece antes de leerse es un error perdido.

describe("duracionAviso", () => {
  it("cada tono tiene su tiempo y el error es el mas largo", () => {
    expect(duracionAviso("success")).toBe(4000);
    expect(duracionAviso(undefined)).toBe(5000);
    expect(duracionAviso("warning")).toBe(7000);
    expect(duracionAviso("destructive")).toBe(9000);
  });

  it("suma tiempo de lectura al texto largo, con tope", () => {
    expect(duracionAviso("success", { texto: 60 })).toBe(4000);
    expect(duracionAviso("success", { texto: 160 })).toBe(4000 + 100 * 35);
    expect(duracionAviso("destructive", { texto: 5000 })).toBe(15000);
  });

  it("un aviso con botón nunca baja de 10 s", () => {
    expect(duracionAviso("success", { conAccion: true })).toBe(10000);
    expect(duracionAviso("destructive", { conAccion: true })).toBe(10000);
    expect(duracionAviso("destructive", { conAccion: true, texto: 400 })).toBe(15000);
  });
});
