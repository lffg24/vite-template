import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// Opt-in contra la única QA. Instrumentos sintéticos separados del piloto de
// métricas para que repetir la captura no altere sus cifras de control.
const habilitado = process.env.RUN_QA_CX_CIERRE === "1";
type Instrumento = { tipo: string; titulo: string; pregunta: string; escala: number; minimo: number; contacto: boolean; url: string };
const instrumentos: Instrumento[] = habilitado
  ? JSON.parse(readFileSync(process.env.CX_QA_CIERRE_FIXTURES ?? "", "utf8"))
  : [];

test.describe("CX real: escalas, avance, comentario y contacto", () => {
  test.skip(!habilitado, "Requiere fixtures sintéticos locales y habilitación explícita.");
  for (const instrumento of instrumentos) for (const valor of [instrumento.minimo, instrumento.escala]) {
    test(`${instrumento.tipo}, extremo ${valor}`, async ({ page }, info) => {
      test.setTimeout(60_000);
      const url = new URL(instrumento.url);
      expect(url.origin).toBe("http://127.0.0.1:5173");
      expect(url.pathname).toMatch(/^\/cx\/[A-Za-z0-9_-]{43}$/);
      const errores: string[] = [];
      const diagnosticos: string[] = [];
      page.on("pageerror", e => errores.push(e.message));
      page.on('console', m => { if (m.type()==='error') diagnosticos.push(m.text()); });
      page.on('response', r => {
        const ruta = new URL(r.url()).pathname;
        // La sesión anónima consulta /auth/me y recibe 401 de forma esperada;
        // cualquier fallo de la API pública o de los recursos sí hace fallar.
        if (r.status()>=400 && !(r.status()===401 && ruta==='/auth/me')) errores.push(`${r.status()} ${ruta}`);
      });
      await page.setViewportSize({ width: valor === instrumento.minimo ? 390 : 1440, height: 900 });
      await page.goto(instrumento.url);
      try {
        await expect(page.getByRole("heading", { name: instrumento.titulo, exact: true })).toBeVisible({ timeout: 30_000 });
      } catch (error) {
        await info.attach('errores-arranque', {body: JSON.stringify({errores,diagnosticos}),contentType:'application/json'});
        throw error;
      }
      await page.getByRole("group", { name: new RegExp(instrumento.pregunta) })
        .getByRole("radio", { name: `${valor} de ${instrumento.escala}`, exact: true }).click();
      await expect(page.getByText("QA factor opcional", { exact: true })).toBeVisible();
      // Volver conserva la elección; seleccionar de nuevo retoma el avance.
      await page.getByRole("button", { name: "Anterior", exact: true }).click();
      await expect(page.getByRole("radio", { name: `${valor} de ${instrumento.escala}`, exact: true })).toBeChecked();
      await page.getByRole("button", { name: "Siguiente", exact: true }).click();
      await expect(page.getByRole('group',{name:'QA factor opcional',exact:true})).toBeVisible();
      if (valor === instrumento.minimo) await page.getByRole("button", { name: "Siguiente", exact: true }).click();
      else await page.getByRole("group", { name: "QA factor opcional", exact: true }).getByRole("radio", { name: "3 de 5", exact: true }).click();
      await expect(page.getByText(/disponible durante 90 días/)).toBeVisible();
      await page.getByRole("textbox", { name: "Tu comentario (opcional)", exact: true })
        .fill(valor === instrumento.minimo ? "" : `Prueba sintética QA cierre ${instrumento.tipo}: atención clara y espera larga.`);
      if (instrumento.contacto) {
        await page.getByRole("button", { name: "Continuar", exact: true }).click();
        await expect(page.getByRole("heading", { name: "Completa tus datos de contacto" })).toBeVisible();
        await expect(page.getByRole("button", { name: /sin dejar mis datos/i })).toHaveCount(0);
        await expect(page.getByRole("link", { name: /Leer la política de tratamiento de datos/ }))
          .toHaveAttribute("href", "https://www.relconsilium.com/politica-tratamiento-de-datos");
        await page.getByLabel(/^Nombre/).fill(`Persona sintética QA ${instrumento.tipo}`);
        await page.getByLabel(/^Correo electrónico/).fill(`qa-cierre-${info.project.name}-${instrumento.tipo.toLowerCase()}-${valor}@example.com`);
        const telefono = page.getByLabel(/^Teléfono/);
        if (await telefono.count()) await telefono.fill("+570000000000");
        await page.getByRole("checkbox", { name: /Autorizo el tratamiento/ }).check();
      }
      const respuesta = page.waitForResponse(r => r.url().includes("/cx/publico/") && r.url().endsWith("/respuestas") && r.request().method() === "POST");
      await page.getByRole("button", { name: instrumento.contacto ? "Enviar con mis datos" : "Enviar calificación", exact: true }).click();
      const recibida = await respuesta;
      expect(recibida.status()).toBe(200);
      const datos = await recibida.json();
      expect(datos.repetido).toBe(false);
      info.annotations.push({ type: "envio_qa_cierre", description: datos.id });
      await expect(page.getByRole("heading", { name: "Gracias por tu calificación" })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      expect(errores).toEqual([]);
      await page.screenshot({ path: info.outputPath(`real-${instrumento.tipo}-${valor}.png`) });
    });
  }
});
