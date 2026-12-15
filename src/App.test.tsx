// Cada entrada del menú lleva a una pantalla que existe.
//
// Las rutas se declaran en `App.tsx` y el menú en `navigationTree.ts`: nada obliga a que
// coincidan. Aquí se recorre el árbol del menú (lo que haya hoy y lo que se agregue), se
// navega a cada destino dentro de la aplicación real y se exige que no caiga en la ruta
// comodín, que manda a iniciar sesión.
import { act, render, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import App from "@/App";
import { projectNavigation } from "@/features/navigation/navigationTree";
// El texto del árbol: de ahí salen TODOS los destinos declarados, sin repetirlos a mano.
import fuenteDelArbol from "@/features/navigation/navigationTree.ts?raw";

await vi.hoisted(async () => {
  const { default: cliente } = await import("axios");
  // El servidor nunca responde: aquí solo importa a qué pantalla se llega.
  cliente.defaults.adapter = (() => new Promise(() => undefined)) as typeof cliente.defaults.adapter;
});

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

const declarados = [...new Set([...fuenteDelArbol.matchAll(/to: "(\/[^"]+)"/g)].map((m) => m[1]))];

function destinos(valor: unknown, vistos = new Set<string>()): Set<string> {
  if (Array.isArray(valor)) valor.forEach((v) => destinos(v, vistos));
  else if (valor && typeof valor === "object") {
    const { to, children } = valor as { to?: unknown; children?: unknown };
    if (typeof to === "string") vistos.add(to);
    destinos(children, vistos);
  }
  return vistos;
}

// Lo que el menú de verdad ofrece a quien tiene acceso a todo.
const rutas = [...destinos(projectNavigation(declarados))].sort();

async function ir(ruta: string) {
  await act(async () => {
    window.history.pushState({}, "", ruta);
    window.dispatchEvent(new PopStateEvent("popstate"));
    await new Promise((r) => setTimeout(r, 30));
  });
}

describe("el menú y las rutas coinciden", () => {
  beforeAll(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    window.scrollTo = () => undefined;
    vi.stubGlobal("fetch", () => new Promise(() => undefined));
  });

  it("el árbol del menú tiene destinos", () => {
    expect(rutas.length).toBeGreaterThan(10);
  });

  it("una ruta inventada sí cae en la comodín (la prueba sabe distinguir)", async () => {
    render(<App />);
    await ir("/no-existe-esta-pantalla");
    await waitFor(() => expect(window.location.pathname).toBe("/login"));
  });

  it.each(rutas)("%s", async (ruta) => {
    render(<App />);
    await ir("/sin-acceso-previo");
    await ir(ruta);
    expect(window.location.pathname).not.toBe("/login");
  }, 30_000);
});
