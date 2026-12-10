import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { emitirContextoRoto, leerEmpresaActiva, registrarGuardaCambios } from "./contextoEventos";
import { AvisoContexto } from "./AvisoContexto";
import { ProveedorContexto, useContexto } from "./ProveedorContexto";
import { SelectorContexto } from "./SelectorContexto";
import type { ListaContextos } from "./contextoService";

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ userId: 7 }) }));
const servicio = vi.hoisted(() => ({ listarContextos: vi.fn(), cambiarContexto: vi.fn() }));
vi.mock("./contextoService", () => servicio);

const A = "aaaaaaaa-0000-0000-0000-000000000001";
const B = "bbbbbbbb-0000-0000-0000-000000000002";

function lista(extra: Partial<ListaContextos> = {}): ListaContextos {
  return {
    activo: { empresa_id: A, nombre: "Empresa Alfa" },
    contexto_revocado: false,
    puede_cambiar: true,
    hay_mas: false,
    items: [
      { empresa_id: A, nombre: "Empresa Alfa", es_propia: true, modulos: [] },
      { empresa_id: B, nombre: "Empresa Beta", es_propia: false, modulos: ["CAPACITACIONES"] },
    ],
    ...extra,
  };
}

function Sonda() {
  const { epoch, empresaId, semilla } = useContexto();
  return <output data-testid="s">{`${epoch}|${empresaId}|${semilla?.destinos.join(",") ?? ""}`}</output>;
}

function montar() {
  return render(
    <ProveedorContexto>
      <Sonda />
      <AvisoContexto />
      <SelectorContexto />
    </ProveedorContexto>
  );
}

beforeEach(() => {
  // jsdom no trae estas dos APIs; cmdk y el hook de «móvil» las usan.
  Element.prototype.scrollIntoView = vi.fn();
  window.matchMedia ||= ((query: string) => ({
    matches: false, media: query, onchange: null,
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
    addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
  localStorage.clear();
  servicio.listarContextos.mockReset().mockResolvedValue(lista());
  servicio.cambiarContexto.mockReset().mockResolvedValue({
    empresa_id: B,
    nombre: "Empresa Beta",
    destinos: ["/capacitaciones/inicio"],
  });
});
afterEach(() => vi.restoreAllMocks());

describe("selector de empresa", () => {
  it("quien no tiene otra empresa no ve NADA", async () => {
    servicio.listarContextos.mockResolvedValue(
      lista({ puede_cambiar: false, items: [lista().items[0]] })
    );
    const { container } = montar();
    await waitFor(() => expect(screen.getByTestId("s").textContent).toContain(A));
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.textContent).not.toMatch(/Empresa activa/);
  });

  it("muestra la empresa activa y la afirma para las peticiones", async () => {
    montar();
    expect(await screen.findByText("Empresa Alfa")).toBeInTheDocument();
    expect(leerEmpresaActiva()).toBe(A);
  });

  it("cambiar: sube el epoch, trae el menú nuevo y recuerda la empresa", async () => {
    montar();
    fireEvent.click(await screen.findByRole("button", { name: /empresa activa/i }));
    fireEvent.click(await screen.findByText("Empresa Beta"));
    await waitFor(() => expect(screen.getByTestId("s").textContent).toBe(`1|${B}|/capacitaciones/inicio`));
    expect(servicio.cambiarContexto).toHaveBeenCalledWith(B);
    expect(leerEmpresaActiva()).toBe(B);
    expect(JSON.parse(localStorage.getItem("abril360.contexto.recientes.7")!)).toEqual([B]);
  });

  it("elegir la empresa que ya está activa no pide nada al servidor", async () => {
    montar();
    fireEvent.click(await screen.findByRole("button", { name: /empresa activa/i }));
    fireEvent.click(await screen.findByText("Mi empresa"));
    expect(servicio.cambiarContexto).not.toHaveBeenCalled();
  });

  it("con cambios sin guardar pide confirmación y no cambia hasta confirmar", async () => {
    const baja = registrarGuardaCambios(() => true);
    montar();
    fireEvent.click(await screen.findByRole("button", { name: /empresa activa/i }));
    fireEvent.click(await screen.findByText("Empresa Beta"));
    expect(await screen.findByText("Tienes cambios sin guardar")).toBeInTheDocument();
    expect(servicio.cambiarContexto).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Seguir aquí" }));
    expect(servicio.cambiarContexto).not.toHaveBeenCalled();

    fireEvent.click(await screen.findByRole("button", { name: /empresa activa/i }));
    fireEvent.click(await screen.findByText("Empresa Beta"));
    fireEvent.click(await screen.findByRole("button", { name: "Cambiar y descartar" }));
    await waitFor(() => expect(servicio.cambiarContexto).toHaveBeenCalledWith(B));
    baja();
  });

  it("si el servidor rechaza el cambio, lo dice y la empresa activa no cambia", async () => {
    servicio.cambiarContexto.mockRejectedValue(new Error("403"));
    montar();
    fireEvent.click(await screen.findByRole("button", { name: /empresa activa/i }));
    fireEvent.click(await screen.findByText("Empresa Beta"));
    expect(await screen.findByRole("alert")).toHaveTextContent(/No pudimos cambiar/);
    expect(screen.getByTestId("s").textContent).toBe(`0|${A}|`);
  });
});

describe("avisos", () => {
  it("una pestaña desfasada ve el aviso y se repara adoptando lo que dice el servidor", async () => {
    montar();
    await screen.findByText("Empresa Alfa");
    act(() => emitirContextoRoto("desfasado"));
    expect(await screen.findByRole("alert")).toHaveTextContent(/otra pestaña/);

    servicio.listarContextos.mockResolvedValue(
      lista({ activo: { empresa_id: B, nombre: "Empresa Beta" } })
    );
    fireEvent.click(screen.getByRole("button", { name: "Actualizar" }));
    await waitFor(() => expect(screen.getByTestId("s").textContent).toBe(`1|${B}|`));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("una asignación revocada ofrece volver a la empresa propia y lo hace en el servidor", async () => {
    servicio.cambiarContexto.mockResolvedValue({ empresa_id: A, nombre: "Empresa Alfa", destinos: [] });
    montar();
    await screen.findByText("Empresa Alfa");
    act(() => emitirContextoRoto("revocado"));
    servicio.listarContextos.mockResolvedValue(lista({ contexto_revocado: true }));
    fireEvent.click(await screen.findByRole("button", { name: "Volver a mi empresa" }));
    await waitFor(() => expect(servicio.cambiarContexto).toHaveBeenCalledWith(A));
  });
});
