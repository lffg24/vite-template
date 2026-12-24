// src/shared/ui/CreacionRapida.tsx
//
// Crear algo escribiendo su nombre y pulsando Enter, sin abrir un formulario.
//
// ## Por qué existe
//
// Para cargar varias cosas seguidas (subtareas, pendientes) un modal por cada
// una estorba. Aquí se escribe el título, opcionalmente la descripción, Enter,
// y el campo queda listo para la siguiente.
//
//   - Enter crea, desde el título o desde la descripción.
//   - Mayús+Enter hace un salto de línea en la descripción.
//   - Escape cierra.
//   - Si el servidor rechaza, lo escrito NO se pierde y se dice por qué.
//
// No sabe qué está creando: recibe `alCrear` y, si hay varios tipos, `opciones`.

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Desplegable } from "@/shared/ui/Desplegable";

export function CreacionRapida({
  etiqueta,
  opciones,
  alCrear,
  alCerrar,
  maxTitulo = 240,
}: {
  /** Qué se crea, en singular: «subtarea». */
  etiqueta: string;
  /** Solo se muestra el selector si hay más de una. */
  opciones?: ReadonlyArray<{ valor: string; etiqueta: string }>;
  /** Lanza un `Error` con el motivo en lenguaje claro si no se pudo crear. */
  alCrear: (datos: { titulo: string; descripcion: string; opcion: string }) => Promise<void>;
  alCerrar: () => void;
  maxTitulo?: number;
}) {
  const id = useId();
  const campoTitulo = useRef<HTMLInputElement>(null);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [opcion, setOpcion] = useState(opciones?.[0]?.valor ?? "");
  const [creando, setCreando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creadas, setCreadas] = useState(0);

  useEffect(() => { campoTitulo.current?.focus(); }, [creadas]);

  async function crear() {
    if (creando || !titulo.trim()) return;
    setCreando(true);
    setError(null);
    try {
      await alCrear({ titulo: titulo.trim(), descripcion: descripcion.trim(), opcion });
      setTitulo("");
      setDescripcion("");
      setCreadas((n) => n + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos crear.");
    } finally {
      setCreando(false);
    }
  }

  function teclado(evento: KeyboardEvent) {
    if (evento.key === "Escape") {
      // Que no cierre también la ventana que contiene el campo.
      evento.preventDefault();
      evento.stopPropagation();
      alCerrar();
    } else if (evento.key === "Enter" && !evento.shiftKey && !evento.nativeEvent.isComposing) {
      evento.preventDefault();
      void crear();
    }
  }

  return (
    <div className="space-y-2 rounded-rel-card border border-rel-border p-3" onKeyDown={teclado}>
      <div className="flex flex-col gap-2 sm:flex-row">
        {opciones && opciones.length > 1 ? (
          <div className="sm:w-48">
            <Desplegable aria-label={`Tipo de ${etiqueta}`} value={opcion} onChange={(e) => setOpcion(e.target.value)}>
              {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
            </Desplegable>
          </div>
        ) : null}
        <Input
          ref={campoTitulo}
          aria-label={`Nombre de la ${etiqueta}`}
          placeholder="¿Qué hay que hacer?"
          value={titulo}
          maxLength={maxTitulo}
          readOnly={creando}
          onChange={(e) => setTitulo(e.target.value)}
        />
      </div>
      <Textarea
        aria-label="Descripción (opcional)"
        placeholder="Descripción (opcional). Enter crea."
        rows={2}
        value={descripcion}
        maxLength={8000}
        readOnly={creando}
        onChange={(e) => setDescripcion(e.target.value)}
      />
      {error ? <p id={`${id}-error`} role="alert" className="text-sm text-rel-danger">{error}</p> : null}
      <p role="status" className="sr-only">{creadas > 0 ? `Creadas: ${creadas}` : ""}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="relOutline" onClick={alCerrar}>Cerrar</Button>
        <Button type="button" variant="rel" disabled={creando || !titulo.trim()} onClick={() => void crear()}>
          {creando ? "Creando…" : "Crear"}
        </Button>
      </div>
    </div>
  );
}
