import { expect, test } from "@playwright/test";

for (const width of [390, 768, 1024, 1440]) {
  test(`el regreso del constructor usa el kit y se alinea con la cabecera a ${width}px`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium", "El cambio reutiliza el enlace existente; esta comprobación visual se ejecuta una vez por ancho.");
    await page.setViewportSize({ width, height: 900 });
    await page.route("http://127.0.0.1:8000/**", ruta => {
      const path = new URL(ruta.request().url()).pathname;
      let json: unknown = {};
      if (path === "/auth/me") json = { id: 1, nombre: "QA CX", roles: ["SUPER_ADMIN"], permissions: [] };
      else if (path === "/acceso/navegacion") json = { destinos: ["/cx/encuestas"] };
      else if (path === "/cx/encuestas/123") json = { id: "123", codigo: "CX-01", titulo: "Servicio", borrador: [], contacto: null, versiones: [] };
      else json = { items: [], siguiente_cursor: null };
      return ruta.fulfill({ json });
    });
    await page.goto("/cx/encuestas/123/editar");
    const titulo = page.getByRole("heading", { name: "Constructor de encuesta" });
    const volver = page.getByRole("link", { name: "Volver a encuestas" });
    await expect(titulo).toBeVisible();
    const boton = await volver.boundingBox();
    const cabecera = await titulo.locator("xpath=ancestor::section[1]").boundingBox();
    expect(boton).not.toBeNull();
    expect(cabecera).not.toBeNull();
    expect(Math.abs(boton!.x - cabecera!.x)).toBeLessThanOrEqual(1);
    expect(boton!.y + boton!.height).toBeLessThan(cabecera!.y);
    expect(await volver.evaluate(nodo => getComputedStyle(nodo).borderTopWidth)).toBe("1px");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: testInfo.outputPath(`cx-volver-${width}.png`), fullPage: true });
    await volver.click();
    await expect(page).toHaveURL(/\/cx\/encuestas$/);
    await expect(page.getByRole("heading", { name: "Constructor de encuesta" })).toHaveCount(0);
  });
}
