import { expect, test, type Page } from "@playwright/test";

// WebKit en Windows puede exponer un viewport CSS menor por el escalado del SO.
// Normalizamos el tamaño efectivo; afirmar 1440 a partir del tamaño solicitado
// no probaría el breakpoint de escritorio ni la ausencia de desborde a 390.
async function viewportCss(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  const actual = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  if (actual.width !== width || actual.height !== height) {
    await page.setViewportSize({ width: Math.round(width * width / actual.width), height: Math.round(height * height / actual.height) });
  }
  // El escalado fraccional puede redondear viewport y scrollWidth a enteros distintos.
  // Se admite un píxel CSS, igual que en los recorridos públicos móviles del repositorio.
  await expect.poll(() => page.evaluate(ancho => Math.abs(innerWidth - ancho), width)).toBeLessThanOrEqual(1);
}

test("carga global ilustrada, acordeón exclusivo y preview público aislado", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    window.addEventListener("error", evento => { if (evento.message.includes("ResizeObserver")) console.error(evento.message); });
  });
  await viewportCss(page, 1440, 1000);
  const escrituras: string[] = [];
  const errores: string[] = [];
  page.on("pageerror", error => errores.push(error.message));
  page.on("console", msg => { if (msg.type() === "error" && msg.text().includes("ResizeObserver")) errores.push(msg.text()); });
  await page.route("http://127.0.0.1:8000/**", ruta => {
    if (ruta.request().method() !== "GET") escrituras.push(ruta.request().url());
    const path = new URL(ruta.request().url()).pathname;
    let json: unknown = { items: [], siguiente_cursor: null };
    if (path === "/auth/me") json = { id: 1, nombre: "QA CX", roles: ["SUPER_ADMIN"], permissions: [] };
    if (path === "/acceso/navegacion") json = { destinos: ["/cx/encuestas"] };
    if (path === "/cx/encuestas/123") json = { id: "123", codigo: "CX-01", titulo: "Servicio QA", contacto: null, versiones: [], borrador: [
      { tipo: "NPS_RELACIONAL", enunciado: "¿Recomendarías nuestro servicio?", obligatorio: true },
      { tipo: "FACTOR", factor_id: "f1", enunciado: "¿Cómo fue la atención?", obligatorio: false },
    ] };
    return ruta.fulfill({ json });
  });
  let liberar!: () => void;
  const espera = new Promise<void>(resolver => { liberar = resolver; });
  await page.route("**/src/pages/cx/ConstructorEncuestaCxPage.tsx*", async ruta => { await espera; await ruta.continue(); });
  await page.goto("/cx/encuestas/123/editar", { waitUntil: "domcontentloaded" });
  try {
    // React puede conservar el fallback anterior oculto durante la transición.
    // Se exige una única carga accesible; nunca se elige el primer spinner global.
    const carga = page.getByRole("status").filter({ hasText: "Preparando tu espacio" });
    await expect(carga).toHaveCount(1);
    await expect(carga).toBeVisible();
    const giro = carga.locator('[class*="animate-spin"]');
    await expect(giro).toHaveCount(1);
    await expect.poll(() => giro.evaluate(nodo => getComputedStyle(nodo).animationName)).not.toBe("none");
    await page.screenshot({ path: testInfo.outputPath("carga-modulo.png") });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(() => page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
    await expect.poll(() => giro.evaluate(nodo => getComputedStyle(nodo).animationName)).toBe("none");
  } finally {
    // Un fallo de aserción no deja pendiente el import hasta agotar el timeout.
    liberar();
  }
  // El import de Vite puede ser frío en este PC; no se cambia la latencia de la aplicación.
  await expect(page.getByRole("heading", { name: "Constructor de encuesta" })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: /^Factor 1/ }).focus();
  await page.getByRole("button", { name: /^Factor 1/ }).press("Enter");
  await expect(page.getByRole("button", { name: /^Indicador principal/ })).toHaveAttribute("aria-expanded", "false");
  const texto = page.getByRole("textbox", { name: "Pregunta *" });
  await texto.fill("¿Cómo fue la atención recibida?");
  await page.getByRole("button", { name: /^Indicador principal/ }).click();
  await page.getByRole("button", { name: /^Factor 1/ }).click();
  await expect(texto).toHaveValue("¿Cómo fue la atención recibida?");
  const preview = page.frameLocator('iframe[title="Vista previa móvil"]');
  await expect(preview.getByRole("radio", { name: "0 de 10", exact: true })).toBeVisible();
  await page.locator('iframe[title="Vista previa móvil"]').evaluate((nodo: HTMLIFrameElement) => {
    nodo.contentWindow?.addEventListener("error", evento => { if (evento.message.includes("ResizeObserver")) console.error(evento.message); });
  });
  expect(await page.locator('iframe[title="Vista previa móvil"]').evaluate((nodo: HTMLIFrameElement) => nodo.contentWindow?.innerWidth)).toBe(390);
  await preview.getByRole("radio", { name: "0 de 10", exact: true }).check();
  await expect(preview.getByText("Pregunta 2 de 2")).toBeVisible();
  await preview.getByRole("radio", { name: "5 de 5" }).check();
  await preview.getByRole("button", { name: "Enviar calificación" }).click();
  await expect(preview.getByRole("heading", { name: "Fin de la vista previa" })).toBeVisible();
  expect(escrituras).toEqual([]);
  await page.getByRole("button", { name: "Reiniciar vista previa" }).click();
  await expect(preview.getByText("Pregunta 1 de 2")).toBeVisible();
  for (const width of [390, 768, 1024, 1440]) {
    await viewportCss(page, width, 900);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: testInfo.outputPath(`editor-preview-${width}.png`), fullPage: true });
  }
  expect(errores).toEqual([]);
});


test("contacto habilitado exige identificación y autorización antes del envío", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await viewportCss(page, 390, 844);
  const envios: Record<string, unknown>[] = [];
  await page.route("**/auth/me", ruta => ruta.fulfill({ status: 401, body: "{}" }));
  await page.route("**/cx/publico/contacto-qa", ruta => ruta.fulfill({ json: {
    titulo: "Tu experiencia", version: 1, presentacion: "presentacion-qa",
    preguntas: [{ id: "p1", orden: 1, tipo: "CSAT", enunciado: "¿Cómo fue la atención?", obligatorio: true }],
    contacto: { pide_telefono: false, autorizacion: { clave: "autorizacion_datos_cx", texto_id: "texto-qa", version: 1, finalidad: "Contactarte sobre tu experiencia.", contenido: "Autorización de prueba para este recorrido." } },
  } }));
  await page.route("**/cx/publico/contacto-qa/respuestas", async ruta => {
    envios.push(ruta.request().postDataJSON());
    await ruta.fulfill({ json: { id: "envio-qa", version_id: "v1", repetido: false } });
  });
  await page.goto("/cx/contacto-qa");
  await page.getByRole("radio", { name: "5 de 5" }).check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByRole("heading", { name: "Completa tus datos de contacto" })).toBeVisible();
  await expect(page.getByRole("button", { name: /sin dejar mis datos/i })).toHaveCount(0);
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await page.getByLabel(/^Nombre/).fill("Persona de prueba");
  await page.getByLabel(/^Correo electrónico/).fill("persona@example.test");
  const politica = page.getByRole("link", { name: /leer la política de tratamiento de datos/i });
  await expect(politica).toHaveAttribute("href", "https://www.relconsilium.com/politica-tratamiento-de-datos");
  await page.context().route("https://www.relconsilium.com/politica-tratamiento-de-datos", ruta => ruta.fulfill({ contentType: "text/html; charset=utf-8", body: "<h1>Política institucional — prueba de navegación</h1>" }));
  const [ventanaPolitica] = await Promise.all([page.waitForEvent("popup"), politica.click()]);
  await expect(ventanaPolitica.getByRole("heading", { name: "Política institucional — prueba de navegación" })).toBeVisible();
  await ventanaPolitica.close();
  await expect(page.getByLabel(/^Nombre/)).toHaveValue("Persona de prueba");
  await expect(page.getByLabel(/^Correo electrónico/)).toHaveValue("persona@example.test");
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  // La política institucional es la referencia visible; no se repite el
  // contenido de prueba de una autorización anterior en la pantalla pública.
  await expect(page.getByText("Leer la autorización de esta encuesta")).toHaveCount(0);
  await expect(page.getByText("Autorización de prueba para este recorrido.")).toHaveCount(0);
  await page.getByRole("button", { name: "Enviar con mis datos" }).click();
  await expect(page.getByRole("alert")).toContainText("autorización");
  expect(envios).toHaveLength(0);
  for (const width of [390, 768, 1024, 1440]) {
    await viewportCss(page, width, 900);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: testInfo.outputPath(`contacto-${width}.png`), fullPage: true });
  }
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Enviar con mis datos" }).click();
  await expect(page.getByRole("heading", { name: "Gracias por tu calificación" })).toBeVisible();
  expect(envios).toHaveLength(1);
  expect(envios[0].contacto).toMatchObject({ nombre: "Persona de prueba", correo: "persona@example.test", consentimiento: true, texto_id_presentado: "texto-qa" });
});

test("ilustraciones CX acompañan la entrada sin desbordar ni sustituir datos", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.route("http://127.0.0.1:8000/**", ruta => {
    const path = new URL(ruta.request().url()).pathname;
    let json: unknown = { items: [], siguiente_cursor: null };
    if (path === "/auth/me") json = { id: 1, nombre: "QA CX", roles: ["SUPER_ADMIN"], permissions: [] };
    if (path === "/acceso/navegacion") json = { destinos: ["/cx/encuestas"] };
    return ruta.fulfill({ json });
  });
  await page.goto("/cx/encuestas");
  await expect(page.getByRole("heading", { name: "Aún no hay encuestas" })).toBeVisible();
  for (const width of [390, 768, 1024, 1440]) {
    await viewportCss(page, width, 900);
    const dibujo = page.locator("section").filter({ has: page.getByRole("heading", { name: "Encuestas", exact: true }) }).locator("img");
    if (width >= 1280) { await expect(dibujo).toBeVisible(); }
    else { await expect(dibujo).toBeHidden(); }
    await expect(page.getByRole("button", { name: "Nueva encuesta" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: testInfo.outputPath(`encuestas-ilustradas-${width}.png`), fullPage: true });
  }
});
