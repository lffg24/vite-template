import { describe, expect, it } from "vitest";

import { GTC45, nivelesDelCruce, valorar } from "./valoracion";

describe("valoración GTC 45", () => {
  it("multiplica deficiencia por exposición y luego por consecuencia", () => {
    expect(valorar(GTC45, 6, 4, 60)).toMatchObject({ probabilidad: 24, nombreProbabilidad: "Muy alta", riesgo: 1440, nivel: "I", suspender: true });
  });

  it("respeta los bordes de cada nivel", () => {
    expect(valorar(GTC45, 6, 1, 100)).toMatchObject({ riesgo: 600, nivel: "I" });
    expect(valorar(GTC45, 6, 1, 25)).toMatchObject({ riesgo: 150, nivel: "II" });
    expect(valorar(GTC45, 2, 1, 60)).toMatchObject({ riesgo: 120, nivel: "III" });
    expect(valorar(GTC45, 2, 2, 10)).toMatchObject({ riesgo: 40, nivel: "III" });
    expect(valorar(GTC45, 2, 1, 10)).toMatchObject({ riesgo: 20, nivel: "IV" });
  });

  it("pide suspender desde 360 aunque el nivel sea II", () => {
    expect(valorar(GTC45, 2, 3, 60)).toMatchObject({ riesgo: 360, nivel: "II", suspender: true });
    expect(valorar(GTC45, 2, 2, 60)).toMatchObject({ riesgo: 240, nivel: "II", suspender: false });
  });

  it("con deficiencia baja no puntúa y queda en nivel IV", () => {
    expect(valorar(GTC45, 0, 4, 100)).toMatchObject({ probabilidad: null, riesgo: null, nivel: "IV", suspender: false });
  });

  it("dice los dos niveles de los cruces que no tienen uno solo", () => {
    expect(nivelesDelCruce(GTC45, "Alta", 10)).toEqual(["II", "III"]);
    expect(nivelesDelCruce(GTC45, "Baja", 60)).toEqual(["II", "III"]);
    expect(nivelesDelCruce(GTC45, "Baja", 10)).toEqual(["III", "IV"]);
    expect(nivelesDelCruce(GTC45, "Muy alta", 100)).toEqual(["I"]);
  });
});
