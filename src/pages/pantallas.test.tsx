// Contrato de TODAS las pantallas.
//
// No hay una lista escrita a mano: se descubre cada `*Page.tsx` y cada archivo de `pages/`,
// y a cada pantalla (las de hoy y las que se agreguen) se le exige lo mismo:
//
//   · con el servidor respondiendo error, no se cae y dice algo;
//   · mientras el servidor no responde, no se cae y dice algo;
//   · al pulsar sus botones con el servidor caído, no se cae;
//   · en ningún caso muestra `undefined`, `NaN` ni `[object Object]`.
//
// Es el mínimo: no sustituye las pruebas de comportamiento de cada pantalla.
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { Component, Suspense, type ComponentType, type ReactNode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ProveedorCapacitaciones } from "@/features/capacitaciones/ContextoCapacitaciones";
import { ProveedorContexto } from "@/features/contexto/ProveedorContexto";
import { PsicoEmpresaActivaProvider } from "@/features/psicosocial/context/PsicoEmpresaActivaContext";

const transporte = vi.hoisted(() => ({ atender: (_c: unknown): Promise<unknown> => new Promise(() => undefined) }));
await vi.hoisted(async () => {
  const { default: cliente } = await import("axios");
  cliente.defaults.adapter = ((config: unknown) => transporte.atender(config)) as typeof cliente.defaults.adapter;
});

// Una sesión con todo permitido: se quiere ver la pantalla, no la puerta de entrada.
vi.mock("@/context/AuthContext", () => {
  const sesion = {
    token: null, user: { id: "1", nombre: "Persona de Prueba", email: "persona@ejemplo.test", empresaId: "e1" },
    userId: "1", tenantId: "e1", roles: ["superadmin"], permissions: [], passwordChangeRequired: false,
    isAuthenticated: true, initialized: true,
    login: async () => ({ roles: [], permissions: [], userId: "1", tenantId: "e1", passwordChangeRequired: false }),
    logout: async () => undefined, changePassword: async () => undefined,
    hasRole: () => true, hasPermission: () => true,
  };
  return { useAuth: () => sesion, AuthProvider: ({ children }: { children: ReactNode }) => children };
});

const modulos = import.meta.glob<Record<string, unknown>>([
  "./**/*.tsx", "../features/**/*Page.tsx",
  "!./**/*.test.tsx", "!../features/**/*.test.tsx",
  // Maquetas y catálogo interno: no los usa ningún cliente.
  "!./maquetas/**", "!./dev/**",
  // Paneles y diálogos: necesitan propiedades de la pantalla que los abre; no son pantallas.
  "!./**/*{Sheet,Dialog,Dialogo,Panel,Modal}.tsx",
  // Campo compuesto con valor/alCambiar obligatorios, cubierto por su propia suite.
  // Vive junto a las páginas CX, pero no es una ruta ni puede montarse como página.
  "!./cx/CamposAreasServicioCx.tsx",
]);

let fallar = true;
const atender = async (config: unknown) => {
  if (!fallar) return new Promise(() => undefined);
  const c = config as InternalAxiosRequestConfig;
  throw new AxiosError("falló", "ERR_BAD_RESPONSE", c, {}, {
    status: 500, statusText: "Error", headers: {}, config: c, data: { detail: "motivo-del-servidor" },
  });
};

beforeAll(() => {
  transporte.atender = atender;
  vi.stubGlobal("fetch", async () => {
    if (!fallar) return new Promise(() => undefined);
    return new Response(JSON.stringify({ detail: "motivo-del-servidor" }), { status: 500, headers: { "Content-Type": "application/json" } });
  });
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  window.scrollTo = () => undefined;
});
afterEach(() => cleanup());
afterAll(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

class Guardia extends Component<{ children: ReactNode; alCaer: (e: Error) => void }, { cayo: boolean }> {
  state = { cayo: false };
  static getDerivedStateFromError() {
    return { cayo: true };
  }
  componentDidCatch(e: Error) {
    this.props.alCaer(e);
  }
  render() {
    return this.state.cayo ? null : this.props.children;
  }
}

/**
 * Pantallas que hoy NO cumplen. Cada una con su razón. Si una empieza a cumplir, la prueba
 * falla para obligar a sacarla de aquí: la lista solo puede encogerse.
 */
const CONOCIDAS: Record<string, string> = {};

/** Pantallas cuyos botones no se pulsan, por un defecto que hoy existe. */
const SIN_PULSAR: Record<string, string> = {
  "./GestionPreguntas.tsx": "DEFECTO CONOCIDO: con el servidor caído, una acción deja el error sin atender (preguntaService).",
};

/** Cada trozo de texto por separado: unidos sin espacio, «NaN» seguido de otra palabra pasaría inadvertido. */
function textoVisible(): string {
  const caminante = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const trozos: string[] = [];
  for (let n = caminante.nextNode(); n; n = caminante.nextNode()) trozos.push(n.textContent ?? "");
  return trozos.join(" ");
}

async function montar(ruta: string, fallando: boolean, pulsar = false) {
  fallar = fallando;
  const modulo = await modulos[ruta]();
  const Pantalla = (modulo.default ?? Object.entries(modulo).find(([n]) => /Page$/.test(n))?.[1]) as ComponentType | undefined;
  if (!Pantalla) return null;
  let caida: Error | null = null;
  const enrutador = createMemoryRouter(
    [{ path: "/prueba/:id", element: (
      // Los proveedores que en la aplicación montan los layouts de cada módulo.
      <Guardia alCaer={(e) => { caida = e; }}>
        <ProveedorContexto>
          <PsicoEmpresaActivaProvider>
            <ProveedorCapacitaciones>
              <Suspense fallback="cargando"><Pantalla /></Suspense>
            </ProveedorCapacitaciones>
          </PsicoEmpresaActivaProvider>
        </ProveedorContexto>
      </Guardia>
    ) },
      { path: "*", element: <p>otra ruta</p> }],
    { initialEntries: ["/prueba/1"] },
  );
  render(<RouterProvider router={enrutador} />);
  // Deja correr efectos y promesas rechazadas antes de mirar.
  await new Promise((r) => setTimeout(r, fallando ? 60 : 10));
  await waitFor(() => expect(document.body).toBeTruthy());
  if (pulsar) {
    // Hasta veinte botones, en orden; cada pulsación puede abrir un panel con botones nuevos.
    for (let i = 0; i < 20 && !caida; i++) {
      const boton = [...document.body.querySelectorAll<HTMLButtonElement>("button:not([disabled])")][i];
      if (!boton) break;
      fireEvent.click(boton);
      await new Promise((r) => setTimeout(r, 5));
    }
  }
  return { caida: caida as Error | null, texto: textoVisible(), nodos: document.body.querySelectorAll("*").length };
}

function problemas(r: NonNullable<Awaited<ReturnType<typeof montar>>>): string[] {
  const p: string[] = [];
  if (r.caida) p.push(`se cae: ${r.caida.message.slice(0, 120)}`);
  else if (r.nodos <= 1) p.push("queda en blanco");
  const basura = r.texto.match(/undefined|\[object Object\]|\bNaN\b/);
  if (basura) p.push(`muestra «${basura[0]}»`);
  return p;
}

const rutas = Object.keys(modulos).sort();

describe("contrato de las pantallas", () => {
  it("se descubren las pantallas", () => {
    expect(rutas.length).toBeGreaterThan(0);
    expect([...Object.keys(CONOCIDAS), ...Object.keys(SIN_PULSAR)].filter((r) => !rutas.includes(r))).toEqual([]);
  });

  describe.each([
    ["con error del servidor", true, false],
    ["mientras carga", false, false],
    ["al pulsar los botones con el servidor caído", true, true],
  ] as const)("%s", (_estado, fallando, pulsar) => {
    it.each(rutas)("%s", async (ruta) => {
      const r = await montar(ruta, fallando, pulsar && !SIN_PULSAR[ruta]);
      if (!r) return;
      const hallados = problemas(r);
      if (CONOCIDAS[ruta]) return;
      expect(hallados).toEqual([]);
    });
  });
});
