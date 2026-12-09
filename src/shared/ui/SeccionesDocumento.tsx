// src/shared/ui/SeccionesDocumento.tsx
//
// El cuerpo de un documento controlado: secciones en orden, una abierta a la vez.
//
// Existe porque todo documento (política, procedimiento, plan…) de cualquier
// módulo se escribe igual: índice que se reordena, secciones que se agregan o
// quitan —salvo las obligatorias— y un editor para la que está abierta. Solo
// hay UN editor montado: cuarenta a la vez serían lentos y confusos.
//
// No guarda nada: entrega la lista nueva en cada cambio.

import { useRef, useState } from "react";
import { ListTree, PencilLine, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { Caja } from "./Caja";
import { DialogoConfirmacion } from "./DialogoConfirmacion";
import { EditorDocumento, type ContenidoDocumento, type DatoAutomatico } from "./EditorDocumento";
import { FilaOrdenable, ListaOrdenable } from "./ListaOrdenable";

export type SeccionDocumento = { id: string; titulo: string; obligatoria: boolean; contenido: ContenidoDocumento };

export const MAX_SECCIONES = 40;

const estaVacia = (c: ContenidoDocumento) => (c.content ?? []).every((n) => n.type === "paragraph" && !n.content?.length);

export function SeccionesDocumento({
  secciones,
  alCambiar,
  datos = [],
  soloLectura = false,
  pie,
}: {
  secciones: SeccionDocumento[];
  alCambiar?: (secciones: SeccionDocumento[]) => void;
  datos?: DatoAutomatico[];
  soloLectura?: boolean;
  /** Marca al final de la vista de lectura: «Sin aprobar». */
  pie?: string;
}) {
  const [activa, setActiva] = useState(secciones[0]?.id);
  const [verIndice, setVerIndice] = useState(false);
  const [nueva, setNueva] = useState("");
  const [quitando, setQuitando] = useState<SeccionDocumento | null>(null);
  // El editor conserva el primer aviso que recibió: se lee siempre lo último.
  const ultimas = useRef(secciones);
  ultimas.current = secciones;
  const publicar = (nuevas: SeccionDocumento[]) => {
    ultimas.current = nuevas;
    alCambiar?.(nuevas);
  };

  const agregar = () => {
    const titulo = nueva.trim();
    if (!titulo || secciones.length >= MAX_SECCIONES) return;
    const id = `n${Date.now().toString(36)}${secciones.length}`;
    publicar([...ultimas.current, { id, titulo, obligatoria: false, contenido: { type: "doc", content: [{ type: "paragraph" }] } }]);
    setActiva(id);
    setNueva("");
  };

  return (
    <div className={soloLectura ? undefined : "grid gap-4 xl:grid-cols-[17rem_1fr]"}>
      {soloLectura ? null : (
        <aside aria-label="Índice del documento" className="space-y-3 xl:sticky xl:top-4 xl:self-start">
          <Button type="button" variant="relOutline" className="w-full xl:hidden" aria-expanded={verIndice} aria-controls="indice-secciones" onClick={() => setVerIndice(!verIndice)}>
            <ListTree aria-hidden="true" />
            {verIndice ? "Ocultar índice" : `Índice y orden (${secciones.length} secciones)`}
          </Button>
          <div id="indice-secciones" className={verIndice ? "space-y-3" : "hidden space-y-3 xl:block"}>
            <ListaOrdenable
              ids={secciones.map((s) => s.id)}
              alReordenar={(ids) => publicar(ids.map((id) => secciones.find((s) => s.id === id)!))}
              className="space-y-2"
            >
              {secciones.map((s, i) => (
                <FilaOrdenable key={s.id} id={s.id} etiqueta={s.titulo} className="items-center p-1.5">
                  <Button
                    type="button"
                    variant="relGhost"
                    onClick={() => setActiva(s.id)}
                    aria-current={activa === s.id ? "true" : undefined}
                    className="w-full justify-start whitespace-normal px-2 text-left aria-current:bg-rel-accent-subtle"
                  >
                    {i + 1}. {s.titulo}
                  </Button>
                </FilaOrdenable>
              ))}
            </ListaOrdenable>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                agregar();
              }}
            >
              <Input aria-label="Nombre de la sección nueva" placeholder="Nueva sección" value={nueva} maxLength={120} onChange={(e) => setNueva(e.target.value)} />
              <Button type="submit" variant="relOutline" aria-label="Agregar sección" disabled={!nueva.trim() || secciones.length >= MAX_SECCIONES}>
                <Plus aria-hidden="true" />
              </Button>
            </form>
          </div>
        </aside>
      )}

      <Caja papel="panel" aire="amplio" className="min-w-0 space-y-6">
        {secciones.map((s, i) => {
          const abierta = !soloLectura && activa === s.id;
          return (
            <section key={s.id} aria-label={s.titulo}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="min-w-0 font-rel-heading text-base font-black text-rel-dark">
                  {i + 1}. {s.titulo}
                </h2>
                {soloLectura ? null : !abierta ? (
                  <Button type="button" variant="relGhost" onClick={() => setActiva(s.id)} aria-label={`Editar ${s.titulo}`}>
                    <PencilLine aria-hidden="true" />
                    Editar
                  </Button>
                ) : s.obligatoria ? (
                  <span className="text-xs text-rel-muted">Sección obligatoria</span>
                ) : secciones.length > 1 ? (
                  <Button type="button" variant="relGhost" onClick={() => setQuitando(s)}>
                    <Trash2 aria-hidden="true" />
                    Quitar sección
                  </Button>
                ) : null}
              </div>
              <div className="mt-2">
                {!abierta && estaVacia(s.contenido) ? (
                  <p className="text-sm italic text-rel-muted">Sin contenido todavía.</p>
                ) : (
                  <EditorDocumento
                    key={`${s.id}-${abierta}`}
                    etiqueta={s.titulo}
                    valor={s.contenido}
                    datos={datos}
                    soloLectura={!abierta}
                    alCambiar={(contenido) => publicar(ultimas.current.map((x) => (x.id === s.id ? { ...x, contenido } : x)))}
                  />
                )}
              </div>
            </section>
          );
        })}
        {soloLectura && pie ? (
          <p className="border-t border-rel-border pt-3 text-center text-xs font-semibold uppercase tracking-widest text-rel-muted">{pie}</p>
        ) : null}
      </Caja>

      <DialogoConfirmacion
        abierto={quitando !== null}
        alCerrar={() => setQuitando(null)}
        tono="peligro"
        titulo={`¿Quitar «${quitando?.titulo ?? ""}»?`}
        descripcion="Se quita con todo lo que tenga escrito."
        etiquetaConfirmar="Quitar"
        alConfirmar={() => {
          publicar(ultimas.current.filter((x) => x.id !== quitando!.id));
          setQuitando(null);
        }}
      />
    </div>
  );
}
