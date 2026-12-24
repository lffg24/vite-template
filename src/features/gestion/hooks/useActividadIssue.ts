import { useCallback, useEffect, useState } from "react";

import { listarComentariosGestion, listarHistorialGestion, type AmbitoGestion } from "../api";
import { mensajeError } from "../errores";
import type { ComentarioGestion, EventoGestion } from "../types";

export interface ActividadIssue {
  id: string;
  autor: string;
  texto: string;
  cuando: string;
}

export type VistaActividad = "comentarios" | "historial";

const CUANDO = { dateStyle: "medium", timeStyle: "short" } as const;
const fecha = (iso: string) => new Date(iso).toLocaleString("es-CO", CUANDO);

const ACCION: Record<string, string> = {
  CREADO: "creó el issue.",
  ARCHIVADO: "archivó el issue.",
  REORDENADO: "cambió el orden del issue.",
  PADRE: "actualizó su relación de subtarea.",
  ASIGNACION: "cambió la persona asignada.",
  EDITADO: "actualizó la ficha del issue.",
};

const deComentario = (c: ComentarioGestion): ActividadIssue => ({
  id: `comentario-${c.id}`, autor: c.nombre ?? `Usuario ${c.autor_id}`, texto: c.contenido, cuando: fecha(c.creado_en),
});

function deEvento(h: EventoGestion): ActividadIssue {
  const detalle = h.nuevo?.estado ?? h.nuevo?.prioridad ?? h.nuevo?.valor;
  const texto = h.tipo === "TRANSICION" ? `cambió el estado a ${String(detalle ?? "otro estado")}.`
    : h.tipo === "PRIORIDAD" ? `cambió la prioridad a ${String(detalle ?? "otra prioridad")}.`
      : (ACCION[h.tipo] ?? "actualizó el issue.");
  return { id: `evento-${h.id}`, autor: h.nombre ?? `Usuario ${h.actor_id}`, texto, cuando: fecha(h.creado_en) };
}

/**
 * La actividad de UN issue, del más reciente al más antiguo y por tandas. Solo
 * se pide la vista que se está mirando: el historial no se carga si no se abre.
 * Cada ventana abierta tiene la suya.
 */
export function useActividadIssue(
  espacioId: string, proyectoId: string, ambito: AmbitoGestion, issueId: string | null,
) {
  const [vista, setVista] = useState<VistaActividad>("comentarios");
  const [actividad, setActividad] = useState<ActividadIssue[]>([]);
  const [siguiente, setSiguiente] = useState<number | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const pedir = useCallback(async (desde: number, signal?: AbortSignal) => {
    if (!issueId) return;
    setCargando(true);
    setError(null);
    try {
      let nuevos: ActividadIssue[];
      let proximo: number | null;
      if (vista === "comentarios") {
        const pagina = await listarComentariosGestion(espacioId, proyectoId, issueId, signal, ambito, desde);
        nuevos = pagina.items.map(deComentario);
        proximo = pagina.siguiente;
      } else {
        const pagina = await listarHistorialGestion(espacioId, proyectoId, issueId, signal, ambito, desde);
        // Los comentarios ya tienen su pestaña.
        nuevos = pagina.items.filter((h) => !["COMENTARIO_CREADO", "COMENTARIO_EDITADO"].includes(h.tipo)).map(deEvento);
        proximo = pagina.siguiente;
      }
      if (signal?.aborted) return;
      setActividad((actual) => {
        if (desde === 0) return nuevos;
        const vistos = new Set(actual.map((a) => a.id));
        return [...actual, ...nuevos.filter((a) => !vistos.has(a.id))];
      });
      setSiguiente(proximo);
    } catch (e) {
      if (!signal?.aborted) setError(mensajeError(e));
    } finally {
      if (!signal?.aborted) setCargando(false);
    }
  }, [espacioId, proyectoId, ambito, issueId, vista]);

  useEffect(() => {
    const controller = new AbortController();
    setActividad([]);
    setSiguiente(null);
    void pedir(0, controller.signal);
    return () => controller.abort();
  }, [pedir, version]);

  return {
    vista,
    cambiarVista: setVista,
    actividad,
    cargando,
    error,
    hayMas: siguiente !== null,
    cargarMas: () => { if (siguiente !== null && !cargando) void pedir(siguiente); },
    recargar: useCallback(() => setVersion((v) => v + 1), []),
  };
}
