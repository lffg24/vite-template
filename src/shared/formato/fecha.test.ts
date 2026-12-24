import { describe, expect, it } from "vitest";

import { formatearDia } from "./fecha";

describe("formatearDia", () => {
  it("no corre el día por la zona horaria", () => {
    expect(formatearDia("2026-12-12")).toMatch(/^12\b.*dic.*2026$/);
    expect(formatearDia("2027-01-01")).toMatch(/^1\b.*ene.*2027$/);
  });

  it("no inventa fechas", () => {
    for (const malo of [null, undefined, "", "ayer", "2026-02-30", "2026-12-12T10:00:00Z"]) {
      expect(formatearDia(malo)).toBe("—");
    }
  });
});
