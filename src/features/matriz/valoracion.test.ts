import { describe, expect, it } from "vitest";

import { METODO } from "./ejemplo";
import { ejesDelMapa, nivelesDelCruce, valorar } from "./valoracion";

const v = (d: number, e: number, c: number) => valorar(METODO, { deficiencia: d, exposicion: e, consecuencia: c });

describe("vista previa de la valoración", () => {
  it("multiplica los pasos y respeta los bordes", () => {
    expect(v(6, 4, 60)).toMatchObject({ valor: 1440, nivel: "I", suspender: true, pasos: { probabilidad: { valor: 24, banda: "Muy alta" } } });
    expect(v(2, 3, 60)).toMatchObject({ valor: 360, nivel: "II", suspender: true });
    expect(v(2, 1, 10)).toMatchObject({ valor: 20, nivel: "IV", suspender: false });
  });

  it("un valor directo no puntúa y lo incompleto no se valora", () => {
    expect(valorar(METODO, { deficiencia: 0 })).toMatchObject({ nivel: "IV", valor: null });
    expect(valorar(METODO, { deficiencia: 6 })).toBeNull();
  });

  it("dice los dos niveles de los cruces que no tienen uno solo", () => {
    expect(ejesDelMapa(METODO)?.escala.codigo).toBe("consecuencia");
    expect(nivelesDelCruce(METODO, "Alta", 10)).toEqual(["II", "III"]);
    expect(nivelesDelCruce(METODO, "Muy alta", 100)).toEqual(["I"]);
  });
});
