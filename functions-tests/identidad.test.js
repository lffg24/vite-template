import test from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import { firmarIdentidad } from "../edge/identidad.js";

test("reemplaza firmas del cliente y firma método y URI exactos", async () => {
  const clave = randomBytes(32).toString("hex");
  const request = new Request("https://example.test/api/c/token", {
    method: "POST", headers: { "CF-Connecting-IP": "198.51.100.2" },
  });
  const headers = new Headers({ "X-Abril-IP": "203.0.113.1", "X-Abril-Signature": "falsa" });
  assert.equal(await firmarIdentidad(headers, request, "https://api.test/c/token?q=1", {
    PUBLIC_PERIMETER_HMAC_KEY: clave,
  }), true);
  const mensaje = [headers.get("X-Abril-Timestamp"), "198.51.100.2", "POST", "/c/token?q=1"].join("\n");
  assert.equal(headers.get("X-Abril-Signature"), createHmac("sha256", clave).update(mensaje).digest("hex"));
  assert.equal(headers.get("X-Abril-IP"), "198.51.100.2");
});

test("cierra captura sin identidad o clave y conserva rutas privadas", async () => {
  const request = new Request("https://example.test/api/c/token");
  const headers = new Headers({ "X-Abril-IP": "198.51.100.1" });
  assert.equal(await firmarIdentidad(headers, request, "https://api.test/c/token", {}), false);
  assert.equal(headers.has("X-Abril-IP"), false);
  assert.equal(await firmarIdentidad(headers, request, "https://api.test/psico", {}), true);
});
