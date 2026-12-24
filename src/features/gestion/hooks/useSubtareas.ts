import { useCallback, useEffect, useRef, useState } from "react";

import { listarSubtareasGestion, type AmbitoGestion } from "../api";
import { mensajeError } from "../errores";
import type { IssueGestion } from "../types";

const CLAVE_OCULTAR = "abril360.gestion.subtareas.ocultarFinalizadas";

/** Un issue que se acaba de crear o editar, para reflejarlo sin volver a pedir nada. */
export type CambioIssue = { issue: IssueGestion; nuevo: boolean };

const leerPreferencia = () => {
  try { return window.localStorage.getItem(CLAVE_OCULTAR) === "1"; } catch { return false; }
};

/**
 * Las subtareas de UN issue, por tandas. Las creadas o editadas en esta sesión
 * se aplican sobre lo ya cargado: no se recarga la lista entera por un cambio.
 */
export function useSubtareas(
  espacioId: string, proyectoId: string, ambito: AmbitoGestion, padreId: string | null,
  cambio: CambioIssue | null = null,
) {
  const [items, setItems] = useState<IssueGestion[]>([]);
  const [siguiente, setSiguiente] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [cerradas, setCerradas] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ocultarCerradas, setOcultar] = useState(leerPreferencia);
  const [intento, setIntento] = useState(0);
  // Una respuesta que llega después de cambiar de issue o de filtro se descarta.
  const tanda = useRef(0);

  const pedir = useCallback(async (cursor: string | null, signal?: AbortSignal) => {
    if (!padreId) return;
    const mia = cursor === null ? ++tanda.current : tanda.current;
    setCargando(true);
    setError(null);
    try {
      const pagina = await listarSubtareasGestion(
        espacioId, proyectoId, padreId, { cursor, ocultarCerradas, signal }, ambito);
      if (signal?.aborted || mia !== tanda.current) return;
      setItems((actual) => {
        if (cursor === null) return pagina.items;
        const vistos = new Set(actual.map((i) => i.id));
        return [...actual, ...pagina.items.filter((i) => !vistos.has(i.id))];
      });
      setSiguiente(pagina.siguiente);
      setTotal(pagina.total);
      setCerradas(pagina.cerradas);
    } catch (e) {
      if (!signal?.aborted && mia === tanda.current) setError(mensajeError(e));
    } finally {
      if (!signal?.aborted && mia === tanda.current) setCargando(false);
    }
  }, [espacioId, proyectoId, ambito, padreId, ocultarCerradas]);

  useEffect(() => {
    const controller = new AbortController();
    setItems([]); setSiguiente(null); setTotal(0); setCerradas(0);
    void pedir(null, controller.signal);
    return () => controller.abort();
  }, [pedir, intento]);

  const aplicado = useRef(cambio);
  useEffect(() => {
    if (!cambio || cambio === aplicado.current) return;
    aplicado.current = cambio;
    const { issue, nuevo } = cambio;
    if (!padreId || issue.padre_issue_id !== padreId) return;
    if (nuevo) {
      setItems((actual) => [issue, ...actual.filter((i) => i.id !== issue.id)]);
      setTotal((n) => n + 1);
      return;
    }
    setItems((actual) => {
      const antes = actual.find((i) => i.id === issue.id);
      if (antes) {
        const delta = Number(issue.estado_categoria === "HECHO") - Number(antes.estado_categoria === "HECHO");
        if (delta) setCerradas((n) => n + delta);
      }
      return actual.flatMap((i) => i.id !== issue.id ? [i]
        : ocultarCerradas && issue.estado_categoria === "HECHO" ? [] : [issue]);
    });
  }, [cambio, padreId, ocultarCerradas]);

  const cambiarOcultar = useCallback((valor: boolean) => {
    setOcultar(valor);
    try { window.localStorage.setItem(CLAVE_OCULTAR, valor ? "1" : "0"); } catch { /* sin almacenamiento */ }
  }, []);

  return {
    items, total, cerradas, cargando, error, ocultarCerradas, cambiarOcultar,
    hayMas: siguiente !== null,
    cargarMas: () => { if (siguiente && !cargando) void pedir(siguiente); },
    reintentar: () => setIntento((n) => n + 1),
  };
}
