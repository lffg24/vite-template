import { expect, test } from "@playwright/test";

// Opt-in: escribe respuestas SINTÉTICAS en la única QA local. Nunca apuntar a
// preprod/prod. Sin esta habilitación la CI no genera envíos ni necesita claves.
test.skip(process.env.RUN_QA_CX_INTEGRATED !== "1", "Recorrido integrado local explícito.");
const destino = process.env.CX_QA_PUBLIC_URL;
const casos = [
  { valor: 4, comentario: "Prueba sintética QA: información clara y trato amable." },
  { valor: 3, comentario: "Prueba sintética QA: la espera fue larga, pero recibí información clara." },
  { valor: 2, comentario: "Prueba sintética QA: falta información sobre la fila. Sugiero señalización." },
  { valor: 1, comentario: "Prueba sintética QA: atención lenta. Deberían ampliar el horario." },
  { valor: 4, comentario: "", omitirFactor: true },
];

for (const [indice, caso] of casos.entries()) {
  test(`captura real QA con puntuación ${caso.valor}, caso ${indice + 1}`, async ({ page }, info) => {
    test.setTimeout(60_000);
    if (!destino) throw new Error("Configura CX_QA_PUBLIC_URL para la encuesta sintética de QA.");
    const url = new URL(destino);
    expect(url.origin).toBe("http://127.0.0.1:5173");
    expect(url.pathname).toMatch(/^\/cx\/[A-Za-z0-9_-]{43}$/);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(destino);
    // El primer acceso compila la ruta de Vite; no se ocultan errores HTTP ni
    // se reintenta un envío. Solo se espera el formulario antes de interactuar.
    await expect(page.getByRole("heading", { name: "QA CX v1 · recorrido completo" })).toBeVisible({ timeout: 30_000 });
    await page.getByRole("group", { name: /Qué tan satisfecho estás con la atención recibida/ }).getByRole("radio", { name: `${caso.valor} de 5`, exact: true }).click();
    await expect(page.getByText("¿Cómo calificas la amabilidad del personal?", { exact: true })).toBeVisible();
    if (caso.omitirFactor) await page.getByRole("button", { name: "Siguiente", exact: true }).click();
    else await page.getByRole("group", { name: /Cómo calificas la amabilidad del personal/ }).getByRole("radio", { name: `${caso.valor} de 5`, exact: true }).click();
    await expect(page.getByText(/disponible durante 90 días/)).toBeVisible();
    await page.getByRole("textbox", { name: "Tu comentario (opcional)", exact: true }).fill(caso.comentario);
    await page.getByRole("button", { name: "Continuar", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Completa tus datos de contacto" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Leer la política de tratamiento de datos/ })).toHaveAttribute("href", "https://www.relconsilium.com/politica-tratamiento-de-datos");
    await expect(page.getByText("Leer la autorización de esta encuesta", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /sin dejar mis datos/i })).toHaveCount(0);
    await page.getByLabel(/^Nombre/).fill(`Persona sintética QA v1 ${indice + 2}`);
    await page.getByLabel(/^Correo electrónico/).fill(`qa-cx-v1-${indice + 2}@example.com`);
    await page.getByRole("checkbox", { name: /Autorizo el tratamiento/ }).check();
    const respuesta = page.waitForResponse(r => r.url().includes("/cx/publico/") && r.url().endsWith("/respuestas") && r.request().method() === "POST");
    await page.getByRole("button", { name: "Enviar con mis datos" }).click();
    const confirmacion = await respuesta;
    expect(confirmacion.status()).toBe(200);
    const recibido = await confirmacion.json();
    expect(recibido.repetido).toBe(false);
    info.annotations.push({ type: "envio_qa", description: recibido.id });
    await expect(page.getByRole("heading", { name: "Gracias por tu calificación" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath(`captura-real-${indice + 1}.png`) });
  });
}
