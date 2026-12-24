// Como mucho tres frases, armadas con cifras que ya calculó el servidor. Sin umbrales
// inventados y sin afirmar causas.
import type { ReporteCapacitacion } from "@/types/capacitacionesReportes";

import { escribirCuenta, escribirPorcentaje } from "./presentacion";

export type Hallazgo = {
  clave: "curso" | "reprobadas" | "pregunta";
  titulo: string;
  evidencia: string;
  accion: string;
  destino: Record<string, string>;
};

export function calcularHallazgos({ cumplimiento, evaluaciones }: ReporteCapacitacion): Hallazgo[] {
  const salida: Hallazgo[] = [];

  // El servidor ordena de menor a mayor cumplimiento.
  const conValor = cumplimiento.por_curso.filter((c) => c.cumplimiento !== null);
  const peor = conValor[0];
  if (conValor.length > 1 && peor.cumplimiento! < cumplimiento.cumplimiento!) {
    salida.push({
      clave: "curso",
      titulo: `«${peor.nombre}» es el curso con menor cumplimiento`,
      evidencia: `${escribirPorcentaje(peor.cumplimiento)} (${escribirCuenta(peor)}) frente a ${escribirPorcentaje(cumplimiento.cumplimiento)} del total.`,
      accion: "Comparar cursos",
      destino: { vista: "cumplimiento" },
    });
  }

  const reprobadas = evaluaciones.estados.REPROBADA;
  if (reprobadas) {
    salida.push({
      clave: "reprobadas",
      titulo: reprobadas === 1 ? "1 evaluación quedó reprobada" : `${reprobadas} evaluaciones quedaron reprobadas`,
      evidencia: `De ${evaluaciones.respondidas} respondidas. No aprobaron y ya no les quedan intentos.`,
      accion: "Ver quiénes",
      destino: { vista: "evaluaciones", estado: "REPROBADA" },
    });
  }

  const pregunta = evaluaciones.preguntas[0];
  if (pregunta?.porcentaje_fallo) {
    salida.push({
      clave: "pregunta",
      titulo: `La pregunta más fallada: «${pregunta.enunciado}»`,
      evidencia: `La fallaron ${pregunta.fallos} de ${pregunta.respuestas} en el primer intento (${escribirPorcentaje(pregunta.porcentaje_fallo)}). Curso: ${pregunta.curso}.`,
      accion: "Ver preguntas",
      destino: { vista: "evaluaciones" },
    });
  }
  return salida;
}
