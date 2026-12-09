// src/shared/ui/MapaCalor.tsx
//
// Dos escalas cruzadas con cuántos registros caen en cada cruce.
//
// ## Por qué existe
//
// Una matriz de riesgo (probabilidad × consecuencia) se lee por posición: qué
// tan arriba y a la derecha está lo que hay. Una tabla no lo muestra de un
// vistazo, y las gráficas de reportes no cruzan dos escalas.
//
// ## Qué no hace
//
// No calcula el nivel de un cruce ni conoce ninguna metodología: quien la usa
// dice qué nivel y qué cantidad tiene cada celda.
//
// ## Accesibilidad
//
// El nivel no depende del color: va escrito en el nombre de cada celda y en la
// leyenda. Las celdas con registros son botones que dicen si están elegidas.
import { cn } from "@/lib/utils";

export type TonoNivel = "bajo" | "medio" | "alto" | "critico";

const TONO: Record<TonoNivel, string> = {
  bajo: "bg-rel-success/20 text-rel-dark",
  medio: "bg-rel-warning/40 text-rel-dark",
  alto: "bg-rel-danger/35 text-rel-dark",
  critico: "bg-rel-danger text-rel-danger-foreground",
};

export type CeldaCalor = { cuenta: number; tono: TonoNivel; nivel: string };

export function MapaCalor({
  ejeFilas,
  ejeColumnas,
  filas,
  columnas,
  celda,
  elegida,
  alElegir,
  leyenda,
}: {
  ejeFilas: string;
  ejeColumnas: string;
  /** De arriba abajo. */
  filas: string[];
  /** De izquierda a derecha. */
  columnas: string[];
  celda: (fila: number, columna: number) => CeldaCalor;
  /** `fila-columna` de la celda elegida. */
  elegida?: string;
  alElegir?: (clave: string) => void;
  leyenda: { tono: TonoNivel; nivel: string }[];
}) {
  return (
    <figure className="space-y-2">
      <figcaption className="text-xs text-rel-muted">
        Filas: {ejeFilas}. Columnas: {ejeColumnas}.
      </figcaption>
      <div className="grid gap-1" style={{ gridTemplateColumns: `minmax(0, 6rem) repeat(${columnas.length}, minmax(0, 1fr))` }}>
        {filas.map((nombreFila, f) => [
          <span key={`f${f}`} className="flex items-center text-xs break-words text-rel-muted">
            {nombreFila}
          </span>,
          ...columnas.map((nombreColumna, c) => {
            const { cuenta, tono, nivel } = celda(f, c);
            const clave = `${f}-${c}`;
            const nombre = `${ejeFilas} ${nombreFila}, ${ejeColumnas} ${nombreColumna}: ${cuenta}, nivel ${nivel}`;
            const clases = cn("flex min-h-11 items-center justify-center rounded-rel-control text-sm font-bold tabular-nums", TONO[tono]);
            return cuenta && alElegir ? (
              <button
                key={clave}
                type="button"
                aria-label={nombre}
                aria-pressed={elegida === clave}
                onClick={() => alElegir(elegida === clave ? "" : clave)}
                className={cn(clases, "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring", elegida === clave && "ring-2 ring-rel-dark")}
              >
                {cuenta}
              </button>
            ) : (
              <span key={clave} role="img" aria-label={nombre} className={cn(clases, !cuenta && "font-normal opacity-60")}>
                {cuenta || ""}
              </span>
            );
          }),
        ])}
        <span />
        {columnas.map((nombre) => (
          <span key={nombre} className="text-center text-[0.6875rem] break-words text-rel-muted">
            {nombre}
          </span>
        ))}
      </div>
      <ul className="flex flex-wrap gap-3">
        {leyenda.map((l) => (
          <li key={l.nivel} className="flex items-center gap-1.5 text-xs text-rel-dark">
            <span aria-hidden="true" className={cn("size-3 rounded-rel-control", TONO[l.tono])} />
            {l.nivel}
          </li>
        ))}
      </ul>
    </figure>
  );
}
