import { useState } from "react";
import { ClipboardCheck, FileQuestion, GraduationCap, Target, TrendingDown, UserRoundX, Users } from "lucide-react";

import { useMenorQue } from "@/hooks/use-mobile";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { Panel } from "@/shared/ui/Panel";
import { Pestanas, type Pestana } from "@/shared/ui/Pestanas";
import { TablaDatos } from "@/shared/ui/TablaDatos";
import { ComposicionBarra, DatosDeGrafica, formatearCifra, HallazgoClave, LineaTemporal } from "@/shared/ui/reporte";
import type { ReporteCapacitacion } from "@/types/capacitacionesReportes";

import { calcularHallazgos } from "./hallazgos";
import { escribirCuenta, escribirMes, escribirPorcentaje, PILDORAS, SITUACIONES } from "./presentacion";

type Detalle = "atencion" | "mes" | "situacion";

const ICONO = { curso: TrendingDown, reprobadas: UserRoundX, pregunta: FileQuestion };

export function ResumenReportes({ datos, alIr }: { datos: ReporteCapacitacion; alIr: (destino: Record<string, string>) => void }) {
  const { cumplimiento, evaluaciones } = datos;
  const hallazgos = calcularHallazgos(datos);
  const apilado = useMenorQue(1280);
  const [elegido, setElegido] = useState<Detalle | null>(null);
  // Donde no caben dos columnas, la gráfica entra en el mismo grupo en vez de apilarse.
  const detalles: Pestana<Detalle>[] = [
    ...(hallazgos.length ? [{ id: "atencion" as const, nombre: "Qué mirar primero" }] : []),
    ...(apilado ? [{ id: "mes" as const, nombre: "Por mes" }] : []),
    { id: "situacion", nombre: "Situación" },
  ];
  // Otro filtro u otro ancho pueden dejar sin sitio la vista elegida.
  const detalle = detalles.some((d) => d.id === elegido) ? elegido! : detalles[0].id;
  const mensual = (
    <>
      <LineaTemporal
        compacta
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
          tamanoPaginaInicial={6}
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
    </>
  );
  const sinEvaluaciones = "Nadie ha respondido una evaluación en este corte";
  return (
    <div className="grid min-w-0 gap-4">
      <div className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4">
        <IndicadorKpi compacto etiqueta="Cumplimiento" valor={escribirPorcentaje(cumplimiento.cumplimiento)} contexto={escribirCuenta(cumplimiento)} icono={Target} />
        <IndicadorKpi compacto etiqueta="Personas" valor={datos.personas} contexto={`En ${cumplimiento.total} participaciones en cursos`} icono={Users} tono="info" />
        <IndicadorKpi
          compacto
          etiqueta="Aprobación de evaluaciones"
          valor={escribirPorcentaje(evaluaciones.aprobacion)}
          contexto={evaluaciones.respondidas ? `${evaluaciones.estados.APROBADA} de ${evaluaciones.respondidas} respondidas` : sinEvaluaciones}
          icono={ClipboardCheck}
          tono="exito"
        />
        <IndicadorKpi
          compacto
          etiqueta="Nota promedio"
          valor={formatearCifra(evaluaciones.nota_promedio, { decimales: 1 })}
          contexto={evaluaciones.respondidas ? `Sobre 100, mejor intento · n=${evaluaciones.respondidas}` : sinEvaluaciones}
          icono={GraduationCap}
        />
      </div>

      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-12">
        {apilado ? null : (
          <Panel
            className="min-w-0 xl:col-span-7"
            titulo="Cumplimiento por mes de convocatoria"
            descripcion="Los meses recientes pueden subir: han tenido menos tiempo para terminar."
          >
            {mensual}
          </Panel>
        )}
        <Panel className="min-w-0 xl:col-span-5">
          <Pestanas<Detalle> etiqueta="Detalle del resumen" aspecto="pildora" desplazable claseLista={PILDORAS} pestanas={detalles} valor={detalle} alCambiar={setElegido}>
            {detalle === "mes" ? (
              mensual
            ) : detalle === "atencion" ? (
              <ul className="-my-2 divide-y divide-rel-border">
                {hallazgos.map((h) => (
                  <li key={h.clave} className="py-1">
                    <HallazgoClave compacto icono={ICONO[h.clave]} tono="atencion" titulo={h.titulo} accion={{ etiqueta: h.accion, alActivar: () => alIr(h.destino) }}>
                      {h.evidencia}
                    </HallazgoClave>
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <ComposicionBarra
                  etiqueta="Participaciones por situación"
                  segmentos={SITUACIONES.map((s) => ({ ...s, valor: cumplimiento.situaciones[s.clave] }))}
                />
                <p className="mt-3 text-xs text-rel-muted">Todas las participaciones, también las que entraron por enlace de grupo.</p>
              </>
            )}
          </Pestanas>
        </Panel>
      </div>
    </div>
  );
}
