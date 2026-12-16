import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';

/** El API puede tener prefijo de ruta; CSP solo admite su origen validado. */
export function cabecerasConApi(plantilla, api) {
  if (!api || /\s|[?#]/.test(api)) throw new Error('VITE_API_URL HTTPS es obligatoria y no admite espacios, query ni fragmento.');
  let url;
  try { url = new URL(api); } catch { throw new Error('VITE_API_URL no es una URL válida.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.hostname.includes('*')) {
    throw new Error('VITE_API_URL exige HTTPS sin credenciales ni comodines.');
  }
  const directivas = [...plantilla.matchAll(/connect-src\s+([^;]+);/g)];
  if (directivas.length !== 1 || directivas[0][1] !== "'self'") {
    throw new Error('La plantilla CSP debe contener un único connect-src restringido a self.');
  }
  return plantilla.replace(directivas[0][0], `connect-src 'self' ${url.origin};`);
}

export async function generarCabeceras(directorio = process.cwd()) {
  const entorno = { ...loadEnv('production', directorio, ''), ...process.env };
  const plantilla = await readFile(resolve(directorio, 'public/_headers'), 'utf8');
  const resultado = cabecerasConApi(plantilla, entorno.VITE_API_URL);
  await writeFile(resolve(directorio, 'dist/_headers'), resultado);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await generarCabeceras();
}
