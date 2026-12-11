import { expect, test } from "@playwright/test";
import { viewportCss } from "./helpers/viewport";

// UI en tres motores con HTTP controlado. El recorrido real de QA y las
// pruebas PostgreSQL verifican aparte persistencia, permisos y auditoría.
for (const ancho of [390, 768, 1024, 1440]) {
  test(`visor privado CX a ${ancho}px`, async ({ page }, info) => {
    await viewportCss(page, ancho, 900);
    let revelaciones = 0;
    let lecturas = 0;
    let auditoriaFallida = true;
    const errores: string[] = [];
    page.on("pageerror", e => errores.push(e.message));
    const fila = { id: "respuesta", encuesta_id: "q", campana_id: "c", encuesta: "Encuesta de prueba", campana: "Atención sede centro", version: 1,
      enviado_en: "2026-12-11T13:00:00Z", tiene_contacto: true, tiene_comentario: true };
    await page.route("http://127.0.0.1:8000/**", ruta => {
      const path = new URL(ruta.request().url()).pathname;
      let json: unknown = { items: [], siguiente_cursor: null };
      if (path === "/auth/me") json = { id: 1, nombre: "QA CX", roles: ["SUPER_ADMIN"], permissions: [] };
      if (path === "/acceso/navegacion") json = { destinos: ["/cx/resultados"] };
      if (path === "/cx/resultados") json = {
        total_envios: 5, contactos: 1, periodo: { desde: "2026-12-01", hasta: "2026-12-11" }, n_minimo: 5,
        indicador_principal: { tipo: "CSAT", valor: 80, n: 5, distribucion: { "1": 1, "5": 4 } },
        indicadores: [{ tipo: "CSAT", valor: 80, n: 5, distribucion: { "1": 1, "5": 4 } }], comparacion: null,
        factores: [], palancas: [], mensual: [], desglose: { sede: [], servicio: [], punto: [], campana: [], encuesta: [] },
        trazas: [], opciones: { encuesta: [], campana: [], sede: [], servicio: [], punto: [] },
      };
      if (path === "/cx/respuestas") json = { items: [fila], siguiente_cursor: null };
      if (path === "/cx/respuestas/respuesta") json = { ...fila, puede_ver_contacto: true, puede_ver_comentario: true,
        preguntas: [{ orden: 1, tipo: "CSAT", enunciado: "¿Cómo fue la atención?", obligatorio: true, valor: 5 }] };
      if (path.endsWith("/respuesta/contacto")) {
        revelaciones++;
        if (auditoriaFallida) return ruta.fulfill({ status: 503, json: { detail: "No se pudo auditar la consulta" } });
        json = { nombre: "Persona sintética", correo: "persona@example.test", telefono: null, creado_en: fila.enviado_en };
      }
      if (path.endsWith("/respuesta/comentario")) {
        lecturas++;
        json = { id: "comentario", enviado_en: fila.enviado_en, enunciado: "Qué mejorarías", texto: null, vencido: true };
      }
      return ruta.fulfill({ json });
    });
    await page.goto("/cx/resultados?vista=respuestas");
    await page.getByRole("button", { name: /Ver respuesta del/ }).click();
    const panel = page.getByRole("dialog", { name: "Respuesta recibida" });
    await expect(panel.getByText("1. ¿Cómo fue la atención?")).toBeVisible();
    expect(revelaciones).toBe(0);
    expect(lecturas).toBe(0);
    await panel.getByRole("button", { name: "Revelar contacto" }).click();
    await expect(panel.getByRole("alert")).toContainText("No se pudo auditar la consulta");
    await expect(panel.getByText("persona@example.test")).toHaveCount(0);
    auditoriaFallida = false;
    await panel.getByRole("button", { name: "Reintentar consulta" }).click();
    await expect(panel.getByText("persona@example.test")).toBeVisible();
    await panel.getByRole("button", { name: "Leer comentario" }).click();
    await expect(panel.getByText("Texto retirado por retención.")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath(`respuesta-${ancho}.png`), fullPage: true });
    const consultasConfirmadas = revelaciones;
    await panel.getByRole("button", { name: "Cerrar" }).click();
    await expect(page.getByText("persona@example.test")).toHaveCount(0);
    await page.getByRole("button", { name: /Ver respuesta del/ }).click();
    await expect(page.getByRole("button", { name: "Revelar contacto" })).toBeVisible();
    expect(revelaciones).toBe(consultasConfirmadas);
    expect(errores).toEqual([]);
  });
}
