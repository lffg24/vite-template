import { readFileSync } from 'node:fs';
import { URL as NodeURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { cabecerasConApi } from './csp-build.mjs';

const plantilla = readFileSync(new NodeURL('../public/_headers', import.meta.url), 'utf8');
const origenes = ['https://api.empresa.test', 'https://api.otra.test:8443'];

describe('CSP del artefacto de producción', () => {
  it.each(origenes)('permite únicamente el origen configurado %s y conserva las otras cabeceras', (origen) => {
    const resultado = cabecerasConApi(plantilla, `${origen}/api`);
    expect(resultado).toContain(`connect-src 'self' ${origen};`);
    expect(resultado.replace(`connect-src 'self' ${origen};`, "connect-src 'self';")).toBe(plantilla);
  });
  it.each([undefined, '', 'sin-url', ...origenes.flatMap(origen => {
    const url = new URL(origen);
    return [origen.replace('https:', 'http:'), `${origen}?dato=1`, `${origen}#fragmento`,
      `https://usuario:clave@${url.host}`, `${origen}\nconnect-src *`, 'https://*.empresa.test'];
  })])('rechaza configuración insegura o ausente %s', (api) => {
    expect(() => cabecerasConApi(plantilla, api)).toThrow();
  });
  it('rechaza una plantilla ampliada, ausente o ambigua', () => {
    for (const modificada of [plantilla.replace("connect-src 'self';", 'connect-src *;'),
      plantilla.replace("connect-src 'self';", ''), `${plantilla}\nconnect-src 'self';`]) {
      expect(() => cabecerasConApi(modificada, origenes[0])).toThrow();
    }
  });
});
