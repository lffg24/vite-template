// Guardar solo, sin perder trabajo ni pisar el de otro.
//
// La pantalla avisa con `marcar()` en cada cambio; a la pausa se guarda. Nunca
// hay dos guardados a la vez y lo escrito mientras se guardaba sale en el
// siguiente. Un 409 detiene todo: otra persona cambió lo mismo y decidir es
// suyo, no del temporizador.
import { useCallback, useEffect, useRef, useState } from "react";

export type EstadoGuardado = "sin-cambios" | "pendiente" | "guardando" | "guardado" | "error" | "conflicto";

export function useAutoguardado(guardar: () => Promise<void>, espera = 1500) {
  const [estado, setEstado] = useState<EstadoGuardado>("sin-cambios");
  const [error, setError] = useState("");
  const accion = useRef(guardar);
  accion.current = guardar;
  const cambios = useRef(0);
  const guardados = useRef(0);
  const enVuelo = useRef<Promise<boolean> | null>(null);
  const detenido = useRef(false);
  const reloj = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** Guarda lo pendiente. Devuelve `true` si no queda nada por guardar. */
  const guardarAhora = useCallback(async (): Promise<boolean> => {
    clearTimeout(reloj.current);
    while (enVuelo.current) await enVuelo.current;
    while (cambios.current !== guardados.current) {
      if (detenido.current) return false;
      const hasta = cambios.current;
      setEstado("guardando");
      enVuelo.current = accion.current().then(
        () => {
          guardados.current = hasta;
          setError("");
          setEstado(cambios.current === hasta ? "guardado" : "pendiente");
          return true;
        },
        (fallo: Error & { status?: number }) => {
          if (fallo.status === 409) detenido.current = true;
          setError(fallo.message);
          setEstado(fallo.status === 409 ? "conflicto" : "error");
          return false;
        },
      );
      const bien = await enVuelo.current;
      enVuelo.current = null;
      if (!bien) return false;
    }
    return true;
  }, []);

  const marcar = useCallback(() => {
    cambios.current += 1;
    if (detenido.current) return;
    setEstado((e) => (e === "guardando" ? e : "pendiente"));
    clearTimeout(reloj.current);
    reloj.current = setTimeout(() => void guardarAhora(), espera);
  }, [espera, guardarAhora]);

  const hayPendientes = useCallback(() => cambios.current !== guardados.current, []);

  useEffect(() => {
    const avisar = (e: BeforeUnloadEvent) => {
      if (hayPendientes()) e.preventDefault();
    };
    window.addEventListener("beforeunload", avisar);
    return () => {
      window.removeEventListener("beforeunload", avisar);
      clearTimeout(reloj.current);
    };
  }, [hayPendientes]);

  return { estado, error, marcar, guardarAhora, hayPendientes };
}
