import { useCallback, useEffect, useState } from "react";

import { listarComentariosGestion, listarHistorialGestion, type AmbitoGestion } from "../api";
import { mensajeError } from "../errores";
import type { ActividadIssue } from "../components/DetalleIssue";

const CUANDO = { dateStyle: "medium", timeStyle: "short" } as const;

const ACCION: Record<string, string> = {
  CREADO: "creó el issue.",
  ARCHIVADO: "archivó el issue.",
  REORDENADO: "cambió el orden del issue.",
  PADRE: "actualizó su relación de subtarea.",
  ASIGNACION: "cambió la persona asignada.",
  EDITADO: "actualizó la ficha del issue.",
};

/**
 * Comentarios y cambios de UN issue, del más reciente al más antiguo.
 * Cada ventana abierta tiene el suyo: un modal y un panel lateral pueden estar
 * a la vez, cada uno con la actividad de su issue.
 */
export function useActividadIssue(
  espacioId: string, proyectoId: string, ambito: AmbitoGestion, issueId: string | null,
) {
  const [actividad, setActividad] = useState<ActividadIssue[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!issueId) { setActividad([]); return; }
    const controller = new AbortController();
    setCargando(true);
    setError(null);
    Promise.all([
      listarComentariosGestion(espacioId, proyectoId, issueId, controller.signal, ambito),
      listarHistorialGestion(espacioId, proyectoId, issueId, controller.signal, ambito),
    ]).then(([comentarios, historial]) => {
      if (controller.signal.aborted) return;
      const eventos = [
        ...comentarios.items.map((c) => ({
          id: `comentario-${c.id}`, autor: c.nombre ?? `Usuario ${c.autor_id}`,
          texto: `comentó: “${c.contenido}”`, creado: c.creado_en,
        })),
        ...historial.items.filter((h) => !["COMENTARIO_CREADO", "COMENTARIO_EDITADO"].includes(h.tipo)).map((h) => {
          const detalle = h.nuevo?.estado ?? h.nuevo?.prioridad ?? h.nuevo?.valor;
          const texto = h.tipo === "TRANSICION" ? `cambió el estado a ${String(detalle ?? "otro estado")}.`
            : h.tipo === "PRIORIDAD" ? `cambió la prioridad a ${String(detalle ?? "otra prioridad")}.`
              : (ACCION[h.tipo] ?? "actualizó el issue.");
          return { id: `evento-${h.id}`, autor: h.nombre ?? `Usuario ${h.actor_id}`, texto, creado: h.creado_en };
        }),
      ].sort((a, b) => Date.parse(b.creado) - Date.parse(a.creado));
      setActividad(eventos.map((e) => ({
        id: e.id, autor: e.autor, texto: e.texto, cuando: new Date(e.creado).toLocaleString("es-CO", CUANDO),
      })));
    }).catch((e: unknown) => {
      if (!controller.signal.aborted) setError(mensajeError(e));
    }).finally(() => {
      if (!controller.signal.aborted) setCargando(false);
    });
    return () => controller.abort();
  }, [espacioId, proyectoId, ambito, issueId, version]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);
  return { actividad, cargando, error, recargar };
}
