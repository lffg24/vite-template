import { ClipboardCheck, FileQuestion, GraduationCap, Target, TrendingDown, UserRoundX, Users } from "lucide-react";

import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { Panel } from "@/shared/ui/Panel";
import { TablaDatos } from "@/shared/ui/TablaDatos";
import { ComposicionBarra, DatosDeGrafica, formatearCifra, HallazgoClave, LineaTemporal } from "@/shared/ui/reporte";
import type { ReporteCapacitacion } from "@/types/capacitacionesReportes";

import { calcularHallazgos } from "./hallazgos";
import { escribirCuenta, escribirMes, escribirPorcentaje, SITUACIONES } from "./presentacion";

const ICONO = { curso: TrendingDown, reprobadas: UserRoundX, pregunta: FileQuestion };

export function ResumenReportes({ datos, alIr }: { datos: ReporteCapacitacion; alIr: (destino: Record<string, string>) => void }) {
  const { cumplimiento, evaluaciones } = datos;
  const hallazgos = calcularHallazgos(datos);
  const sinEvaluaciones = "Nadie ha respondido una evaluación en este corte";
  return (
    <div className="grid min-w-0 gap-5">
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <IndicadorKpi etiqueta="Cumplimiento" valor={escribirPorcentaje(cumplimiento.cumplimiento)} contexto={escribirCuenta(cumplimiento)} icono={Target} />
        <IndicadorKpi etiqueta="Personas" valor={datos.personas} contexto={`En ${cumplimiento.total} participaciones en cursos`} icono={Users} tono="info" />
        <IndicadorKpi
          etiqueta="Aprobación de evaluaciones"
          valor={escribirPorcentaje(evaluaciones.aprobacion)}
          contexto={evaluaciones.respondidas ? `${evaluaciones.estados.APROBADA} de ${evaluaciones.respondidas} respondidas` : sinEvaluaciones}
          icono={ClipboardCheck}
          tono="exito"
        />
        <IndicadorKpi
          etiqueta="Nota promedio"
          valor={formatearCifra(evaluaciones.nota_promedio, { decimales: 1 })}
          contexto={evaluaciones.respondidas ? `Sobre 100, mejor intento · n=${evaluaciones.respondidas}` : sinEvaluaciones}
          icono={GraduationCap}
        />
      </div>

      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-12">
        <Panel
          className="min-w-0 xl:col-span-7"
          titulo="Cumplimiento por mes de convocatoria"
          descripcion="Los meses recientes pueden subir: han tenido menos tiempo para terminar."
        >
          <LineaTemporal
            etiqueta="Cumplimiento por mes de convocatoria"
            dominio={[0, 100]}
            formatear={(v) => escribirPorcentaje(v)}
            puntos={cumplimiento.mensual.map((m) => ({ clave: m.mes, etiqueta: escribirMes(m.mes), valor: m.cumplimiento, n: m.convocatorias }))}
          />
          <DatosDeGrafica>
            <TablaDatos
              filas={cumplimiento.mensual}
              claveFila={(m) => m.mes}
              etiquetaTabla="Cumplimiento por mes"
              etiquetaElemento="meses"
              pieSoloSiExcede
              columnas={[
                { clave: "mes", titulo: "Mes", celda: (m) => escribirMes(m.mes), valor: (m) => m.mes },
                { clave: "cumplimiento", titulo: "Cumplimiento", alineacion: "derecha", celda: (m) => escribirPorcentaje(m.cumplimiento), valor: (m) => m.cumplimiento },
                { clave: "completadas", titulo: "Completadas", alineacion: "derecha", celda: (m) => m.completadas, valor: (m) => m.completadas },
                { clave: "convocatorias", titulo: "Convocatorias", alineacion: "derecha", celda: (m) => m.convocatorias, valor: (m) => m.convocatorias },
                { clave: "enlace", titulo: "Por enlace", alineacion: "derecha", celda: (m) => m.por_enlace, valor: (m) => m.por_enlace },
              ]}
            />
          </DatosDeGrafica>
        </Panel>
        <Panel className="min-w-0 xl:col-span-5" titulo="En qué punto está la gente" descripcion="Todas las participaciones, también las que entraron por enlace de grupo.">
          <ComposicionBarra
            etiqueta="Participaciones por situación"
            segmentos={SITUACIONES.map((s) => ({ ...s, valor: cumplimiento.situaciones[s.clave] }))}
          />
        </Panel>
      </div>

      {hallazgos.length ? (
        <section aria-label="Qué mirar primero" className="grid min-w-0 gap-3 lg:grid-cols-3">
          {hallazgos.map((h) => (
            <HallazgoClave key={h.clave} icono={ICONO[h.clave]} tono="atencion" titulo={h.titulo} accion={{ etiqueta: h.accion, alActivar: () => alIr(h.destino) }}>
              {h.evidencia}
            </HallazgoClave>
          ))}
        </section>
      ) : null}
    </div>
  );
}
