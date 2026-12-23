// e2e/capacitaciones-reportes.spec.ts
//
// Reportes de Capacitaciones en un navegador real: que ninguna vista desborde en los
// cuatro anchos de trabajo y que los controles midan lo que se puede pulsar.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const API = "http://127.0.0.1:8000";
const CAP = `${API}/capacitaciones`;
const { reporte, resultados } = JSON.parse(
  readFileSync(new URL("./fixtures/capacitaciones-reporte.json", import.meta.url), "utf8"),
);
const CAPTURAS = process.env.CAPTURAS_DIR;

async function preparar(page: Page) {
  const permisos = ["hseq.capacitacion.asignar"];
  const respuestas: Record<string, unknown> = {
    [`${API}/auth/me`]: { id: "u-1", nombre: "Coordinadora HSEQ", email: "demo@abril360.test", empresa_id: "e-1", roles: ["ADMIN_EMPRESA"], permissions: permisos },
    [`${API}/acceso/navegacion`]: { destinos: ["/capacitaciones/asignaciones", "/capacitaciones/reportes"] },
    [`${CAP}/contexto`]: {
      empresa_id: "e-1", roles_plataforma: [], puede_editar_catalogo: false, puede_publicar: false, puede_asignar: true,
      tiene_acceso: true, permisos_plataforma: permisos, permisos_empresa: [], contratado: true, vigencia_hasta: null,
      bandera_catalogo: true, bandera_catalogo_empresa: true, bandera_asignacion: true, bandera_participacion: true,
    },
    [`${CAP}/reportes/resultados`]: resultados,
    [`${CAP}/reportes`]: reporte,
  };
  await page.route((url) => `${url.origin}${url.pathname}` in respuestas, (r) => {
    const url = new URL(r.request().url());
    return r.fulfill({ json: respuestas[`${url.origin}${url.pathname}`] });
  });
}

for (const ancho of [390, 768, 1024, 1440]) {
  test(`las tres vistas caben a ${ancho} px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await preparar(page);
    await page.goto("/capacitaciones/reportes");
    for (const vista of ["Resumen", "Cursos y cargos", "Evaluaciones"]) {
      const pestana = page.getByRole("tab", { name: vista });
      await pestana.click();
      await expect(pestana).toHaveAttribute("aria-selected", "true");
      if (vista === "Evaluaciones") await expect(page.getByText("CC 1020000000", { exact: false }).filter({ visible: true }).first()).toBeVisible();
      if (CAPTURAS) await page.screenshot({ path: `${CAPTURAS}/${ancho}-${vista}.png`, fullPage: true });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), vista).toBeLessThanOrEqual(ancho);
      // Los chips, el orden de columnas y el paginador miden lo que fija el kit para todo
      // el producto; aquí se vigilan los controles que pone esta pantalla.
      const bajos = await page.locator("main").locator("button:visible, select:visible").evaluateAll((els) =>
        els.filter((e) => !e.closest('table, [role=group], nav') && !/^(Primera|Anterior|Siguiente|Última|\d+)$/.test(e.textContent?.trim() ?? ""))
          .filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => `${e.textContent?.trim().slice(0, 40)}|${e.getAttribute("aria-label")}`),
      );
      expect(bajos, `controles bajos en ${vista}`).toEqual([]);
    }
  });
}
