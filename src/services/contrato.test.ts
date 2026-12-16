// Contrato de TODA la capa de servicios.
//
// No hay casos escritos a mano: se descubren los archivos de `services/`, se leen con el
// compilador de TypeScript las funciones exportadas y sus parámetros, se generan valores
// distintos para cada uno y se llama a cada función contra un transporte falso puesto
// debajo del `api` real (así también pasan los interceptores).
//
// Lo que se exige a cualquier función que llame al servidor, hoy y a las que se agreguen:
//   1. la URL no lleva `undefined`, `null`, `NaN` ni `[object Object]`;
//   2. ningún texto o número que se le pasó se pierde por el camino;
//   3. si el servidor responde con error, la función falla (no lo convierte en éxito).
//
// @vitest-environment jsdom
import path from "node:path";
import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import ts from "typescript";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";


// Algunos servicios crean su propia instancia de axios al importarse (páginas públicas, sin
// el interceptor de sesión). El transporte falso tiene que estar puesto ANTES, por eso va
// izado y los servicios se importan después.
const transporte = vi.hoisted(() => ({ atender: (_config: unknown): Promise<unknown> => Promise.reject(new Error("sin transporte")) }));
await vi.hoisted(async () => {
  const { default: cliente } = await import("axios");
  cliente.defaults.adapter = ((config: unknown) => transporte.atender(config)) as typeof cliente.defaults.adapter;
});

const modulos = import.meta.glob<Record<string, unknown>>(["./*.ts", "!./*.test.ts"], { eager: true });

type Peticion = { url: string; todo: string };
const peticiones: Peticion[] = [];
let fallar = false;

// Lo que viaja: ruta, consulta y cuerpo. El cuerpo puede ser JSON, FormData o URLSearchParams.
async function texto(cuerpo: unknown): Promise<string> {
  if (cuerpo == null) return "";
  if (typeof cuerpo === "string") return cuerpo;
  if (cuerpo instanceof URLSearchParams) return cuerpo.toString();
  if (cuerpo instanceof FormData) {
    const partes: string[] = [];
    cuerpo.forEach((v, k) => partes.push(`${k}=${v instanceof Blob ? (v as File).name : v}`));
    return partes.join("&");
  }
  if (cuerpo instanceof Blob) return (cuerpo as File).name ?? "";
  return JSON.stringify(cuerpo);
}

async function registrar(url: string, ...resto: unknown[]) {
  const partes = await Promise.all(resto.map(texto));
  peticiones.push({ url, todo: decodeURIComponent([url, ...partes].join(" ").replace(/\+/g, " ")) });
}

async function adaptador(config: InternalAxiosRequestConfig) {
  await registrar(config.url ?? "", config.params, config.data, config.headers?.toJSON?.());
  if (fallar) {
    throw new AxiosError("falló", "ERR_BAD_REQUEST", config, {}, {
      status: 409, statusText: "Conflict", headers: {}, config, data: { detail: "motivo-del-servidor" },
    });
  }
  return { data: {}, status: 200, statusText: "OK", headers: {}, config };
}

beforeAll(() => {
  transporte.atender = adaptador as (config: unknown) => Promise<unknown>;
  vi.stubGlobal("fetch", async (entrada: RequestInfo | URL, init?: RequestInit) => {
    await registrar(String(entrada), init?.body, init?.headers);
    return new Response(fallar ? JSON.stringify({ detail: "motivo-del-servidor" }) : "{}", {
      status: fallar ? 409 : 200, headers: { "Content-Type": "application/json" },
    });
  });
});
afterAll(() => {
  vi.unstubAllGlobals();
});

// ── Valores a partir de los tipos ────────────────────────────────────────────
const raiz = path.resolve(__dirname, "..", "..");
const archivos = Object.keys(modulos).map((m) => path.join(raiz, "src", "services", m.slice(2)));
const config = ts.getParsedCommandLineOfConfigFile(
  path.join(raiz, ts.sys.fileExists(path.join(raiz, "tsconfig.app.json")) ? "tsconfig.app.json" : "tsconfig.json"),
  {},
  { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => undefined },
)!;
const programa = ts.createProgram(archivos, { ...config.options, noEmit: true });
const revisor = programa.getTypeChecker();

let serie = 0;
/** Genera un valor del tipo pedido y anota en `huellas` los textos y números que deben viajar. */
function generar(tipo: ts.Type, huellas: string[], nivel = 0): unknown {
  const banderas = tipo.getFlags();
  if (tipo.isUnion()) {
    const utiles = tipo.types.filter((t) => !(t.getFlags() & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)));
    if (utiles.every((t) => t.getFlags() & ts.TypeFlags.BooleanLiteral)) return true;
    return generar(utiles[0] ?? tipo.types[0], huellas, nivel);
  }
  if (tipo.isStringLiteral() || tipo.isNumberLiteral()) return tipo.value;
  if (banderas & ts.TypeFlags.BooleanLike) return true;
  if (banderas & ts.TypeFlags.String) {
    const v = `v${++serie}x`;
    if (nivel === 0) huellas.push(v);
    return v;
  }
  if (banderas & ts.TypeFlags.Number) {
    const v = 700000 + ++serie;
    if (nivel === 0) huellas.push(String(v));
    return v;
  }
  if (tipo.getCallSignatures().length) return () => undefined;
  const nombre = tipo.getSymbol()?.getName();
  if (nombre === "File" || nombre === "Blob") return new File(["x"], `archivo${++serie}.pdf`, { type: "application/pdf" });
  if (nombre === "FormData") return new FormData();
  if (nombre === "Date") return new Date();
  if (nombre === "AbortSignal") return new AbortController().signal;
  if (revisor.isArrayType(tipo)) {
    const [item] = revisor.getTypeArguments(tipo as ts.TypeReference);
    return nivel > 3 ? [] : [generar(item, huellas, nivel + 1)];
  }
  if (banderas & ts.TypeFlags.Object || tipo.isIntersection()) {
    const o: Record<string, unknown> = {};
    if (nivel > 3) return o;
    for (const p of tipo.getProperties()) {
      o[p.getName()] = generar(revisor.getTypeOfSymbol(p), huellas, nivel + 1);
    }
    return o;
  }
  return { clave: "valor" };
}

type Caso = { nombre: string; base: string; fn: (...a: unknown[]) => unknown; tipos: ts.Type[] };

/** Si un parámetro es una enumeración de textos, un caso por cada valor. */
function variantes(tipos: ts.Type[]): { etiqueta: string; tipos: ts.Type[] }[] {
  const i = tipos.findIndex((t) => t.isUnion() && t.types.filter((x) => x.isStringLiteral()).length > 1
    && t.types.every((x) => x.isStringLiteral() || x.getFlags() & ts.TypeFlags.Undefined));
  if (i < 0) return [{ etiqueta: "", tipos }];
  return (tipos[i] as ts.UnionType).types.filter((x) => x.isStringLiteral()).map((literal) => ({
    etiqueta: `[${(literal as ts.StringLiteralType).value}]`,
    tipos: tipos.map((t, j) => (j === i ? literal : t)),
  }));
}
const casos: Caso[] = [];
for (const [ruta, modulo] of Object.entries(modulos)) {
  const fuente = programa.getSourceFile(path.join(raiz, "src", "services", ruta.slice(2)).replace(/\\/g, "/"));
  if (!fuente) continue;
  const simbolo = revisor.getSymbolAtLocation(fuente);
  if (!simbolo) continue;
  for (const exportado of revisor.getExportsOfModule(simbolo)) {
    const anotar = (nombre: string, fn: unknown, tipo: ts.Type) => {
      const [firma] = tipo.getCallSignatures();
      if (typeof fn !== "function" || !firma) return;
      const base = `${ruta.slice(2, -3)}.${nombre}`;
      for (const v of variantes(firma.getParameters().map((p) => revisor.getTypeOfSymbol(p)))) {
        casos.push({ nombre: `${base}${v.etiqueta}`, base, fn: fn as Caso["fn"], tipos: v.tipos });
      }
    };
    const real = exportado.getFlags() & ts.SymbolFlags.Alias ? revisor.getAliasedSymbol(exportado) : exportado;
    if (!(real.getFlags() & ts.SymbolFlags.Value)) continue;
    const valor = modulo[exportado.getName()];
    const tipo = revisor.getTypeOfSymbol(real);
    if (typeof valor === "function") anotar(exportado.getName(), valor, tipo);
    else if (valor && typeof valor === "object") {
      // Servicios escritos como objeto: `export const xService = { listar, crear }`.
      for (const p of tipo.getProperties()) {
        anotar(`${exportado.getName()}.${p.getName()}`, (valor as Record<string, unknown>)[p.getName()], revisor.getTypeOfSymbol(p));
      }
    }
  }
}

/**
 * Funciones que, a propósito, NO cumplen una regla. Cada una con su razón: agregar aquí es
 * una decisión que se revisa, no la forma de callar un fallo.
 */
const EXCEPCIONES: Record<string, { regla: "huellas" | "error"; razon: string }> = {
  "cxPuntosFactoresService.listarCatalogoCx": { regla: "huellas", razon: "`factorId` solo forma parte de la ruta de subfactores." },
  "reportes.listEvaluaciones": {
    regla: "error",
    razon: "DEFECTO CONOCIDO: convierte el fallo del servidor en lista vacía. Pendiente de decidir (afecta pantallas de Psicosocial).",
  },
};

async function llamar(caso: Caso) {
  peticiones.length = 0;
  const huellas: string[] = [];
  const argumentos = caso.tipos.map((t) => generar(t, huellas));
  let error: unknown;
  let resultado: unknown;
  try {
    resultado = await caso.fn(...argumentos);
  } catch (e) {
    error = e;
  }
  return { huellas, error, resultado, hechas: [...peticiones] };
}

describe("contrato de los servicios", () => {
  it("se descubren funciones en todos los archivos", () => {
    const conFunciones = new Set(casos.map((c) => c.nombre.split(".")[0]));
    const sin = Object.keys(modulos).map((m) => m.slice(2, -3)).filter((m) => !conFunciones.has(m));
    expect(sin).toEqual([]);
  });

  it("las excepciones declaradas siguen existiendo", () => {
    const bases = new Set(casos.map((c) => c.base));
    expect(Object.keys(EXCEPCIONES).filter((n) => !bases.has(n))).toEqual([]);
  });

  it.each(casos.map((c) => [c.nombre, c] as const))("%s", async (_nombre, caso) => {
    fallar = false;
    const bien = await llamar(caso);
    const excepcion = EXCEPCIONES[caso.base];
    if (bien.hechas.length === 0) {
      // Función sin red (armar una URL, leer un texto): que no fabrique basura.
      expect(JSON.stringify(bien.resultado ?? null)).not.toMatch(/undefined|\[object Object\]|NaN/);
      return;
    }
    for (const p of bien.hechas) expect(p.url).not.toMatch(/undefined|\[object|\/null\b|NaN/);
    if (excepcion?.regla !== "huellas") {
      const viajo = bien.hechas.map((p) => p.todo).join(" ");
      expect(bien.huellas.filter((h) => !viajo.includes(h)), "argumentos que no llegaron al servidor").toEqual([]);
    }
    fallar = true;
    const mal = await llamar(caso);
    fallar = false;
    if (excepcion?.regla !== "error") expect(mal.error, "el error del servidor se perdió").toBeDefined();
  });
});
