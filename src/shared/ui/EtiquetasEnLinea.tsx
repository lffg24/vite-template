// src/shared/ui/EtiquetasEnLinea.tsx
//
// Una lista de valores cortos como etiquetas: correos de contacto, opciones de
// una selección múltiple. Cada etiqueta se agrega o se quita DONDE SE LEE, y el
// cambio se guarda al instante.
//
// ## Por qué existe
//
// «Varios correos» como un solo campo de texto separado por comas obliga a
// escribir sin errores y no dice cuál falló. Con etiquetas cada valor se valida
// al entrar, se ve por separado y se quita con un clic.
//
// ## Qué decide y qué no
//
// - Decide el gesto: Enter, coma, punto y coma, espacio o salir del campo
//   agregan; pegar una lista la parte en etiquetas; el botón × quita; no se
//   repite un valor (sin distinguir mayúsculas).
// - NO decide qué es válido: `validar` devuelve el motivo del rechazo o `null`.
//   Si algún valor es inválido no se agrega NINGUNO y lo escrito se conserva.
// - Con `opciones` no se escribe: una lista elige entre las que faltan.
// - Guardar es de quien la usa (`alGuardar` recibe la lista completa). Si lanza,
//   el mensaje aparece y la lista no cambia.
//
// ## Accesibilidad
//
// Grupo con nombre; cada etiqueta es un elemento de lista con su botón «Quitar
// X». El error es `role="alert"` y queda enlazado al campo. Los controles
// miden 44 px de alto.

import { Plus, X } from "lucide-react";
import { useId, useState, type ClipboardEvent, type KeyboardEvent } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Desplegable } from "@/shared/ui/Desplegable";

const SEPARADORES = /[\s,;]+/;

export function EtiquetasEnLinea({
  etiqueta,
  valores,
  alGuardar,
  validar,
  normalizar = (v) => v.trim(),
  opciones,
  maximo = 20,
  placeholder = "Escribe y pulsa Enter",
  vacio = "Sin valores",
  soloLectura = false,
  className,
}: {
  /** Nombre accesible del grupo: «Correos del cliente». */
  etiqueta: string;
  valores: string[];
  /** Recibe la lista completa. Si lanza, se muestra el mensaje y no cambia nada. */
  alGuardar: (nuevos: string[]) => Promise<void> | void;
  /** Devuelve el motivo si el valor no sirve, o `null`. */
  validar?: (valor: string) => string | null;
  normalizar?: (valor: string) => string;
  /** Si se da, se elige entre estas en vez de escribir. */
  opciones?: string[];
  maximo?: number;
  placeholder?: string;
  vacio?: string;
  soloLectura?: boolean;
  className?: string;
}) {
  const [texto, setTexto] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idError = useId();

  async function guardar(lista: string[]) {
    setGuardando(true);
    setError(null);
    try {
      await alGuardar(lista);
      return true;
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "No pudimos guardar el cambio.");
      return false;
    } finally {
      setGuardando(false);
    }
  }

  async function agregar(entrada: string) {
    const candidatos = entrada.split(SEPARADORES).map(normalizar).filter(Boolean);
    if (candidatos.length === 0) { setTexto(""); return; }
    for (const c of candidatos) {
      const motivo = validar?.(c);
      if (motivo) { setError(motivo); return; }
    }
    const existentes = new Set(valores.map((v) => v.toLowerCase()));
    const nuevos: string[] = [];
    for (const c of candidatos) {
      if (!existentes.has(c.toLowerCase())) { existentes.add(c.toLowerCase()); nuevos.push(c); }
    }
    if (nuevos.length === 0) { setTexto(""); setError(null); return; }
    if (valores.length + nuevos.length > maximo) { setError(`Se admiten hasta ${maximo}.`); return; }
    if (await guardar([...valores, ...nuevos])) setTexto("");
  }

  function alPulsar(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === "," || e.key === ";") {
      e.preventDefault();
      void agregar(texto);
    } else if (e.key === "Backspace" && texto === "" && valores.length > 0) {
      void guardar(valores.slice(0, -1));
    } else if (e.key === "Escape") {
      setTexto("");
      setError(null);
    }
  }

  function alPegar(e: ClipboardEvent<HTMLInputElement>) {
    const pegado = e.clipboardData.getData("text");
    if (SEPARADORES.test(pegado.trim())) {
      e.preventDefault();
      void agregar(`${texto} ${pegado}`);
    }
  }

  const restantes = (opciones ?? []).filter((o) => !valores.includes(o));

  const lista = valores.length > 0 ? (
    <ul className="flex flex-wrap gap-2">
      {valores.map((valor) => (
        <li
          key={valor}
          className={cn(
            "inline-flex min-h-11 max-w-full items-center gap-1 rounded-rel-control border border-rel-border bg-rel-neutral-subtle",
            soloLectura ? "px-3" : "pl-3",
          )}
        >
          <span className="min-w-0 break-all text-sm text-rel-dark">{valor}</span>
          {soloLectura ? null : (
            <button
              type="button"
              aria-label={`Quitar ${valor}`}
              disabled={guardando}
              onClick={() => { void guardar(valores.filter((v) => v !== valor)); }}
              className="grid min-h-11 min-w-11 place-items-center rounded-rel-control text-rel-muted transition-colors duration-exit hover:text-rel-danger focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rel-primary disabled:opacity-50 motion-reduce:transition-none"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </li>
      ))}
    </ul>
  ) : soloLectura ? <p className="py-2 text-sm text-rel-muted">{vacio}</p> : null;

  return (
    <div role="group" aria-label={etiqueta} aria-busy={guardando || undefined} className={cn("space-y-2", className)}>
      {lista}
      {soloLectura ? null : opciones ? (
        restantes.length > 0 ? (
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 shrink-0 text-rel-muted" aria-hidden="true" />
            <Desplegable
              aria-label={`Agregar ${etiqueta}`}
              value=""
              disabled={guardando}
              onChange={(e) => { if (e.target.value) void guardar([...valores, e.target.value]); }}
            >
              <option value="">Agregar…</option>
              {restantes.map((o) => <option key={o} value={o}>{o}</option>)}
            </Desplegable>
          </div>
        ) : valores.length === 0 ? <p className="py-2 text-sm text-rel-muted">{vacio}</p> : null
      ) : (
        <Input
          aria-label={`Agregar ${etiqueta}`}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? idError : undefined}
          value={texto}
          disabled={guardando || valores.length >= maximo}
          placeholder={valores.length >= maximo ? `Máximo ${maximo}` : placeholder}
          inputMode="email"
          autoComplete="off"
          onChange={(e) => { setTexto(e.target.value); if (error) setError(null); }}
          onKeyDown={alPulsar}
          onPaste={alPegar}
          onBlur={() => { if (texto.trim()) void agregar(texto); }}
        />
      )}
      {error ? <p id={idError} role="alert" className="text-sm text-rel-danger">{error}</p> : null}
    </div>
  );
}
