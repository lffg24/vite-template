// src/shared/ui/reporte/MiniTendencia.tsx
//
// La forma de una serie corta dentro de una tarjeta, con la meta como referencia.
//
// Existe porque una cifra sola no dice si va mejorando, y `LineaTemporal` (con
// ejes y rótulos) no cabe en una tarjeta de una rejilla. No tiene ejes: la
// lectura exacta va en el nombre accesible y, al abrir, en `LineaTemporal`.
//
// Los periodos sin dato cortan la línea en vez de bajar a cero, y la escala
// incluye el cero y la meta para que una variación mínima no parezca enorme.

export function MiniTendencia({
  etiqueta,
  valores,
  meta,
  formatear = String,
}: {
  etiqueta: string;
  /** En orden cronológico; `null` es un periodo sin dato. */
  valores: (number | null)[];
  meta?: number;
  formatear?: (valor: number) => string;
}) {
  const conDato = valores.filter((v): v is number => v !== null);
  const maximo = Math.max(1e-9, ...conDato, meta ?? 0);
  const x = (i: number) => (valores.length === 1 ? 50 : (i / (valores.length - 1)) * 100);
  const y = (v: number) => 30 - (v / maximo) * 28;

  const segmentos: { i: number; v: number }[][] = [[]];
  valores.forEach((v, i) => {
    if (v === null) segmentos.push([]);
    else segmentos[segmentos.length - 1].push({ i, v });
  });

  const lectura = valores.map((v) => (v === null ? "sin dato" : formatear(v))).join(", ");
  const nombre = `${etiqueta}: ${lectura}${meta === undefined ? "" : `. Meta ${formatear(meta)}`}`;

  return (
    <svg role="img" aria-label={nombre} viewBox="0 0 100 32" preserveAspectRatio="none" className="h-10 w-full overflow-visible">
      {meta === undefined ? null : (
        <line x1="0" x2="100" y1={y(meta)} y2={y(meta)} vectorEffect="non-scaling-stroke" strokeDasharray="3 4" className="stroke-rel-border-strong" />
      )}
      {segmentos
        .filter((s) => s.length > 0)
        .map((s) => (
          <polyline
            key={s[0].i}
            // Un punto suelto se dibuja repetido: con extremos redondos se ve como punto.
            points={(s.length === 1 ? [s[0], s[0]] : s).map((p) => `${x(p.i)},${y(p.v)}`).join(" ")}
            fill="none"
            strokeWidth={s.length === 1 ? 5 : 2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            className="stroke-rel-primary"
          />
        ))}
    </svg>
  );
}
