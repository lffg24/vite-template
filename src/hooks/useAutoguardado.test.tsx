import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAutoguardado } from "./useAutoguardado";

describe("useAutoguardado", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("espera a la pausa y guarda una vez", async () => {
    const guardar = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useAutoguardado(guardar, 1000));
    act(() => {
      result.current.marcar();
      result.current.marcar();
    });
    expect(guardar).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(guardar).toHaveBeenCalledOnce();
    expect(result.current.estado).toBe("guardado");
  });

  it("no lanza dos guardados a la vez y no pierde lo escrito mientras tanto", async () => {
    const pendientes: (() => void)[] = [];
    const guardar = vi.fn(() => new Promise<void>((listo) => pendientes.push(listo)));
    const { result } = renderHook(() => useAutoguardado(guardar, 1000));
    act(() => result.current.marcar());
    await act(() => vi.advanceTimersByTimeAsync(1000));
    act(() => result.current.marcar());
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(guardar).toHaveBeenCalledTimes(1);
    await act(async () => pendientes[0]());
    expect(guardar).toHaveBeenCalledTimes(2);
    await act(async () => pendientes[1]());
    expect(result.current.hayPendientes()).toBe(false);
  });

  it("ante un conflicto deja de intentarlo", async () => {
    const guardar = vi.fn().mockRejectedValue(Object.assign(new Error("Otra persona guardó."), { status: 409 }));
    const { result } = renderHook(() => useAutoguardado(guardar, 1000));
    act(() => result.current.marcar());
    await act(() => vi.advanceTimersByTimeAsync(1000));
    act(() => result.current.marcar());
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(guardar).toHaveBeenCalledOnce();
    expect(result.current.estado).toBe("conflicto");
    expect(result.current.hayPendientes()).toBe(true);
  });

  it("tras un fallo cualquiera se puede reintentar", async () => {
    const guardar = vi.fn().mockRejectedValueOnce(new Error("Sin red.")).mockResolvedValue(undefined);
    const { result } = renderHook(() => useAutoguardado(guardar, 1000));
    act(() => result.current.marcar());
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(result.current.estado).toBe("error");
    await act(async () => {
      await result.current.guardarAhora();
    });
    expect(result.current.estado).toBe("guardado");
  });
});
