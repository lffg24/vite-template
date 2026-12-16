// src/shared/ui/CampoEnLinea.tsx
//
// Un dato que se edita DONDE SE LEE: se hace clic en el valor y se vuelve un
// campo; Enter o salir del campo guarda, Escape lo deja como estaba.
//
// ## Por qué existe
//
// Un botón «Editar» que abre un formulario aparte obliga a ir y volver para
// cambiar una fecha. Jira lo resolvió con la edición en línea y la gente ya
// espera ese gesto. Esta pieza es esa edición, una sola vez, para que cada
// pantalla no invente la suya (con sus propias teclas y sus propios errores).
//
// ## Qué decide y qué no
//
// - Decide el gesto: cuándo se abre, qué tecla guarda, qué tecla cancela, qué
//   pasa mientras guarda y cuando falla.
// - NO decide si el valor es válido ni cómo se guarda: eso es de quien la usa
//   (`alGuardar`). Si `alGuardar` lanza, el mensaje se muestra junto al campo y
//   el campo SIGUE abierto con lo que la persona escribió; nunca se pierde.
// - No hay estado optimista: el valor mostrado es `valor`, y solo cambia cuando
//   el padre lo actualiza tras guardar.
//
// ## Teclas
//
// - Una línea y número: Enter guarda. Texto largo: Ctrl/Cmd + Enter guarda.
// - Escape cancela (y no guarda al perder el foco).
// - Fecha: elegir un día guarda; «Borrar» (del selector) vacía el valor.
//
// ## Accesibilidad
//
// El valor es un botón cuyo nombre es el propio valor más «editar <etiqueta>».
// Mientras guarda, el campo declara `aria-busy`. El error es `role="alert"`.
// Con puntero táctil el lápiz está siempre visible: no hay «hover» que lo revele.

import { Pencil } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { DatePicker } from "@/shared/ui/DatePicker";

export type TipoCampoEnLinea = "texto" | "textoLargo" | "numero" | "fecha";

export function CampoEnLinea({
  etiqueta,
  valor,
  alGuardar,
  tipo = "texto",
  mostrar,
  vacio = "Sin valor",
  soloLectura = false,
  obligatorio = false,
  maxCaracteres,
  paso,
  minimo,
  minFecha,
  maxFecha,
  variante = "normal",
  iniciarEditando = false,
  alTerminar,
  className,
}: {
  /** Nombre accesible del dato: «Fecha de vencimiento». La etiqueta visible la pone quien la usa. */
  etiqueta: string;
  /** El valor tal como se guarda, en texto. `""` es «sin valor». Fecha: `AAAA-MM-DD`. */
  valor: string;
  /** Si lanza, el mensaje del error se muestra y el campo sigue abierto. */
  alGuardar: (nuevo: string) => Promise<void> | void;
  tipo?: TipoCampoEnLinea;
  /** Cómo se ve el valor en reposo. Por defecto, el texto tal cual. */
  mostrar?: (valor: string) => ReactNode;
  vacio?: string;
  soloLectura?: boolean;
  /** Si es `true`, no se puede dejar vacío. */
  obligatorio?: boolean;
  maxCaracteres?: number;
  paso?: number;
  minimo?: number;
  minFecha?: string;
  maxFecha?: string;
  variante?: "normal" | "titulo";
  /** Nace ya abierto: para cuando otra acción («Escribir nombre libre…») lo pide. */
  iniciarEditando?: boolean;
  /** Se llama al cerrar el campo, haya guardado o cancelado. */
  alTerminar?: () => void;
  className?: string;
}) {
  const [editando, setEditando] = useState(iniciarEditando);
  const [borrador, setBorrador] = useState(valor);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idError = useId();
  const cancelado = useRef(false);
  const montado = useRef(true);

  useEffect(() => {
    montado.current = true;
    return () => { montado.current = false; };
  }, []);

  const esTitulo = variante === "titulo";
  const claseTexto = esTitulo ? "font-rel-heading text-2xl font-bold leading-tight text-rel-dark" : "text-sm text-rel-dark";

  function abrir() {
    cancelado.current = false;
    setBorrador(valor);
    setError(null);
    setEditando(true);
  }

  function cerrar() {
    setEditando(false);
    alTerminar?.();
  }

  function cancelar() {
    cancelado.current = true;
    setError(null);
    cerrar();
  }

  async function confirmar(candidato: string = borrador) {
    if (guardando || cancelado.current) return;
    const limpio = candidato.trim();
    if (limpio === valor) {
      setError(null);
      cerrar();
      return;
    }
    if (obligatorio && !limpio) {
      setError("Este dato no puede quedar vacío.");
      return;
    }
    setGuardando(true);
    setError(null);
    try {
      await alGuardar(limpio);
      if (montado.current) cerrar();
    } catch (e) {
      if (montado.current) setError(e instanceof Error && e.message ? e.message : "No pudimos guardar el cambio.");
    } finally {
      if (montado.current) setGuardando(false);
    }
  }

  function alPulsar(evento: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (evento.key === "Escape") {
      evento.preventDefault();
      cancelar();
    } else if (evento.key === "Enter") {
      const larga = tipo === "textoLargo";
      if (!larga || evento.ctrlKey || evento.metaKey) {
        evento.preventDefault();
        void confirmar();
      }
    }
  }

  const contenido = valor === "" ? <span className="text-rel-muted">{vacio}</span> : (mostrar ? mostrar(valor) : valor);

  if (tipo === "fecha") {
    return (
      <div className={className}>
        <div role="group" aria-label={etiqueta} aria-busy={guardando || undefined}>
          {soloLectura ? (
            <p className={cn("min-h-11 py-2 text-sm", valor === "" && "text-rel-muted")}>{contenido}</p>
          ) : (
            <DatePicker
              value={valor}
              hideLabel
              label={etiqueta}
              min={minFecha}
              max={maxFecha}
              disabled={guardando}
              describedBy={error ? idError : undefined}
              onChange={(nueva) => { void confirmar(nueva); }}
            />
          )}
        </div>
        {error ? <p id={idError} role="alert" className="mt-1 text-sm text-rel-danger">{error}</p> : null}
      </div>
    );
  }

  if (!editando) {
    if (soloLectura) {
      return <div className={cn("min-h-11 py-2", claseTexto, className)}>{contenido}</div>;
    }
    return (
      <button
        type="button"
        onClick={abrir}
        className={cn(
          "group -mx-2 flex min-h-11 w-[calc(100%+1rem)] items-start justify-between gap-2 rounded-rel-control px-2 py-2 text-left",
          "transition-colors duration-exit motion-reduce:transition-none hover:bg-rel-neutral-subtle",
          "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rel-primary",
          claseTexto,
          className,
        )}
      >
        <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">
          {contenido}
          <span className="sr-only"> — editar {etiqueta}</span>
        </span>
        <Pencil
          aria-hidden="true"
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rel-muted opacity-0 transition-opacity duration-exit motion-reduce:transition-none group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100"
        />
      </button>
    );
  }

  const comunes = {
    "aria-label": etiqueta,
    "aria-busy": guardando || undefined,
    "aria-invalid": Boolean(error) || undefined,
    "aria-describedby": error ? idError : undefined,
    disabled: guardando,
    autoFocus: true,
    onKeyDown: alPulsar,
    onBlur: () => { void confirmar(); },
  };

  return (
    <div className={className}>
      {tipo === "textoLargo" ? (
        <Textarea
          {...comunes}
          value={borrador}
          maxLength={maxCaracteres}
          rows={4}
          onChange={(e) => setBorrador(e.target.value)}
        />
      ) : (
        <Input
          {...comunes}
          type={tipo === "numero" ? "number" : "text"}
          inputMode={tipo === "numero" ? "decimal" : undefined}
          step={tipo === "numero" ? (paso ?? "any") : undefined}
          min={tipo === "numero" ? minimo : undefined}
          maxLength={maxCaracteres}
          value={borrador}
          className={cn(esTitulo && "h-12 text-xl font-bold")}
          onChange={(e) => setBorrador(e.target.value)}
        />
      )}
      {error ? <p id={idError} role="alert" className="mt-1 text-sm text-rel-danger">{error}</p> : null}
    </div>
  );
}
