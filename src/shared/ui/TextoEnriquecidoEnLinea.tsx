// src/shared/ui/TextoEnriquecidoEnLinea.tsx
//
// Un texto largo con formato (títulos, negritas, listas, tablas) que se edita
// donde se lee: clic sobre el texto abre el editor; «Guardar» lo confirma y
// «Cancelar» lo deja como estaba.
//
// ## Por qué existe
//
// `CampoEnLinea` de texto largo no da formato, y una descripción de trabajo
// necesita al menos listas y tablas. El editor ya existe (`EditorDocumento`, el
// de los documentos controlados); esto solo le pone el gesto de edición en
// línea y el guardado con error.
//
// ## Qué decide y qué no
//
// - Decide el gesto y que un documento sin texto se guarde como «sin valor»
//   (`null`), no como un párrafo vacío.
// - NO guarda: `alGuardar` recibe el documento (o `null`). Si lanza, el mensaje
//   aparece y el editor sigue abierto con lo escrito.
// - El editor se carga bajo demanda (Tiptap pesa): quien nunca abre una
//   descripción no lo descarga.
//
// ## Móvil
//
// La barra de formato se parte en líneas y cada botón mide 44 px; Guardar y
// Cancelar ocupan el ancho completo en pantalla estrecha. Las tablas largas
// desplazan dentro del propio texto, no la página.
//
// ## Accesibilidad
//
// En reposo el texto es un botón con nombre «Editar <etiqueta>». Ctrl/Cmd +
// Enter guarda y Escape cancela desde dentro del editor.

import { Suspense, lazy, useState, type KeyboardEvent } from "react";
import type { JSONContent } from "@tiptap/react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { documentoVacio } from "./documentoTexto";

const Editor = lazy(() => import("./EditorDocumento").then((m) => ({ default: m.EditorDocumento })));

export function TextoEnriquecidoEnLinea({
  etiqueta,
  valor,
  alGuardar,
  vacio = "Agrega un texto…",
  soloLectura = false,
  className,
}: {
  /** Nombre accesible del dato: «Descripción». */
  etiqueta: string;
  valor: JSONContent | null;
  /** `null` = sin valor. Si lanza, se muestra el mensaje y el editor sigue abierto. */
  alGuardar: (documento: JSONContent | null) => Promise<void> | void;
  vacio?: string;
  soloLectura?: boolean;
  className?: string;
}) {
  const [editando, setEditando] = useState(false);
  const [borrador, setBorrador] = useState<JSONContent | null>(valor);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const vaciaEnReposo = documentoVacio(valor);

  function abrir() {
    setBorrador(valor);
    setError(null);
    setEditando(true);
  }

  async function guardar() {
    if (guardando) return;
    const nuevo = documentoVacio(borrador) ? null : borrador;
    if (JSON.stringify(nuevo) === JSON.stringify(documentoVacio(valor) ? null : valor)) {
      setEditando(false);
      return;
    }
    setGuardando(true);
    setError(null);
    try {
      await alGuardar(nuevo);
      setEditando(false);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "No pudimos guardar el cambio.");
    } finally {
      setGuardando(false);
    }
  }

  function alPulsar(evento: KeyboardEvent<HTMLDivElement>) {
    if (evento.key === "Escape") {
      evento.stopPropagation();
      setEditando(false);
    } else if (evento.key === "Enter" && (evento.ctrlKey || evento.metaKey)) {
      evento.preventDefault();
      void guardar();
    }
  }

  const cargando = <p role="status" className="py-2 text-sm text-rel-muted">Cargando editor…</p>;

  if (!editando) {
    if (soloLectura) {
      return (
        <div className={className}>
          {vaciaEnReposo ? <p className="py-2 text-sm text-rel-muted">{vacio}</p> : (
            <Suspense fallback={cargando}>{valor ? <Editor valor={valor} etiqueta={etiqueta} soloLectura /> : null}</Suspense>
          )}
        </div>
      );
    }
    return (
      <div
        role="button"
        tabIndex={0}
        aria-label={`Editar ${etiqueta}`}
        onClick={abrir}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(); } }}
        className={cn(
          "-mx-2 min-h-11 cursor-text rounded-rel-control px-2 py-2 transition-colors duration-exit motion-reduce:transition-none",
          "hover:bg-rel-neutral-subtle focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rel-primary",
          className,
        )}
      >
        {vaciaEnReposo ? <p className="text-sm text-rel-muted">{vacio}</p> : (
          <Suspense fallback={cargando}>{valor ? <Editor valor={valor} etiqueta={etiqueta} soloLectura /> : null}</Suspense>
        )}
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)} onKeyDown={alPulsar}>
      <Suspense fallback={cargando}>
        <Editor
          valor={borrador ?? { type: "doc", content: [{ type: "paragraph" }] }}
          alCambiar={setBorrador}
          etiqueta={etiqueta}
        />
      </Suspense>
      {error ? <p role="alert" className="text-sm text-rel-danger">{error}</p> : null}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="relOutline" disabled={guardando} onClick={() => setEditando(false)}>Cancelar</Button>
        <Button type="button" variant="rel" disabled={guardando} onClick={() => { void guardar(); }}>
          {guardando ? "Guardando…" : "Guardar"}
        </Button>
      </div>
    </div>
  );
}
