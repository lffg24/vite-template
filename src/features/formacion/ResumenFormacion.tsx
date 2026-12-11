// Cobertura de la formación exigida por cargo: cómo está la empresa y dónde falta.
import { Button } from "@/components/ui/button";
import type { ResumenFormacion } from "@/services/formacionService";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { BarrasClasificadas } from "@/shared/ui/reporte/BarrasClasificadas";
import { ComposicionBarra } from "@/shared/ui/reporte/ComposicionBarra";

import { pctFormacion } from "./formatoFormacion";

export function ResumenDeFormacion({
  resumen,
  puedeGestionar,
  alDefinir,
  alVerMatriz,
}: {
  resumen: ResumenFormacion;
  puedeGestionar: boolean;
  alDefinir: () => void;
  alVerMatriz: (cargoId: number) => void;
}) {
  if (resumen.por_cargo.length === 0) {
    return (
      <EstadoVacio
        titulo="Todavía ningún cargo tiene formación exigida"
        descripcion="Define qué formación necesita cada cargo y aquí verás quién la tiene vigente, a quién se le vence y a quién le falta."
        accion={
          puedeGestionar ? (
            <Button type="button" variant="rel" onClick={alDefinir}>
              Definir requisitos
            </Button>
          ) : undefined
        }
      />
    );
  }
  const e = resumen.estados;
  return (
    <div className="space-y-4">
      {resumen.estados.sin_fuente > 0 ? (
        <Aviso tono="info" titulo="Una parte no se pudo consultar">
          {resumen.capacitaciones.registrada
            ? "Tu rol no puede ver Capacitaciones, así que esos cursos aparecen como «Sin consultar» y no cuentan como faltantes."
            : "Capacitaciones no está conectado, así que esos cursos aparecen como «Sin consultar»."}
        </Aviso>
      ) : null}
      <div className="grid gap-4 xl:grid-cols-2">
        <Caja>
          <h3 className="mb-3 text-base font-semibold text-rel-dark">Estado de la formación exigida</h3>
          <ComposicionBarra
            etiqueta="Estado de cada formación exigida por colaborador"
            segmentos={[
              { clave: "vigente", etiqueta: "Vigentes", valor: e.vigente, tono: "exito" },
              { clave: "por_vencer", etiqueta: "Por vencer (30 días)", valor: e.por_vencer, tono: "atencion" },
              { clave: "vencido", etiqueta: "Vencidas", valor: e.vencido, tono: "peligro" },
              { clave: "falta", etiqueta: "Faltan", valor: e.falta, tono: "peligro" },
              { clave: "en_curso", etiqueta: "En curso o convocadas", valor: e.en_curso + e.convocado, tono: "info" },
              { clave: "sin_fuente", etiqueta: "Sin consultar", valor: e.sin_fuente, tono: "neutro" },
            ]}
          />
          <p className="mt-3 text-sm text-rel-muted">
            Cobertura de la empresa: <strong className="text-rel-dark">{pctFormacion(resumen.cobertura.valor)}</strong> ({resumen.cobertura.cumplen} de {resumen.cobertura.n}).
          </p>
        </Caja>

        <Caja>
          <h3 className="mb-1 text-base font-semibold text-rel-dark">Cobertura por cargo</h3>
          <p className="mb-2 text-xs text-rel-muted">Primero los cargos con menos cobertura.</p>
          <BarrasClasificadas
            etiqueta="Cobertura de la formación por cargo"
            dominio={[0, 1]}
            formatear={(v) => `${Math.round(v * 100)} %`}
            filas={resumen.por_cargo.map((c) => ({
              clave: String(c.cargo_id),
              nombre: c.cargo,
              valor: c.cobertura.valor,
              detalle: `${c.personas} colaboradores · ${c.requisitos} requisitos`,
            }))}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {resumen.por_cargo.slice(0, 3).map((c) => (
              <Button key={c.cargo_id} type="button" variant="relOutline" size="sm" onClick={() => alVerMatriz(c.cargo_id)}>
                Ver {c.cargo}
              </Button>
            ))}
          </div>
        </Caja>
      </div>

      {resumen.cargos_sin_requisitos.length ? (
        <Caja>
          <h3 className="mb-1 text-base font-semibold text-rel-dark">Cargos sin formación definida</h3>
          <p className="mb-2 text-xs text-rel-muted">Tienen colaboradores y ningún requisito: hoy no se mide nada para ellos.</p>
          <ul className="flex flex-wrap gap-2 text-sm text-rel-dark">
            {resumen.cargos_sin_requisitos.map((c) => (
              <li key={c.cargo_id} className="rounded-rel-control border border-rel-border px-3 py-1.5">
                {c.cargo} · {c.personas}
              </li>
            ))}
          </ul>
          {puedeGestionar ? (
            <Button type="button" variant="link" className="mt-2 h-auto p-0" onClick={alDefinir}>
              Definir requisitos
            </Button>
          ) : null}
        </Caja>
      ) : null}
    </div>
  );
}
