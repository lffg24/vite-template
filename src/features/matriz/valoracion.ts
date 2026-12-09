// Vista previa de la valoración mientras se llena una fila. Lo que se guarda lo
// calcula el servidor con el mismo método; el navegador nunca envía resultados.
export type Opcion = { valor: number; nombre: string; ayuda: string; nivel_directo?: string };
export type Escala = { codigo: string; nombre: string; opciones: Opcion[] };
export type Tramo = { desde: number; nombre: string };
export type Nivel = { codigo: string; desde: number; aceptabilidad: string; exige: string; prioritario?: boolean };

export type Metodo = {
  codigo: string;
  nombre: string;
  escalas: Escala[];
  pasos: { codigo: string; nombre: string; factores: string[]; bandas?: Tramo[] }[];
  /** De mayor a menor. */
  niveles: Nivel[];
  suspender_desde?: number;
};

export type Resultado = {
  nivel: string;
  aceptabilidad: string;
  exige: string;
  prioritario: boolean;
  valor: number | null;
  pasos: Record<string, { valor: number; banda: string | null }>;
  suspender: boolean;
};

export type Entradas = Record<string, number | null>;

const porUmbral = <T extends { desde: number }>(tramos: T[], valor: number): T =>
  tramos.find((t) => valor >= t.desde) ?? tramos[tramos.length - 1];

const resultado = (n: Nivel, extra: Partial<Resultado> = {}): Resultado => ({
  nivel: n.codigo,
  aceptabilidad: n.aceptabilidad,
  exige: n.exige,
  prioritario: Boolean(n.prioritario),
  valor: null,
  pasos: {},
  suspender: false,
  ...extra,
});

/** `null` mientras falte alguna escala. */
export function valorar(metodo: Metodo, entradas: Entradas): Resultado | null {
  for (const escala of metodo.escalas) {
    const directo = escala.opciones.find((o) => o.valor === entradas[escala.codigo])?.nivel_directo;
    if (directo) return resultado(metodo.niveles.find((n) => n.codigo === directo)!);
  }
  if (metodo.escalas.some((e) => entradas[e.codigo] === null || entradas[e.codigo] === undefined)) return null;
  const valores: Record<string, number> = { ...(entradas as Record<string, number>) };
  const pasos: Resultado["pasos"] = {};
  let total = 0;
  for (const paso of metodo.pasos) {
    total = paso.factores.reduce((acumulado, f) => acumulado * valores[f], 1);
    valores[paso.codigo] = total;
    pasos[paso.codigo] = { valor: total, banda: paso.bandas ? porUmbral(paso.bandas, total).nombre : null };
  }
  return resultado(porUmbral(metodo.niveles, total), {
    valor: total,
    pasos,
    suspender: metodo.suspender_desde !== undefined && total >= metodo.suspender_desde,
  });
}

/**
 * Ejes del mapa: la banda del primer paso contra la escala que entra después.
 * `null` si el método no tiene esa forma.
 */
export function ejesDelMapa(metodo: Metodo) {
  const [primero, ultimo] = [metodo.pasos[0], metodo.pasos[metodo.pasos.length - 1]];
  if (!primero?.bandas || primero === ultimo) return null;
  const columna = metodo.escalas.find((e) => ultimo.factores.includes(e.codigo));
  if (!columna) return null;
  return { paso: primero, bandas: primero.bandas, escala: columna };
}

/** Niveles que puede dar un cruce: una banda agrupa varios valores. */
export function nivelesDelCruce(metodo: Metodo, banda: string, valorColumna: number): string[] {
  const ejes = ejesDelMapa(metodo);
  if (!ejes) return [];
  const [a, b] = ejes.paso.factores.map((f) => metodo.escalas.find((e) => e.codigo === f)!);
  const posibles = new Set<string>();
  for (const x of a.opciones) {
    for (const y of b.opciones) {
      if (x.nivel_directo || y.nivel_directo) continue;
      const r = valorar(metodo, { [a.codigo]: x.valor, [b.codigo]: y.valor, [ejes.escala.codigo]: valorColumna });
      if (r?.pasos[ejes.paso.codigo]?.banda === banda) posibles.add(r.nivel);
    }
  }
  return metodo.niveles.map((n) => n.codigo).filter((n) => posibles.has(n));
}
