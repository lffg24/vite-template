// Escala controlada y neutral. El dominio entrega valores y etiquetas;
// este renderer no clasifica respuestas ni decide cuándo avanzar.
import type { KeyboardEventHandler, PointerEventHandler } from "react";
import "./focus.css";

export interface ScoreRailProps {
  nombre: string;
  valores: readonly number[];
  valor: number | null;
  alCambiar: (valor: number) => void;
  minimo: string;
  maximo: string;
  labelledBy: string;
  describedBy?: string;
  obligatorio?: boolean;
  deshabilitado?: boolean;
  invalido?: boolean;
  presentacion?: "auto" | "tarjetas";
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
  onKeyUp?: KeyboardEventHandler<HTMLInputElement>;
  onBlur?: () => void;
  onPointerDown?: PointerEventHandler<HTMLInputElement>;
}

export function ScoreRail({ nombre, valores, valor, alCambiar, minimo, maximo, labelledBy,
  describedBy, obligatorio, deshabilitado, invalido, presentacion = "auto", ...teclado }: ScoreRailProps) {
  const ultimo = valores[valores.length - 1];
  return (
    <div className="focus-scale" data-presentacion={presentacion} data-cantidad={valores.length}>
      <div role="radiogroup" aria-labelledby={labelledBy} aria-describedby={`${nombre}-extremos${describedBy ? ` ${describedBy}` : ""}`}
        aria-required={obligatorio} aria-invalid={invalido || undefined} className="focus-scale-options">
        {valores.map((numero) => (
          <label key={numero} className="focus-scale-option relative min-w-0 cursor-pointer">
            <input {...teclado} type="radio" className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0" name={nombre} value={numero}
              checked={valor === numero} disabled={deshabilitado} onChange={() => alCambiar(numero)}
              aria-label={`${numero} de ${ultimo}`} />
            <span className="flex min-h-12 items-center justify-center rounded-rel-control px-2 font-rel-heading text-base font-semibold tabular-nums text-rel-dark transition-colors duration-rel-micro hover:bg-rel-accent-subtle peer-checked:bg-rel-dark peer-checked:text-rel-surface peer-focus-visible:outline-solid peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-rel-primary peer-disabled:cursor-not-allowed peer-disabled:opacity-60 motion-reduce:transition-none">
              {numero}
              <span className="focus-scale-endpoint ml-2 text-sm font-normal">{numero === valores[0] ? minimo : numero === ultimo ? maximo : ""}</span>
            </span>
          </label>
        ))}
      </div>
      <p id={`${nombre}-extremos`} className="sr-only">{valores[0]}: {minimo}. {ultimo}: {maximo}.</p>
      <div className="mt-3 flex justify-between gap-4 text-xs leading-relaxed text-rel-muted" aria-hidden="true">
        <span>{valores[0]} · {minimo}</span><span className="text-right">{ultimo} · {maximo}</span>
      </div>
      <p className="mt-3 min-h-10 text-sm text-rel-muted" aria-live="polite" aria-atomic="true">
        {valor === null ? "Selecciona una respuesta." : `Tu puntuación: ${valor} de ${ultimo}. Puedes cambiarla antes de continuar.`}
      </p>
    </div>
  );
}
