import { describe, expect, it } from "vitest";

import { validarCorreo } from "./validacion";

describe("validarCorreo", () => {
  it.each(["ana@cliente.com", "a.b+c@sub.dominio.co", " luis@rel.co "])("acepta %s", (v) => {
    expect(validarCorreo(v)).toBeNull();
  });
  it.each(["sin-arroba", "a@b", "a b@c.com", "<x@y.com>", "a@@b.com", "x@y.com,z@w.com", "a@b.c", ""])("rechaza «%s»", (v) => {
    expect(validarCorreo(v)).toMatch(/no parece un correo/);
  });
  it("rechaza lo demasiado largo sin romper el mensaje", () => {
    expect(validarCorreo(`${"a".repeat(300)}@x.com`)).toMatch(/no parece un correo/);
  });
});
