import { expect, test } from "@playwright/test";
import { viewportCss } from "./helpers/viewport";

// Navegador real y HTTP controlado. No sustituye las pruebas de persistencia,
// permisos y concurrencia ejecutadas contra PostgreSQL en el backend.
const marca = { nombre: "Cliente de prueba", logos: { horizontal: "/marca/logo/fixture.png" } };
const logo = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="100"><rect width="480" height="100" rx="12" fill="white"/><text x="8" y="68" font-family="Arial" font-size="56" fill="black">CLIENTE QA</text></svg>';

for (const ancho of [390, 768, 1024, 1440, 1920]) {
  for (const modulo of ["cx", "capacitaciones"]) {
    test(`marca pública ${modulo} a ${ancho}px`, async ({ page }, info) => {
      await viewportCss(page, ancho, 900);
      await page.route("http://127.0.0.1:8000/**", ruta => {
        const path = new URL(ruta.request().url()).pathname;
        if (path === "/auth/me") return ruta.fulfill({ status: 401, json: {} });
        if (path === "/marca/logo/fixture.png") return ruta.fulfill({ contentType: "image/svg+xml", body: logo });
        if (path === "/cx/publico/marca-qa") return ruta.fulfill({ json: { titulo: "Tu experiencia con nosotros", version: 1, presentacion: "presentacion-qa",
          contacto: null, marca_empresa: marca, preguntas: [{ id: "p1", orden: 1, tipo: "CSAT", enunciado: "¿Cómo fue la atención?", obligatorio: true }] } });
        if (path === "/c/marca-qa") return ruta.fulfill({ json: { curso: "Inducción general", empresa: marca.nombre, marca_empresa: marca,
          numero_version: 1, lecciones: 2, duracion_estimada_min: 20, textos: [], exige_invitacion: false } });
        return ruta.fulfill({ json: {} });
      });
      await page.goto(modulo === "cx" ? "/cx/marca-qa" : "/c/marca-qa");
      const cabecera = page.locator("header");
      const imagen = cabecera.getByAltText(marca.nombre);
      await expect(imagen).toBeVisible();
      await expect.poll(() => imagen.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
      await expect(cabecera.getByText(modulo === "cx" ? "Encuesta" : "Capacitación", { exact: true })).toBeVisible();
      await expect(page.locator("footer").getByAltText("ABRIL360")).toBeAttached();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      await page.screenshot({ path: info.outputPath(`marca-${modulo}-${ancho}.png`), fullPage: true });
      // La ausencia o fallo del recurso no deja una imagen rota.
      await imagen.evaluate((i: HTMLImageElement) => i.dispatchEvent(new Event("error")));
      await expect(cabecera.getByAltText("ABRIL360")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    });
  }
  test(`análisis automático de comentarios a ${ancho}px`, async ({ page }, info) => {
    await viewportCss(page, ancho, 1000);
    let escrituras = 0;
    let temaFiltrado = false;
    const errores: string[] = [];
    page.on("pageerror", e => errores.push(e.message));
    await page.route("http://127.0.0.1:8000/**", ruta => {
      const url = new URL(ruta.request().url());
      if (ruta.request().method() !== "GET") escrituras++;
      let json: unknown = { items: [], siguiente_cursor: null };
      if (url.pathname === "/auth/me") json = { id: 1, nombre: "QA CX", roles: ["SUPER_ADMIN"], permissions: [] };
      if (url.pathname === "/acceso/navegacion") json = { destinos: ["/cx/resultados"] };
      if (url.pathname === "/cx/resultados") json = {
        total_envios: 10, contactos: 0, periodo: { desde: "2026-12-01", hasta: "2026-12-10" }, n_minimo: 5,
        indicador_principal: { tipo: "CSAT", valor: 80, n: 10, distribucion: { "1": 2, "5": 8 } },
        indicadores: [{ tipo: "CSAT", valor: 80, n: 10, distribucion: { "1": 2, "5": 8 } }], comparacion: null,
        factores: [], palancas: [], mensual: [], desglose: { sede: [], servicio: [], punto: [], campana: [], encuesta: [] },
        trazas: [], opciones: { encuesta: [], campana: [], sede: [], servicio: [], punto: [] },
      };
      if (url.pathname === "/cx/resultados/comentarios") {
        temaFiltrado ||= url.searchParams.get("tema_id") === "t1";
        json = { items: [{ id: "c1", enviado_en: "2026-12-10T12:00:00Z", enunciado: "Qué mejorarías", texto: "La espera fue larga. Más personal.", vencido: false }], siguiente_cursor: null, ofrecidos: 10, con_comentario: 6, participacion: 60, n_minimo: 5 };
      }
      if (url.pathname === "/cx/resultados/comentarios/analitica") json = {
        metodo: "GEMINI", ia_habilitada: true, modo: "FREE_SYNTHETIC", errores: 0, agotados: 0, oportunidades: 2, recibidos: 6, elegibles: 6, caducados: 0, revisados: 5,
        pendientes: 1, cobertura: 83.33, sugerencias: 2, n_minimo: 5, analizados_sinteticos: 5,
        tonos: [{ tono: "NEGATIVO", n: 5, porcentaje: 100 }], temas: [{ id: "t1", nombre: "Espera", n: 5, negativos: 5, porcentaje: 100 }],
        intenciones: [{ intencion: "SUGERENCIA", n: 2 }], mensual: [{ mes: "2026-12", comentarios: 6, revisados: 5, negativos: 5, porcentaje_negativo: 100 }],
        aspectos: [{ id: "t1", nombre: "Atención del personal", n_comentarios: 5, n_valoraciones: 6,
          tonos: [{ tono: "POSITIVO", n: 4, porcentaje: 66.67 }, { tono: "NEGATIVO", n: 2, porcentaje: 33.33 }] }],
        propuestas_total: 2, propuestas_recientes: [{ comentario_id: "c1", envio_id: "envio1", numero: 1, enviado_en: "2026-12-10T12:00:00Z",
          propuesta: "Evaluar la capacidad de atención", evidencia: "Más personal." }],
      };
      if (url.pathname === "/cx/resultados/comentarios/c1/analisis") {
        json = { metodo: "GEMINI", estado: "COMPLETADO", motivo: null, modelo: "gemini-3.1-flash-lite", politica: "cx-es-v1", modo: "FREE_SYNTHETIC", sintetico: true, analizado_en: "2026-12-11T12:00:00Z",
          resultado: { tono: "NEGATIVO", evidencia_tono: "La espera fue larga.", aspectos: [{ tema: "Espera", tono: "NEGATIVO", evidencia: "La espera fue larga." }],
            intenciones: ["SUGERENCIA"], sugerencia_explicita: "Más personal.", oportunidades: [{ propuesta: "Evaluar la capacidad de atención", evidencia: "Más personal." }] } };
      }
      return ruta.fulfill({ json });
    });
    await page.goto("/cx/resultados?vista=comentarios");
    await expect(page.getByRole("heading", { name: "Qué dicen los comentarios" })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("5 análisis de prueba", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Distribución del tono")).toBeAttached();
    await expect(page.getByLabel("Comentarios disponibles por mes")).toBeAttached();
    await expect(page.getByRole("button", { name: "Comprobar comentarios del tema" })).toBeAttached();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath(`analisis-${ancho}.png`), fullPage: true });
    await page.getByLabel("Comentarios disponibles por mes").scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath(`tablero-viewport-${ancho}.png`) });
    await page.getByRole("tab", { name: "Aspectos (ABSA)" }).click();
    await expect(page).toHaveURL(/analisis=aspectos/);
    await expect(page.getByRole("tab", { name: "Aspectos (ABSA)" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("Comentarios disponibles por mes")).toHaveCount(0);
    await expect(page.getByLabel("Valoraciones de Atención del personal")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath(`aspectos-${ancho}.png`), fullPage: true });
    await page.getByRole("tab", { name: "Oportunidades", exact: true }).click();
    await expect(page).toHaveURL(/analisis=oportunidades/);
    await expect(page.getByRole("tab", { name: "Oportunidades", exact: true })).toHaveAttribute("aria-selected", "true");
    await page.getByRole("button", { name: "Abrir análisis y evidencia" }).click();
    const evidenciaPropuesta = page.getByRole("dialog", { name: "Análisis y evidencia del comentario" });
    await expect(evidenciaPropuesta.getByText("Evaluar la capacidad de atención", { exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(evidenciaPropuesta).not.toBeVisible();
    await page.getByRole("tab", { name: "Resumen", exact: true }).last().click();
    await expect(page.getByRole("tab", { name: "Resumen", exact: true }).last()).toHaveAttribute("aria-selected", "true");
    await page.getByRole("button", { name: /Espera.*Ver evidencia/ }).click();
    await expect.poll(() => temaFiltrado).toBe(true);
    await expect(page).toHaveURL(/tema_comentario=t1/);
    await page.getByRole("button", { name: "Leer comentario" }).click();
    const panel = page.getByRole("dialog", { name: "Comentario recibido" });
    await expect(panel.getByText("La espera fue larga. Más personal.")).toBeVisible();
    await expect(panel.getByText("Tono general · Negativo", { exact: true })).toBeVisible();
    await expect(panel.getByText("Evaluar la capacidad de atención", { exact: true })).toBeVisible();
    await expect(panel.getByRole("textbox")).toHaveCount(0);
    await expect(panel.getByRole("button", { name: "Guardar revisión" })).toHaveCount(0);
    expect(escrituras).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath(`revision-${ancho}.png`), fullPage: true });
    await page.keyboard.press("Escape");
    await expect(panel).not.toBeVisible();
    expect(errores).toEqual([]);
  });
}
