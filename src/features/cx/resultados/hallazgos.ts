// Hallazgos deterministas: como mucho tres frases construidas con cifras que ya
// calculó el servidor. No hay modelo de lenguaje, no se afirman causas y no se
// declara significancia estadística.
import { formatearCifra } from "@/shared/ui/reporte";
import type { DimensionCx, ResumenResultadosCx } from "@/types/cxResultados";

import { DIMENSIONES, escribirIndicador, escribirMes, NOMBRE_DIMENSION, NOMBRE_INDICADOR } from "./indicadores";

export type Hallazgo = {
  clave: "brecha" | "segmento" | "tendencia";
  titulo: string;
  evidencia: string;
  destino: { vista: "factores" | "comparativos" | "datos"; dim?: DimensionCx };
};

function brechaMayor(datos: ResumenResultadosCx): Hallazgo | null {
  const [mayor] = datos.palancas
    .filter((p) => p.brecha !== null && p.brecha > 0)
    .sort((a, b) => b.brecha! - a.brecha!);
  if (!mayor) return null;
  return {
    clave: "brecha",
    titulo: `«${mayor.nombre}» es donde más se separan promotores y detractores`,
    evidencia:
      `Promotores ${formatearCifra(mayor.promotores.media)} (n=${mayor.promotores.n}) frente a detractores ` +
      `${formatearCifra(mayor.detractores.media)} (n=${mayor.detractores.n}): ${formatearCifra(mayor.brecha)} puntos ` +
      "en escala 1–5. Es una asociación, no prueba de causa.",
    destino: { vista: "factores" },
  };
}

function segmentoPorDebajo(datos: ResumenResultadosCx): Hallazgo | null {
  const principal = datos.indicador_principal;
  // En CES no se sabe si menos es peor, así que no se señala un «por debajo».
  if (!principal || principal.valor === null || principal.tipo === "CES") return null;
  for (const dim of DIMENSIONES) {
    const conValor = datos.desglose[dim].filter((f) => f.indicador && f.indicador.valor !== null);
    if (conValor.length < 2) continue;
    const peor = conValor.reduce((a, b) => (b.indicador!.valor! < a.indicador!.valor! ? b : a));
    if (peor.indicador!.valor! >= principal.valor) continue;
    return {
      clave: "segmento",
      titulo: `«${peor.nombre}» está por debajo del total`,
      evidencia:
        `${NOMBRE_INDICADOR[principal.tipo]} ${escribirIndicador(principal.tipo, peor.indicador!.valor)} ` +
        `(n=${peor.indicador!.n}) frente a ${escribirIndicador(principal.tipo, principal.valor)} del total ` +
        `(n=${principal.n}). Dimensión: ${NOMBRE_DIMENSION[dim].toLowerCase()}.`,
      destino: { vista: "comparativos", dim },
    };
  }
  return null;
}

function ultimoMes(datos: ResumenResultadosCx): Hallazgo | null {
  const conValor = datos.mensual.filter((m) => m.indicador.valor !== null);
  if (conValor.length < 2) return null;
  const [anterior, ultimo] = conValor.slice(-2);
  const tipo = ultimo.indicador.tipo;
  const antes = anterior.indicador.valor!;
  const ahora = ultimo.indicador.valor!;
  if (antes === ahora) return null;
  return {
    clave: "tendencia",
    titulo: `${NOMBRE_INDICADOR[tipo]} de ${escribirMes(ultimo.mes)} quedó por ${ahora > antes ? "encima" : "debajo"} del de ${escribirMes(anterior.mes)}`,
    evidencia:
      `${NOMBRE_INDICADOR[tipo]} ${escribirIndicador(tipo, ahora)} (n=${ultimo.indicador.n}) frente a ` +
      `${escribirIndicador(tipo, antes)} (n=${anterior.indicador.n}). Sin prueba de significancia.`,
    destino: { vista: "datos" },
  };
}

export function calcularHallazgos(datos: ResumenResultadosCx): Hallazgo[] {
  return [brechaMayor(datos), segmentoPorDebajo(datos), ultimoMes(datos)].filter((h): h is Hallazgo => h !== null);
}
