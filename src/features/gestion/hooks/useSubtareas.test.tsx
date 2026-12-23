import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { listarSubtareasGestion } from "../api";
import { issueDePrueba } from "../pruebas";
import { useSubtareas, type CambioIssue } from "./useSubtareas";

vi.mock("../api", () => ({ listarSubtareasGestion: vi.fn() }));

const hija = (id: string, extra = {}) => issueDePrueba({ id, padre_issue_id: "p", estado_categoria: "POR_HACER", ...extra });
const listar = vi.mocked(listarSubtareasGestion);

describe("useSubtareas", () => {
  beforeEach(() => {
    window.localStorage.clear();
    listar.mockReset();
    listar.mockImplementation(async (_e, _p, _i, o) => o?.cursor
      ? { items: [hija("b"), hija("c")], siguiente: null, total: 3, cerradas: 0 }
      : { items: [hija("a"), hija("b")], siguiente: "|2", total: 3, cerradas: 0 });
  });

  it("acumula tandas sin repetir", async () => {
    const { result } = renderHook(() => useSubtareas("e", "pr", "personal", "p"));
    await waitFor(() => expect(result.current.items).toHaveLength(2));
    act(() => result.current.cargarMas());
    await waitFor(() => expect(result.current.items.map((i) => i.id)).toEqual(["a", "b", "c"]));
    expect(result.current.hayMas).toBe(false);
  });

  it("refleja una creada y una finalizada sin volver a pedir", async () => {
    const { result, rerender } = renderHook(
      ({ cambio }: { cambio: CambioIssue | null }) => useSubtareas("e", "pr", "personal", "p", cambio),
      { initialProps: { cambio: null as CambioIssue | null } },
    );
    await waitFor(() => expect(result.current.items).toHaveLength(2));
    rerender({ cambio: { issue: hija("n"), nuevo: true } });
    await waitFor(() => expect(result.current.total).toBe(4));
    expect(result.current.items[0].id).toBe("n");
    rerender({ cambio: { issue: hija("a", { estado_categoria: "HECHO" }), nuevo: false } });
    await waitFor(() => expect(result.current.cerradas).toBe(1));
    expect(listar).toHaveBeenCalledTimes(1);
  });

  it("recuerda «ocultar finalizadas» y vuelve a pedir con el filtro", async () => {
    const { result } = renderHook(() => useSubtareas("e", "pr", "personal", "p"));
    await waitFor(() => expect(result.current.items).toHaveLength(2));
    act(() => result.current.cambiarOcultar(true));
    await waitFor(() => expect(listar.mock.calls.at(-1)?.[3]?.ocultarCerradas).toBe(true));
    expect(window.localStorage.getItem("abril360.gestion.subtareas.ocultarFinalizadas")).toBe("1");
  });

  it("sin padre no pide nada", () => {
    renderHook(() => useSubtareas("e", "pr", "personal", null));
    expect(listar).not.toHaveBeenCalled();
  });
});
