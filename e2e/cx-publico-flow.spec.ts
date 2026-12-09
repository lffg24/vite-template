import { devices, expect, test } from "@playwright/test";

const instrumento = {
  titulo: "Califica tu experiencia",
  version: 2,
  presentacion: "presentacion-de-prueba",
  preguntas: [
    { id: "11111111-1111-4111-8111-111111111111", orden: 1, tipo: "CSAT", enunciado: "¿Cómo fue la atención?", obligatorio: true },
    { id: "22222222-2222-4222-8222-222222222222", orden: 2, tipo: "NPS_RELACIONAL", enunciado: "¿Nos recomendarías?", obligatorio: true },
  ],
};

for (const ancho of [390, 1440]) {
  test(`el QR público permite calificar a ${ancho}px sin desbordar`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 844 });
    await page.route("**/auth/me", (ruta) => ruta.fulfill({ status: 401, body: "{}" }));
    await page.route("**/cx/publico/qr-estable", (ruta) => ruta.fulfill({ json: instrumento }));
    let enviado: Record<string, unknown> | null = null;
    await page.route("**/cx/publico/qr-estable/respuestas", async (ruta) => {
      enviado = ruta.request().postDataJSON();
      await ruta.fulfill({ json: { id: "envio-1", version_id: "version-2", repetido: false } });
    });

    await page.goto("/cx/qr-estable");
    await expect(page.getByRole("heading", { name: "Califica tu experiencia" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "5 de 5" })).toBeVisible();
    const ilustracion = page.locator('img[src*="feedback-rating"]');
    if (ancho >= 1024) {
      await expect(ilustracion).toBeVisible();
      expect(await ilustracion.evaluate((imagen: HTMLImageElement) => imagen.naturalWidth)).toBeGreaterThan(0);
    } else { await expect(ilustracion).toBeHidden(); }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(ancho);
    const altoAccion = await page.getByRole("button", { name: "Siguiente" }).evaluate((nodo) => nodo.getBoundingClientRect().height);
    expect(altoAccion).toBeGreaterThanOrEqual(56);

    await page.getByRole("button", { name: "Siguiente" }).click();
    await expect(page.getByRole("alert")).toContainText("Selecciona una respuesta");
    await page.getByRole("radio", { name: "5 de 5" }).check();
    await expect(page.getByRole("radio", { name: "10 de 10" })).toBeEnabled();
    await page.getByRole("radio", { name: "10 de 10" }).check();
    await expect(page.getByRole("radio", { name: "10 de 10" })).toBeChecked();
    await page.getByRole("button", { name: "Enviar calificación" }).click();

    await expect(page.getByRole("heading", { name: "Gracias por tu calificación" })).toBeVisible();
    await expect(page.locator('img[src*="satisfactorio"]')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(ancho);
    expect(enviado).toMatchObject({
      presentacion: instrumento.presentacion,
      respuestas: [
        { item_id: instrumento.preguntas[0].id, valor: 5 },
        { item_id: instrumento.preguntas[1].id, valor: 10 },
      ],
    });
  });
}

for (const viewport of [
  { nombre: "estrecho", width: 320, height: 568 },
  { nombre: "Android compacto", width: 360, height: 740 },
  { nombre: "móvil compacto", width: 375, height: 667 },
  { nombre: "iPhone", width: 393, height: 852 },
  { nombre: "tablet vertical", width: 768, height: 1024 },
  { nombre: "tablet horizontal", width: 1024, height: 768 },
  { nombre: "escritorio compacto", width: 1280, height: 800 },
  { nombre: "escritorio", width: 1440, height: 900 },
  { nombre: "escritorio amplio", width: 1920, height: 1080 },
]) {
  test(`la barra de acciones y el footer no se pisan en ${viewport.nombre} (${viewport.width}px)`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.route("**/auth/me", (ruta) => ruta.fulfill({ status: 401, body: "{}" }));
    await page.route("**/cx/publico/qr-estable", (ruta) => ruta.fulfill({ json: instrumento }));

    await page.goto("/cx/qr-estable");
    await expect(page.getByRole("heading", { name: "Califica tu experiencia" })).toBeVisible();
    const barra = page.getByTestId("barra-acciones-movil");
    const footer = page.locator("footer");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width + 1);
    const anchoCss = await page.evaluate(() => window.innerWidth);
    const posicionEsperada = anchoCss < 1024 ? "fixed" : "static";
    await expect.poll(() => barra.evaluate((element) => getComputedStyle(element).position)).toBe(posicionEsperada);

    if (anchoCss < 1024) {
      await page.getByRole("radio", { name: "5 de 5" }).check();
      await expect(page.getByRole("button", { name: "Anterior" })).toBeVisible();
      await expect(page.getByRole("radio", { name: "10 de 10" })).toBeEnabled();
      await expect.poll(async () => {
        const [altoBarra, paddingFooter] = await Promise.all([
          barra.evaluate((element) => element.getBoundingClientRect().height),
          footer.evaluate((element) => Number.parseFloat(getComputedStyle(element).paddingBottom)),
        ]);
        return Math.abs(altoBarra - paddingFooter);
      }).toBeLessThanOrEqual(1);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect.poll(() => footer.locator("p").evaluate((element) => element.getBoundingClientRect().bottom)).toBeLessThanOrEqual(
        await barra.evaluate((element) => element.getBoundingClientRect().top) + 1,
      );
      expect(await footer.evaluate((element) => getComputedStyle(element).paddingBottom)).not.toBe("0px");
      expect(await barra.evaluate((element) => getComputedStyle(element).bottom)).toBe("0px");
    } else {
      expect(await footer.evaluate((element) => getComputedStyle(element).paddingBottom)).toBe("0px");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    }
  });
}

for (const dispositivo of [
  { nombre: "iPhone Safari", motor: "webkit", perfil: devices["iPhone 13"] },
  { nombre: "Android Chrome", motor: "chromium", perfil: devices["Galaxy S9+"] },
]) {
  test(`la barra respeta área segura y footer en ${dispositivo.nombre}`, async ({ browser, browserName }, testInfo) => {
    test.skip(browserName !== dispositivo.motor, `Este perfil requiere ${dispositivo.motor}.`);
    const contexto = await browser.newContext(dispositivo.perfil);
    try {
      const page = await contexto.newPage();
      await page.route("**/auth/me", (ruta) => ruta.fulfill({ status: 401, body: "{}" }));
      await page.route("**/cx/publico/qr-estable", (ruta) => ruta.fulfill({ json: instrumento }));
      await page.goto(new URL("/cx/qr-estable", String(testInfo.project.use.baseURL)).toString());

      const barra = page.getByTestId("barra-acciones-movil");
      const footer = page.locator("footer");
      await expect(page.getByRole("heading", { name: "Califica tu experiencia" })).toBeVisible();
      expect(await barra.evaluate((element) => getComputedStyle(element).position)).toBe("fixed");
      await page.getByRole("radio", { name: "5 de 5" }).check();
      await expect(page.getByRole("radio", { name: "10 de 10" })).toBeEnabled();
      await expect.poll(async () => {
        const [altoBarra, paddingFooter] = await Promise.all([
          barra.evaluate((element) => element.getBoundingClientRect().height),
          footer.evaluate((element) => Number.parseFloat(getComputedStyle(element).paddingBottom)),
        ]);
        return Math.abs(altoBarra - paddingFooter);
      }).toBeLessThanOrEqual(1);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect.poll(() => footer.locator("p").evaluate((element) => element.getBoundingClientRect().bottom)).toBeLessThanOrEqual(
        await barra.evaluate((element) => element.getBoundingClientRect().top) + 1,
      );
      // WebKit puede redondear una fracción CSS al siguiente píxel en un perfil
      // móvil con escala de pantalla. Se compara con el ancho CSS del dispositivo.
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        (dispositivo.perfil.screen?.width ?? dispositivo.perfil.viewport.width) + 1,
      );
    } finally {
      await contexto.close();
    }
  });
}
