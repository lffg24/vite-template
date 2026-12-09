import { expect, test } from "@playwright/test";

test("Focus conserva cero, navegación de teclado, reintento y movimiento reducido", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/auth/me", ruta => ruta.fulfill({ status: 401, body: "{}" }));
  await page.route("**/cx/publico/focus-qa", ruta => ruta.fulfill({ json: {
    titulo: "Experiencia de atención", presentacion: "demo", version: 1, contacto: null,
    preguntas: [
      { id: "a", tipo: "NPS_RELACIONAL", enunciado: "¿Nos recomendarías?", obligatorio: true },
      { id: "b", tipo: "CSAT", enunciado: "¿Cómo fue la atención?", obligatorio: true },
    ],
  } }));
  const envios: Record<string, unknown>[] = [];
  await page.route("**/cx/publico/focus-qa/respuestas", ruta => {
    envios.push(ruta.request().postDataJSON());
    return envios.length === 1 ? ruta.fulfill({ status: 503, body: "{}" }) :
      ruta.fulfill({ json: { id: "envio", version_id: "v1", repetido: false } });
  });
  await page.goto("/cx/focus-qa");
  const cero = page.getByRole("radio", { name: "0 de 10", exact: true });
  await expect(cero).not.toBeChecked();
  await cero.focus();
  await cero.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "1 de 10" })).toBeChecked();
  // Debe seguir en esta pregunta una vez vencida la pausa del autoavance.
  await page.waitForTimeout(650);
  await expect(page.getByText("Pregunta 1 de 2")).toBeVisible();
  await page.getByRole("radio", { name: "1 de 10" }).press("ArrowLeft");
  await expect(cero).toBeChecked();
  const controles = await page.locator(".focus-scale-option").evaluateAll(nodos => nodos.map(n => n.getBoundingClientRect().width));
  expect(Math.min(...controles)).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: testInfo.outputPath("focus-mobile.png"), fullPage: true });
  expect(await page.locator(".animate-entrada").evaluateAll(nodos => nodos.flatMap(n => n.getAnimations()).length)).toBe(0);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("radio", { name: "5 de 5" }).check();
  await page.getByRole("button", { name: "Anterior" }).click();
  await expect(cero).toBeChecked();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Enviar calificación" }).click();
  await expect(page.getByRole("alert")).toContainText("No pudimos guardar");
  await page.getByRole("button", { name: "Enviar calificación" }).click();
  await expect(page.getByRole("heading", { name: "Gracias por tu calificación" })).toBeVisible();
  expect(envios).toHaveLength(2);
  expect(envios[0]).toEqual(envios[1]);
  expect(envios[1].respuestas).toEqual([{ item_id: "a", valor: 0 }, { item_id: "b", valor: 5 }]);
});
