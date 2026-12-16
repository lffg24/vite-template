import { readFile } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { test, expect } from '@playwright/test';

test('el build con CSP carga, permite su API HTTPS y bloquea otro origen', async ({ page }) => {
  test.skip(process.env.RUN_CSP_BUILD !== '1', 'Exige un build previo con VITE_API_URL HTTPS y RUN_CSP_BUILD=1.');
  const dist = resolve('dist');
  const cabeceras = await readFile(resolve(dist, '_headers'), 'utf8');
  const csp = cabeceras.match(/^\s+Content-Security-Policy: (.+)$/m)?.[1];
  expect(csp).toBeTruthy();
  const api = new URL(process.env.VITE_API_URL!).origin;
  const frontend = 'https://frontend.fixture.test';
  const otro = 'https://no-autorizado.fixture.test';
  let peticionesRechazadas = 0;
  await page.route(`${frontend}/**`, async (ruta) => {
    const nombre = new URL(ruta.request().url()).pathname;
    // El cliente existente usa /api en hosts publicados. Esta prueba no
    // certifica ese proxy: solo necesita una sesión anónima para montar React.
    if (nombre.startsWith('/api/')) {
      await ruta.fulfill({ status: 401, json: {} });
      return;
    }
    const archivo = resolve(dist, `.${nombre === '/' ? '/index.html' : nombre}`);
    expect(archivo.startsWith(dist + sep)).toBeTruthy();
    const tipos: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
    await ruta.fulfill({ body: await readFile(archivo), contentType: tipos[extname(archivo)] ?? 'application/octet-stream',
      headers: { 'Content-Security-Policy': csp! } });
  });
  await page.route(`${api}/**`, ruta => ruta.fulfill({
    status: ruta.request().url().endsWith('/csp-fixture') ? 200 : 401,
    json: { fixture: true }, headers: { 'Access-Control-Allow-Origin': frontend },
  }));
  await page.route(`${otro}/**`, ruta => {
    peticionesRechazadas += 1;
    return ruta.fulfill({ json: {}, headers: { 'Access-Control-Allow-Origin': frontend } });
  });
  await page.goto(frontend);
  await expect(page.locator('#root')).not.toBeEmpty();
  const peticion = (url: string) => page.evaluate(async destino => {
    try { return (await fetch(destino)).ok; } catch { return false; }
  }, url);
  expect(await peticion(`${api}/csp-fixture`)).toBe(true);
  expect(await peticion(`${otro}/csp-fixture`)).toBe(false);
  expect(peticionesRechazadas).toBe(0);
});
