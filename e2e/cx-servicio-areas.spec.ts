import { expect, test, type Page } from "@playwright/test";

async function preparar(page: Page, fallaAsignacion = false) {
  const servicio = { id: "srv-1", codigo: "SRV-01", nombre: "Atención presencial", sector: "Clasificación histórica", activo: true, creado_en: "", actualizado_en: "" };
  const areas = [
    { id: 1, nombre: "Operaciones", activo: true, descripcion: null },
    { id: 2, nombre: "Calidad", activo: true, descripcion: null },
  ];
  const creados: typeof servicio[] = [];
  const escrituras: { ruta: string; datos: Record<string, unknown> }[] = [];
  let primerFallo = fallaAsignacion;
  await page.route("http://127.0.0.1:8000/**", async route => {
    const url = new URL(route.request().url());
    const ruta = url.pathname;
    const metodo = route.request().method();
    let json: unknown = { items: [], siguiente_cursor: null };
    if (metodo !== "GET") {
      const datos = route.request().postDataJSON() as Record<string, unknown>;
      escrituras.push({ ruta, datos });
      if (ruta === "/cx/catalogos/areas") {
        const area = { id: 90, nombre: String(datos.nombre), activo: true, descripcion: null };
        areas.push(area); json = area;
      } else if (ruta === "/cx/catalogos/servicios") {
        const creado = { ...servicio, ...datos, id: "srv-nuevo" } as typeof servicio;
        creados.push(creado); json = creado;
      } else if (ruta.endsWith("/areas")) {
        if (primerFallo) { primerFallo = false; return route.fulfill({ status: 503, json: { detail: "Asignación temporalmente no disponible" } }); }
        json = { servicio_id: ruta.split("/")[4], ...datos, items: [] };
      } else json = { ...servicio, ...datos, id: ruta.split("/").at(-1) };
    } else if (ruta === "/auth/me") json = { id: 1, nombre: "QA CX", roles: ["SUPER_ADMIN"], permissions: [] };
    else if (ruta === "/acceso/navegacion") json = { destinos: ["/cx/configuracion/contextos"] };
    else if (ruta === "/cx/catalogos/servicios") json = { items: [servicio, ...creados], siguiente_cursor: null };
    else if (ruta === "/cx/catalogos/areas") json = { items: areas.filter(a => a.nombre.toLowerCase().includes((url.searchParams.get("buscar") ?? "").toLowerCase())), siguiente_cursor: null };
    else if (ruta.endsWith("/areas")) json = { servicio_id: servicio.id, principal_area_id: 2, colaboradora_area_ids: [1], items: [
      { area_id: 2, nombre: "Calidad", tipo_responsabilidad: "principal" },
      { area_id: 1, nombre: "Operaciones", tipo_responsabilidad: "colaboradora" },
    ] };
    await route.fulfill({ json });
  });
  return escrituras;
}

async function viewport(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  const actual = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }));
  if (actual.w !== width) await page.setViewportSize({ width: Math.round(width * width / actual.w), height: Math.round(900 * 900 / actual.h) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
}

for (const width of [390, 768, 1024, 1440]) {
  test(`servicio con área existente o nueva, sin Sector, a ${width}px`, async ({ page }, info) => {
    const escrituras = await preparar(page);
    const errores: string[] = [];
    page.on("pageerror", e => errores.push(e.message));
    await page.goto("/cx/configuracion/contextos");
    await viewport(page, width);
    await page.getByRole("button", { name: "Servicios", exact: true }).click();
    await page.getByRole("button", { name: "Nuevo servicio" }).click();
    await page.getByLabel("Código *").fill("SRV-02");
    await page.getByLabel("Nombre *", { exact: true }).fill("Servicio de prueba");
    await page.getByRole("combobox", { name: "Área responsable" }).click();
    await page.getByPlaceholder("Buscar área por nombre…").fill("Seguridad laboral");
    await page.getByRole("option", { name: /Crear nueva área/ }).click();
    const nombreArea = page.getByLabel("Nombre del área *");
    await expect(nombreArea).toHaveValue("Seguridad laboral");
    await nombreArea.press("Enter");
    await expect(page.getByRole("combobox", { name: "Área responsable" })).toContainText("Seguridad laboral");
    expect(escrituras.filter(e => e.ruta === "/cx/catalogos/servicios")).toHaveLength(0);
    await page.getByRole("button", { name: "Guardar", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Nuevo servicio" })).toBeHidden();
    const asignaciones = escrituras.filter(e => e.ruta.endsWith("/areas") && e.ruta.includes("/servicios/"));
    expect(asignaciones).toHaveLength(1);
    expect(asignaciones[0].datos).toEqual({ principal_area_id: 90, colaboradora_area_ids: [] });

    await page.getByRole("button", { name: "Editar", exact: true }).first().click();
    await expect(page.getByRole("combobox", { name: "Área responsable" })).toContainText("Calidad");
    await expect(page.getByLabel("Operaciones", { exact: true })).toBeChecked();
    await expect(page.getByText("Sector", { exact: true })).toHaveCount(0);
    await page.getByLabel("Nombre *", { exact: true }).fill("Atención presencial actualizada");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath(`servicio-area-${width}.png`), fullPage: true });
    await page.getByRole("button", { name: "Guardar", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Editar servicio" })).toBeHidden();
    expect(escrituras.find(e => e.ruta === "/cx/catalogos/servicios/srv-1")?.datos).toEqual({ nombre: "Atención presencial actualizada", sector: "Clasificación histórica" });
    expect(escrituras.filter(e => e.ruta.endsWith("/areas") && e.ruta.includes("/servicios/"))).toHaveLength(1);
    expect(errores).toEqual([]);
  });
}

test("un fallo parcial conserva el ID y el área al reintentar", async ({ page }) => {
  const escrituras = await preparar(page, true);
  await page.goto("/cx/configuracion/contextos");
  await page.getByRole("button", { name: "Servicios", exact: true }).click();
  await page.getByRole("button", { name: "Nuevo servicio" }).click();
  await page.getByLabel("Código *").fill("SRV-02");
  await page.getByLabel("Nombre *", { exact: true }).fill("Servicio de prueba");
  await page.getByRole("combobox", { name: "Área responsable" }).click();
  await page.getByRole("option", { name: "Operaciones", exact: true }).click();
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("El servicio quedó guardado");
  await expect(page.getByRole("combobox", { name: "Área responsable" })).toContainText("Operaciones");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Editar servicio" })).toBeHidden();
  expect(escrituras.filter(e => e.ruta === "/cx/catalogos/servicios")).toHaveLength(1);
  expect(escrituras.filter(e => e.ruta === "/cx/catalogos/servicios/srv-nuevo/areas")).toHaveLength(2);
});
