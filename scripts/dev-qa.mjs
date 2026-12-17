// Una QA local solo arranca cuando raíz, gitlink y frontend están alineados.
// Python usa únicamente su biblioteca estándar: no carga secretos ni la BD.
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const raiz = path.dirname(frontend);
const comprobacion = spawnSync(process.env.ABRIL_QA_PYTHON ?? "python", [
  path.join(raiz, "backend/scripts/qa_local_preflight.py"), "--repositorio", raiz, "--runtime",
], { cwd: raiz, stdio: "inherit", shell: false });
if (comprobacion.error || comprobacion.status !== 0) {
  console.error("QA no se inició: revisa la alineación de las ramas y el puntero del frontend.");
  process.exit(1);
}
if (process.argv.includes("--check")) process.exit(0);
const vite = spawn(process.execPath, [
  path.join(frontend, "node_modules/vite/bin/vite.js"),
  "--host", "127.0.0.1", "--port", "5173", "--strictPort",
], {
  cwd: frontend, stdio: "inherit", shell: false,
  // QA siempre atraviesa el gateway probado; una variable heredada del shell
  // no debe conectar el navegador directamente a otro entorno o a 8001.
  env: { ...process.env, VITE_API_URL: "http://127.0.0.1:8000" },
});
vite.on("error", () => process.exit(1));
vite.on("exit", codigo => process.exit(codigo ?? 1));
for (const senal of ["SIGINT", "SIGTERM"]) process.on(senal, () => vite.kill(senal));
