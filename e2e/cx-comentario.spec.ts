import { expect, test } from "@playwright/test";
import { viewportCss } from "./helpers/viewport";

// Integración de UI con contrato HTTP controlado. La persistencia, FK y
// transacción se prueban por separado en PostgreSQL real, sin simular el motor.
const formulario = {
  titulo: "Servicio de prueba", version: 1, presentacion: "presentacion-de-prueba",
  preguntas: [{ id: "item-1", orden: 1, tipo: "CSAT", enunciado: "¿Cómo fue la atención?", obligatorio: true }],
  contacto: null,
  pregunta_texto: { id: "texto-1", enunciado: "¿Qué destacarías o mejorarías?", max_caracteres: 1000, retencion_dias: 30 },
};

for (const ancho of [390, 768, 1024, 1440]) {
  for (const texto of ["", "La atención fue amable, pero la espera fue larga. 🙂"]) {
    test(`comentario ${texto ? "escrito" : "omitido"} a ${ancho}px`, async ({ page }, info) => {
      await viewportCss(page, ancho, 852);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.route("**/auth/me", r => r.fulfill({ status: 401, json: {} }));
      await page.route("**/cx/publico/comentario-qa", r => r.fulfill({ json: formulario }));
      const enviados: unknown[] = [];
      await page.route("**/cx/publico/comentario-qa/respuestas", r => {
        enviados.push(r.request().postDataJSON());
        return r.fulfill({ json: { id: "envio-1", version_id: "version-1", repetido: false } });
      });
      await page.goto("/cx/comentario-qa");
      await page.getByRole("radio", { name: "5 de 5" }).check();
      const campo = page.getByRole("textbox", { name: "Tu comentario (opcional)" });
      await expect(campo).toBeVisible();
      await campo.fill(texto);
      await expect(page.getByText(`${Array.from(texto).length} / 1000 caracteres`)).toBeVisible();
      await page.getByRole("button", { name: "Anterior", exact: true }).click();
      await expect(page.getByRole("radio", { name: "5 de 5" })).toBeChecked();
      await page.getByRole("button", { name: "Siguiente" }).click();
      await expect(campo).toHaveValue(texto);
      expect(enviados).toHaveLength(0);
      const medidas = await campo.evaluate(nodo => ({ izquierda: nodo.getBoundingClientRect().left,
        derecha: nodo.getBoundingClientRect().right, ancho: innerWidth, scroll: document.documentElement.scrollWidth }));
      expect(medidas.scroll).toBeLessThanOrEqual(medidas.ancho + 1);
      expect(medidas.izquierda).toBeGreaterThanOrEqual(0);
      expect(medidas.derecha).toBeLessThanOrEqual(medidas.ancho + 1);
      await page.screenshot({ path: info.outputPath("pregunta-abierta.png"), fullPage: true });
      await page.getByRole("button", { name: "Enviar calificación" }).click();
      await expect(page.getByRole("heading", { name: "Gracias por tu calificación" })).toBeVisible();
      expect(enviados).toHaveLength(1);
      expect(enviados[0]).toMatchObject({ respuestas: [{ item_id: "item-1", valor: 5 }], comentario: { pregunta_id: "texto-1", texto } });
    });
  }
}
