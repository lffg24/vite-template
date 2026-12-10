import type { InternalAxiosRequestConfig } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { alRomperseContexto, fijarEmpresaActiva } from "@/features/contexto/contextoEventos";
import { api } from "./apiClient";

type Respuesta = { status: number; data: unknown };

/** Sustituye la red: devuelve lo pedido y deja ver la petición que salió. */
function simular(respuesta: Respuesta) {
  const vistas: InternalAxiosRequestConfig[] = [];
  api.defaults.adapter = async (config) => {
    vistas.push(config);
    if (respuesta.status >= 400) {
      const error = Object.assign(new Error("fallo"), {
        isAxiosError: true,
        config,
        response: { status: respuesta.status, data: respuesta.data, headers: {}, config },
      });
      throw error;
    }
    return { status: respuesta.status, data: respuesta.data, headers: {}, config, statusText: "OK" };
  };
  return vistas;
}

afterEach(() => fijarEmpresaActiva(null));

describe("apiClient y la empresa activa", () => {
  it("afirma la empresa en los módulos que la usan", async () => {
    fijarEmpresaActiva("empresa-b");
    const vistas = simular({ status: 200, data: {} });
    await api.get("/capacitaciones/cursos");
    expect(vistas[0].headers.get("X-Abril-Empresa")).toBe("empresa-b");
  });

  it("NO la manda al psicosocial ni a lo que no la usa", async () => {
    fijarEmpresaActiva("empresa-b");
    const vistas = simular({ status: 200, data: {} });
    await api.get("/psicosocial/aplicaciones/");
    await api.get("/reportes/psico/oficial/aplicaciones");
    await api.get("/auth/me");
    for (const v of vistas) expect(v.headers.has("X-Abril-Empresa")).toBe(false);
  });

  it("sin contexto conocido la petición sale exactamente como antes", async () => {
    const vistas = simular({ status: 200, data: {} });
    await api.get("/capacitaciones/cursos");
    expect(vistas[0].headers.has("X-Abril-Empresa")).toBe(false);
  });

  it("avisa cuando el servidor dice que la pestaña está desfasada", async () => {
    const oyente = vi.fn();
    const baja = alRomperseContexto(oyente);
    simular({ status: 409, data: { detail: { code: "CONTEXTO_DESFASADO" } } });
    await expect(api.get("/capacitaciones/cursos")).rejects.toBeTruthy();
    baja();
    expect(oyente).toHaveBeenCalledWith("desfasado");
  });

  it("avisa cuando la asignación fue revocada", async () => {
    const oyente = vi.fn();
    const baja = alRomperseContexto(oyente);
    simular({ status: 403, data: { detail: { code: "CONTEXTO_REVOCADO" } } });
    await expect(api.get("/capacitaciones/cursos")).rejects.toBeTruthy();
    baja();
    expect(oyente).toHaveBeenCalledWith("revocado");
  });

  it("un 403 o un 409 cualquiera NO se confunde con un contexto roto", async () => {
    const oyente = vi.fn();
    const baja = alRomperseContexto(oyente);
    simular({ status: 403, data: { detail: "Sin permiso" } });
    await expect(api.get("/capacitaciones/cursos")).rejects.toBeTruthy();
    simular({ status: 409, data: { detail: { code: "OTRA_COSA" } } });
    await expect(api.get("/capacitaciones/cursos")).rejects.toBeTruthy();
    baja();
    expect(oyente).not.toHaveBeenCalled();
  });
});
