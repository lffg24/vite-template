import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * El psicosocial no sabe que existe el selector de empresa.
 *
 * No es una preferencia: la regla del producto es que este módulo siga
 * funcionando exactamente igual. Se comprueba por lo que se puede comprobar
 * sin ejecutar el navegador: ningún archivo del psicosocial importa el
 * contexto, y su capa de red no pasa por el interceptor que afirma la empresa.
 */
const RAIZ = join(process.cwd(), "src");

function archivos(dir: string, acc: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    const ruta = join(dir, e);
    if (statSync(ruta).isDirectory()) archivos(ruta, acc);
    else if (/\.tsx?$/.test(e) && !/\.test\.tsx?$/.test(e)) acc.push(ruta);
  }
  return acc;
}
const rel = (r: string) => relative(RAIZ, r).split(sep).join("/");

const DEL_PSICOSOCIAL = archivos(RAIZ).filter((r) => {
  const p = rel(r);
  return (
    p.startsWith("features/psicosocial/") ||
    p === "layout/PsicologoLayout.tsx" ||
    /psico/i.test(p.split("/").pop() ?? "")
  );
});

describe("aislamiento del psicosocial", () => {
  it("hay archivos del psicosocial que revisar (la prueba no es vacía)", () => {
    expect(DEL_PSICOSOCIAL.length).toBeGreaterThan(10);
  });

  it("ninguno importa ni nombra el contexto de empresa", () => {
    const culpables = DEL_PSICOSOCIAL.filter((r) =>
      /features\/contexto|ProveedorContexto|SelectorContexto|X-Abril-Empresa|contextoEventos/.test(
        readFileSync(r, "utf-8")
      )
    ).map(rel);
    expect(culpables).toEqual([]);
  });

  it("su layout no monta el proveedor ni el selector", () => {
    const layout = readFileSync(join(RAIZ, "layout/PsicologoLayout.tsx"), "utf-8");
    expect(layout).not.toMatch(/Contexto/);
  });
});
