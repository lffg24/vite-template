// Comentarios e historial de un issue en pestañas, para que la actividad no
// alargue la ficha. Los datos los trae `useActividadIssue`.

import { useId, useState, type FormEvent } from "react";
import { History, MessageSquare } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { Pestanas } from "@/shared/ui/Pestanas";
import type { useActividadIssue, VistaActividad } from "../hooks/useActividadIssue";

export function ActividadIssuePanel({
  datos,
  alComentar,
}: {
  datos: ReturnType<typeof useActividadIssue>;
  /** Sin esto no se ofrece comentar. */
  alComentar?: (texto: string) => Promise<void>;
}) {
  const id = useId();
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const enComentarios = datos.vista === "comentarios";

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const limpio = texto.trim();
    if (!limpio || !alComentar) return;
    setEnviando(true);
    setErrorEnvio(null);
    try {
      await alComentar(limpio);
      setTexto("");
    } catch (e) {
      setErrorEnvio(e instanceof Error ? e.message : "No pudimos publicar el comentario.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section aria-labelledby={`${id}-titulo`} className="space-y-3">
      <h3 id={`${id}-titulo`} className="font-rel-heading text-base font-bold text-rel-dark">Actividad</h3>
      <Pestanas<VistaActividad>
        etiqueta="Actividad del issue"
        aspecto="pildora"
        valor={datos.vista}
        alCambiar={datos.cambiarVista}
        pestanas={[
          { id: "comentarios", nombre: "Comentarios", icono: MessageSquare },
          { id: "historial", nombre: "Historial", icono: History },
        ]}
      >
        <div className="space-y-3 pt-3">
          {enComentarios && alComentar ? (
            <form className="space-y-2" onSubmit={enviar}>
              <Textarea
                aria-label="Agregar comentario"
                value={texto}
                rows={2}
                onChange={(e) => setTexto(e.target.value)}
                maxLength={8000}
                placeholder="Escribe una actualización para el equipo…"
              />
              {errorEnvio ? <p role="alert" className="text-sm text-rel-danger">{errorEnvio}</p> : null}
              {texto.trim() ? (
                <div className="flex justify-end">
                  <Button type="submit" variant="rel" disabled={enviando}>{enviando ? "Publicando…" : "Comentar"}</Button>
                </div>
              ) : null}
            </form>
          ) : null}
          {datos.error ? <p role="alert" className="text-sm text-rel-danger">{datos.error}</p> : null}
          {datos.actividad.length > 0 ? (
            <ol className="max-h-96 divide-y divide-rel-border overflow-y-auto rounded-rel-card border border-rel-border" tabIndex={0} aria-label={enComentarios ? "Comentarios" : "Historial"}>
              {datos.actividad.map((evento) => (
                <li key={evento.id} className="p-3 text-sm">
                  <p className="break-words text-rel-dark">
                    <span className="font-semibold">{evento.autor}</span>
                    <span className="ml-2 text-xs text-rel-muted">{evento.cuando}</span>
                  </p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-rel-dark">{evento.texto}</p>
                </li>
              ))}
            </ol>
          ) : datos.cargando ? (
            <p role="status" className="text-sm text-rel-muted">Cargando actividad…</p>
          ) : datos.error ? null : (
            <EstadoVacio escena="ninguna" titulo={enComentarios ? "Todavía no hay comentarios" : "Todavía no hay cambios registrados"} />
          )}
          {datos.hayMas ? (
            <Button type="button" variant="relOutline" className="w-full" disabled={datos.cargando} onClick={datos.cargarMas}>
              {datos.cargando ? "Cargando…" : "Ver anteriores"}
            </Button>
          ) : null}
        </div>
      </Pestanas>
    </section>
  );
}
