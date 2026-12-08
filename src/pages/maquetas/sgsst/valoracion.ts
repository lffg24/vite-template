// Valoración del riesgo como datos más un cálculo puro.
//
// El Decreto 1072 de 2015 (art. 2.2.4.6.15) no impone un método: pide uno
// sistemático. Este es el de la GTC 45 (2012), que es el de uso común. Los
// valores se tomaron de procedimientos públicos que la aplican (SIC y Copnia) y
// falta confrontarlos con la guía original de ICONTEC y sus condiciones de uso.
// Otro método es otro objeto `Metodo`; el cálculo no cambia.

export type NivelRiesgo = "I" | "II" | "III" | "IV";

export type Opcion = { valor: number; nombre: string; ayuda: string };

export type Metodo = {
  nombre: string;
  /** El valor 0 significa «no puntúa»: el riesgo queda en el nivel más bajo. */
  deficiencia: Opcion[];
  exposicion: Opcion[];
  consecuencia: Opcion[];
  /** De mayor a menor. */
  probabilidad: { desde: number; nombre: string }[];
  /** De mayor a menor. */
  niveles: { nivel: NivelRiesgo; desde: number; aceptabilidad: string; exige: string }[];
  /** Desde este valor se suspenden actividades, aunque el nivel no sea el peor. */
  suspenderDesde: number;
};

export const GTC45: Metodo = {
  nombre: "GTC 45 (2012)",
  deficiencia: [
    { valor: 10, nombre: "Muy alto", ayuda: "El daño es muy probable y las medidas no sirven o no existen." },
    { valor: 6, nombre: "Alto", ayuda: "El daño es posible y las medidas sirven poco." },
    { valor: 2, nombre: "Medio", ayuda: "El daño sería poco importante y las medidas sirven en parte." },
    { valor: 0, nombre: "Bajo", ayuda: "Sin anomalías destacables. No puntúa: queda en nivel IV." },
  ],
  exposicion: [
    { valor: 4, nombre: "Continua", ayuda: "Sin interrupción o por tiempo prolongado en la jornada." },
    { valor: 3, nombre: "Frecuente", ayuda: "Varias veces en la jornada, por tiempos cortos." },
    { valor: 2, nombre: "Ocasional", ayuda: "Alguna vez en la jornada, por poco tiempo." },
    { valor: 1, nombre: "Esporádica", ayuda: "De manera eventual." },
  ],
  consecuencia: [
    { valor: 10, nombre: "Leve", ayuda: "Lesión o enfermedad sin incapacidad." },
    { valor: 25, nombre: "Grave", ayuda: "Incapacidad laboral temporal." },
    { valor: 60, nombre: "Muy grave", ayuda: "Daño irreparable: incapacidad permanente o invalidez." },
    { valor: 100, nombre: "Mortal", ayuda: "Muerte." },
  ],
  probabilidad: [
    { desde: 24, nombre: "Muy alta" },
    { desde: 10, nombre: "Alta" },
    { desde: 6, nombre: "Media" },
    { desde: 2, nombre: "Baja" },
  ],
  niveles: [
    { nivel: "I", desde: 600, aceptabilidad: "No aceptable", exige: "Suspender actividades hasta controlar el riesgo. Intervención urgente." },
    { nivel: "II", desde: 150, aceptabilidad: "No aceptable o aceptable con control específico", exige: "Corregir y adoptar controles de inmediato." },
    { nivel: "III", desde: 40, aceptabilidad: "Mejorable", exige: "Mejorar si es posible, justificando la intervención." },
    { nivel: "IV", desde: 0, aceptabilidad: "Aceptable", exige: "Mantener los controles y comprobarlos periódicamente." },
  ],
  suspenderDesde: 360,
};

export type Valoracion = {
  /** `null` cuando la deficiencia no puntúa. */
  probabilidad: number | null;
  nombreProbabilidad: string | null;
  riesgo: number | null;
  nivel: NivelRiesgo;
  aceptabilidad: string;
  exige: string;
  suspender: boolean;
};

const nivelDe = (metodo: Metodo, riesgo: number) => metodo.niveles.find((n) => riesgo >= n.desde)!;
const bandaDe = (metodo: Metodo, probabilidad: number) => metodo.probabilidad.find((b) => probabilidad >= b.desde)!;

export function valorar(metodo: Metodo, deficiencia: number, exposicion: number, consecuencia: number): Valoracion {
  if (!deficiencia) {
    const { nivel, aceptabilidad, exige } = metodo.niveles[metodo.niveles.length - 1];
    return { probabilidad: null, nombreProbabilidad: null, riesgo: null, nivel, aceptabilidad, exige, suspender: false };
  }
  const probabilidad = deficiencia * exposicion;
  const riesgo = probabilidad * consecuencia;
  const { nivel, aceptabilidad, exige } = nivelDe(metodo, riesgo);
  return {
    probabilidad,
    nombreProbabilidad: bandaDe(metodo, probabilidad).nombre,
    riesgo,
    nivel,
    aceptabilidad,
    exige,
    suspender: riesgo >= metodo.suspenderDesde,
  };
}

/**
 * Niveles que puede dar un cruce del mapa, del peor al mejor. Una banda de
 * probabilidad agrupa varios valores, así que algunos cruces dan dos niveles.
 */
export function nivelesDelCruce(metodo: Metodo, banda: string, consecuencia: number): NivelRiesgo[] {
  const posibles = new Set<NivelRiesgo>();
  for (const d of metodo.deficiencia) {
    for (const e of metodo.exposicion) {
      if (d.valor && bandaDe(metodo, d.valor * e.valor).nombre === banda) {
        posibles.add(nivelDe(metodo, d.valor * e.valor * consecuencia).nivel);
      }
    }
  }
  return metodo.niveles.map((n) => n.nivel).filter((n) => posibles.has(n));
}
