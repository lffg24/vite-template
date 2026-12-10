import { expect, type Page } from "@playwright/test";

/** Mide el viewport CSS efectivo: WebKit en Windows refleja el escalado del SO. */
export async function viewportCss(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  const real = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  if (real.width !== width || real.height !== height) {
    await page.setViewportSize({ width: Math.round(width * width / real.width), height: Math.round(height * height / real.height) });
  }
  await expect.poll(() => page.evaluate(ancho => Math.abs(innerWidth - ancho), width)).toBeLessThanOrEqual(1);
}
