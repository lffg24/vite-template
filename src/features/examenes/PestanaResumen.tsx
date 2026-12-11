// Cobertura de las evaluaciones médicas: cómo está la empresa y qué viene.
import { Button } from "@/components/ui/button";
import { Caja } from "@/shared/ui/Caja";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import type { ResumenExamenes } from "@/services/examenesService";
import { BarrasClasificadas } from "@/shared/ui/reporte/BarrasClasificadas";
import { ComposicionBarra } from "@/shared/ui/reporte/ComposicionBarra";
import { DatosDeGrafica } from "@/shared/ui/reporte/DatosDeGrafica";
import { Histograma } from "@/shared/ui/reporte/Histograma";
import { TablaDatos } from "@/shared/ui/TablaDatos";

import { etiquetaMes, pctExamen } from "./formato";

export function PestanaResumen({ resumen, alVerColaboradores }: { resumen: ResumenExamenes; alVerColaboradores: () => void }) {
  if (resumen.total === 0) {
    return (
      <EstadoVacio
        titulo="Aún no hay colaboradores"
        descripcion="Las evaluaciones médicas se registran sobre los colaboradores de la empresa. Cárgalos en el módulo de Colaboradores y vuelve aquí."
      />
    );
  }
  const e = resumen.estados;
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Caja>
        <h3 className="mb-3 text-base font-semibold text-rel-dark">Estado de los colaboradores</h3>
        <ComposicionBarra
          etiqueta="Estado de la evaluación médica de los colaboradores"
          segmentos={[
            { clave: "vigente", etiqueta: "Vigentes", valor: e.vigente, tono: "exito" },
            { clave: "por_vencer", etiqueta: "Por vencer (30 días)", valor: e.por_vencer, tono: "atencion" },
            { clave: "vencido", etiqueta: "Vencidos", valor: e.vencido, tono: "peligro" },
            { clave: "sin_examen", etiqueta: "Sin examen", valor: e.sin_examen, tono: "neutro" },
          ]}
        />
        {e.vencido + e.sin_examen > 0 ? (
          <p className="mt-3 text-sm text-rel-muted">
            {e.vencido + e.sin_examen} colaboradores necesitan atención.{" "}
            <Button type="button" variant="link" className="h-auto p-0" onClick={alVerColaboradores}>
              Ver la lista
            </Button>
          </p>
        ) : null}
      </Caja>

      <Caja>
        <h3 className="mb-1 text-base font-semibold text-rel-dark">Qué vence en los próximos 12 meses</h3>
        <p className="mb-2 text-xs text-rel-muted">Evaluaciones vigentes según el mes en que vencen, para programar las citas.</p>
        <Histograma
          etiqueta="Evaluaciones que vencen por mes"
          barras={resumen.vencimientos.map((v) => ({ clave: v.mes, etiqueta: etiquetaMes(v.mes).split(" ")[0], valor: v.cantidad, tono: "atencion" }))}
        />
        <DatosDeGrafica>
          <TablaDatos
            etiquetaTabla="Vencimientos por mes"
            etiquetaElemento="meses"
            claveFila={(f) => f.mes}
            filas={resumen.vencimientos}
            pieSoloSiExcede
            columnas={[
              { clave: "mes", titulo: "Mes", celda: (f) => etiquetaMes(f.mes) },
              { clave: "cantidad", titulo: "Vencen", celda: (f) => f.cantidad },
            ]}
          />
        </DatosDeGrafica>
      </Caja>

      <Caja>
        <h3 className="mb-1 text-base font-semibold text-rel-dark">Cobertura por cargo</h3>
        <p className="mb-2 text-xs text-rel-muted">Colaboradores con evaluación vigente o por vencer. Primero los cargos con menos cobertura.</p>
        <BarrasClasificadas
          etiqueta="Cobertura de evaluaciones médicas por cargo"
          dominio={[0, 1]}
          formatear={(v) => `${Math.round(v * 100)} %`}
          filas={resumen.por_cargo.map((c) => ({
            clave: String(c.cargo_id ?? "sin"),
            nombre: c.cargo,
            valor: c.cobertura,
            detalle: `${c.cubiertas} de ${c.total} colaboradores`,
          }))}
        />
      </Caja>

      <Caja>
        <h3 className="mb-3 text-base font-semibold text-rel-dark">Para tener presente</h3>
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-rel-muted">Con restricciones o condiciones</dt>
            <dd className="font-semibold tabular-nums text-rel-dark">{resumen.con_restricciones}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-rel-muted">Recomendaciones sin enviar a la persona</dt>
            <dd className="font-semibold tabular-nums text-rel-dark">{resumen.recomendaciones_pendientes}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-rel-muted">Cobertura de la empresa</dt>
            <dd className="font-semibold tabular-nums text-rel-dark">{pctExamen(resumen.cobertura.valor)}</dd>
          </div>
        </dl>
      </Caja>
    </div>
  );
}
