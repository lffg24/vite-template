// src/shared/ui/reporte/LineaTemporal.tsx
//
// Un indicador a lo largo del tiempo, sobre una escala FIJA.
//
// Existe porque una escala que se ajusta a los datos convierte una variación de
// dos puntos en una montaña. Quien llama declara el dominio (−100 a 100 en
// NPS) y los periodos sin muestra cortan la línea en vez de bajar a cero.
//
// La línea es SVG estirado; puntos, cifras y rótulos son HTML posicionado, para
// que la tipografía no se deforme con el ancho. Con muchos periodos la gráfica
// se desplaza dentro de su caja y la página no se mueve.

import { posicion } from "./formato";

export type PuntoTemporal = { clave: string; etiqueta: string; valor: number | null; n: number };

export function LineaTemporal({
  etiqueta,
  puntos,
  dominio,
  marcas,
  formatear,
  compacta = false,
  sinMuestra = false,
}: {
  etiqueta: string;
  puntos: PuntoTemporal[];
  dominio: readonly [number, number];
  /** Valores del eje. Por omisión, mínimo, centro y máximo. */
  marcas?: number[];
  formatear: (valor: number) => string;
  /** Más baja (8 rem en vez de 12) para tableros donde varias gráficas comparten fila. */
  compacta?: boolean;
  /** Para series que no vienen de una muestra (un indicador calculado): no rotula «n=». */
  sinMuestra?: boolean;
}) {
  const alto = compacta ? "h-32" : "h-48";
  const ejes = marcas ?? [dominio[0], (dominio[0] + dominio[1]) / 2, dominio[1]];
  const x = (i: number) => ((i + 0.5) / puntos.length) * 100;
  const y = (valor: number) => 100 - posicion(valor, dominio);

  const segmentos: string[][] = [[]];
  puntos.forEach((p, i) => {
    if (p.valor === null) segmentos.push([]);
    else segmentos[segmentos.length - 1].push(`${x(i)},${y(p.valor)}`);
  });

  return (
    <figure aria-label={etiqueta} className="min-w-0">
      <div aria-hidden="true" className="flex min-w-0 gap-2">
        <div className={`relative mt-6 ${alto} w-9 shrink-0 text-right text-xs tabular-nums text-rel-muted`}>
          {ejes.map((marca) => (
            <span key={marca} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(marca)}%` }}>
              {marca}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1 overflow-x-auto">
          <div className="pt-6" style={{ minWidth: `${puntos.length * 3.5}rem` }}>
            <div className={`relative ${alto}`}>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
                {ejes.map((marca) => (
                  <line
                    key={marca}
                    x1="0"
                    x2="100"
                    y1={y(marca)}
                    y2={y(marca)}
                    vectorEffect="non-scaling-stroke"
                    className={marca === 0 ? "stroke-rel-border-strong" : "stroke-rel-border"}
                    strokeDasharray={marca === 0 ? undefined : "3 4"}
                  />
                ))}
                {segmentos
                  .filter((s) => s.length > 1)
                  .map((s) => (
                    <polyline key={s[0]} points={s.join(" ")} fill="none" vectorEffect="non-scaling-stroke" strokeWidth="2.5" className="stroke-rel-primary" />
                  ))}
              </svg>
              {puntos.map((p, i) =>
                p.valor === null ? null : (
                  <span key={p.clave} className="absolute" style={{ left: `${x(i)}%`, top: `${y(p.valor)}%` }}>
                    <span className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-rel-primary bg-rel-surface" />
                    <span className="absolute bottom-2 -translate-x-1/2 whitespace-nowrap text-xs font-semibold tabular-nums text-rel-dark">
                      {formatear(p.valor)}
                    </span>
                  </span>
                ),
              )}
            </div>
            <div className="mt-2 flex">
              {puntos.map((p) => (
                <span key={p.clave} className="flex min-w-0 flex-1 flex-col items-center text-xs text-rel-muted">
                  <span className="whitespace-nowrap font-semibold">{p.etiqueta}</span>
                  {sinMuestra ? null : <span className="whitespace-nowrap tabular-nums">n={p.n}</span>}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      <ul className="sr-only">
        {puntos.map((p) => (
          <li key={p.clave}>{`${p.etiqueta}: ${p.valor === null ? (sinMuestra ? "sin dato" : "sin muestra suficiente") : formatear(p.valor)}${sinMuestra ? "" : `, n=${p.n}`}`}</li>
        ))}
      </ul>
    </figure>
  );
}
