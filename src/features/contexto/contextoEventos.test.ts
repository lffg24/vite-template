import { afterEach, describe, expect, it, vi } from "vitest";

import {
  alRomperseContexto,
  debeAfirmarContexto,
  emitirContextoRoto,
  fijarEmpresaActiva,
  hayCambiosSinGuardar,
  leerEmpresaActiva,
  registrarGuardaCambios,
} from "./contextoEventos";

afterEach(() => fijarEmpresaActiva(null));

describe("a qué peticiones se les afirma la empresa activa", () => {
  it.each([
    "/capacitaciones/cursos",
    "/capacitaciones/contexto",
    "/hseq/evaluaciones/x",
    "/hseq",
    "/cx/encuestas",
    "/sgsst/peligros/matrices",
    "/documentos",
    "/estructura/areas",
    "/empresa/marca/PRINCIPAL",
  ])(
    "afirma en %s",
    (ruta) => expect(debeAfirmarContexto(ruta)).toBe(true)
  );

  it.each([
    "/psicosocial/aplicaciones/",
    "/reportes/psico/oficial/aplicaciones",
    "/psico/empresas",
    "/auth/me",
    "/usuarios",
    "/habilitacion",
  ])("NO afirma en %s (psicosocial y lo ajeno quedan como estaban)", (ruta) => {
    expect(debeAfirmarContexto(ruta)).toBe(false);
  });

  it("no afirma al listar ni al cambiar: así se repara una pestaña desactualizada", () => {
    expect(debeAfirmarContexto("/acceso/contextos")).toBe(false);
    expect(debeAfirmarContexto("/acceso/contexto")).toBe(false);
  });

  it("no confunde prefijos parecidos", () => {
    expect(debeAfirmarContexto("/capacitacionesx")).toBe(false);
    expect(debeAfirmarContexto("/hseqx/y")).toBe(false);
    expect(debeAfirmarContexto(undefined)).toBe(false);
  });

  it("acepta URL absoluta", () => {
    expect(debeAfirmarContexto("https://api.ejemplo.test/capacitaciones/cursos")).toBe(true);
    expect(debeAfirmarContexto("https://api.ejemplo.test/psicosocial/x")).toBe(false);
  });
});

describe("empresa activa fuera de React", () => {
  it("se fija y se lee", () => {
    expect(leerEmpresaActiva()).toBeNull();
    fijarEmpresaActiva("e1");
    expect(leerEmpresaActiva()).toBe("e1");
  });
});

describe("avisos de contexto roto", () => {
  it("llegan a quien escucha y se puede dejar de escuchar", () => {
    const oyente = vi.fn();
    const baja = alRomperseContexto(oyente);
    emitirContextoRoto("desfasado");
    baja();
    emitirContextoRoto("revocado");
    expect(oyente).toHaveBeenCalledTimes(1);
    expect(oyente).toHaveBeenCalledWith("desfasado");
  });
});

describe("guardas de cambios sin guardar", () => {
  it("basta que una diga que sí, y desaparece al darse de baja", () => {
    expect(hayCambiosSinGuardar()).toBe(false);
    const bajaLimpia = registrarGuardaCambios(() => false);
    const bajaSucia = registrarGuardaCambios(() => true);
    expect(hayCambiosSinGuardar()).toBe(true);
    bajaSucia();
    expect(hayCambiosSinGuardar()).toBe(false);
    bajaLimpia();
  });
});
