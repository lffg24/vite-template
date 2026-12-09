// Listado paginado por cursor: carga, error, reintento y los controles que
// `TablaDatos` espera. Evita repetir en cada pantalla el historial de cursores
// y la protección contra respuestas que llegan tarde.
import { useEffect, useRef, useState } from "react";

type PaginaCursor<T, C> = { items: T[]; siguiente_cursor: C | null };

export function useListadoCursor<T, C = string>(
  cargar: (cursor: C | null) => Promise<PaginaCursor<T, C>>,
  /** Cambiar los filtros vuelve a la primera página. */
  filtros: string,
) {
  const [estado, setEstado] = useState<{ filtros: string; anteriores: (C | null)[]; cursor: C | null }>({
    filtros,
    anteriores: [],
    cursor: null,
  });
  if (estado.filtros !== filtros) setEstado({ filtros, anteriores: [], cursor: null });
  const [revision, setRevision] = useState(0);
  const [filas, setFilas] = useState<T[]>([]);
  const [siguiente, setSiguiente] = useState<C | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const pedido = useRef(cargar);
  pedido.current = cargar;

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError("");
    pedido
      .current(estado.cursor)
      .then((pagina) => {
        if (!vigente) return;
        setFilas(pagina.items);
        setSiguiente(pagina.siguiente_cursor);
      })
      .catch((e: Error) => {
        if (!vigente) return;
        setFilas([]);
        setSiguiente(null);
        setError(e.message);
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [estado, revision]);

  return {
    filas,
    cargando,
    error,
    recargar: () => setRevision((n) => n + 1),
    control: {
      modo: "cursor" as const,
      pagina: estado.anteriores.length + 1,
      hayAnterior: estado.anteriores.length > 0,
      haySiguiente: siguiente !== null,
      onAnterior: () =>
        setEstado((e) => ({ ...e, cursor: e.anteriores[e.anteriores.length - 1] ?? null, anteriores: e.anteriores.slice(0, -1) })),
      onSiguiente: () => setEstado((e) => ({ ...e, cursor: siguiente, anteriores: [...e.anteriores, e.cursor] })),
    },
  };
}
