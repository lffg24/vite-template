import { useEffect, useState } from "react";
import { Gauge } from "lucide-react";

import { obtenerResultadosCx } from "@/services/cxResultadosService";
import { Aviso } from "@/shared/ui/Aviso";
import { Desplegable } from "@/shared/ui/Desplegable";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { EsqueletoTarjetas } from "@/shared/ui/Esqueleto";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { Panel } from "@/shared/ui/Panel";
import { BarrasClasificadas, formatearCifra, Mancuerna } from "@/shared/ui/reporte";
import type { DimensionCx, FiltrosResultadoCx, ResumenResultadosCx } from "@/types/cxResultados";

import { DIMENSIONES, dominioDe, escribirIndicador, NOMBRE_DIMENSION, NOMBRE_INDICADOR, tonoDe } from "./indicadores";

type Par = { clave: string; datos?: [ResumenResultadosCx, ResumenResultadosCx]; error?: string };

/** Dos cortes con los mismos filtros, cambiando solo el segmento. */
function useDosSegmentos(filtros: FiltrosResultadoCx, dim: DimensionCx, a?: string, b?: string) {
  const [par, setPar] = useState<Par>({ clave: "" });
  const clave = a && b && a !== b ? JSON.stringify([filtros, dim, a, b]) : "";
  useEffect(() => {
    if (!clave) return;
    const [base, dimension, uno, dos] = JSON.parse(clave) as [FiltrosResultadoCx, DimensionCx, string, string];
    const control = new AbortController();
    Promise.all(
      [uno, dos].map((id) => obtenerResultadosCx({ ...base, [`${dimension}_id`]: id }, control.signal)),
    ).then(
      ([x, y]) => !control.signal.aborted && setPar({ clave, datos: [x, y] }),
      (fallo: Error) => !control.signal.aborted && setPar({ clave, error: fallo.message }),
    );
    return () => control.abort();
  }, [clave]);
  return { pedido: Boolean(clave), vigente: par.clave === clave ? par : undefined };
}

export function VistaComparativos({
  datos,
  filtros,
  dim,
  a,
  b,
  alCambiar,
  alFiltrar,
}: {
  datos: ResumenResultadosCx;
  filtros: FiltrosResultadoCx;
  dim: DimensionCx;
  a?: string;
  b?: string;
  alCambiar: (cambios: Record<string, string | undefined>) => void;
  alFiltrar: (dimension: DimensionCx, id: string) => void;
}) {
  const tipo = datos.indicador_principal?.tipo;
  const opciones = datos.opciones[dim];
  const { pedido, vigente } = useDosSegmentos(filtros, dim, a, b);
  const nombre = (id?: string) => opciones.find(([valor]) => valor === id)?.[1] ?? "Segmento";

  const filas = [...datos.desglose[dim]].sort((x, y) => {
    const vx = x.indicador?.valor ?? null;
    const vy = y.indicador?.valor ?? null;
    return vx === null ? 1 : vy === null ? -1 : vx - vy;
  });

  const selector = (clave: "a" | "b", etiqueta: string, valor?: string) => (
    <label className="grid min-w-0 gap-1 text-xs font-semibold text-rel-muted" htmlFor={`segmento-${clave}`}>
      {etiqueta}
      <Desplegable id={`segmento-${clave}`} value={valor ?? ""} onChange={(e) => alCambiar({ [clave]: e.target.value || undefined })}>
        <option value="">Elige uno</option>
        {opciones.map(([id, texto]) => (
          <option key={id} value={id}>{texto}</option>
        ))}
      </Desplegable>
    </label>
  );

  return (
    <div className="grid min-w-0 gap-5">
      <FiltroChips
        etiqueta="Comparar por"
        valor={dim}
        alCambiar={(valor) => alCambiar({ dim: valor, a: undefined, b: undefined })}
        opciones={DIMENSIONES.map((d) => ({ valor: d, etiqueta: NOMBRE_DIMENSION[d] }))}
      />

      <Panel
        titulo={`${tipo ? NOMBRE_INDICADOR[tipo] : "Indicador"} por ${NOMBRE_DIMENSION[dim].toLowerCase()}`}
        descripcion="De menor a mayor. Pulsa una fila para filtrar todo el reporte por ella."
      >
        {tipo && filas.length ? (
          <BarrasClasificadas
            etiqueta={`Resultados por ${NOMBRE_DIMENSION[dim].toLowerCase()}`}
            dominio={dominioDe(tipo)}
            formatear={(v) => escribirIndicador(tipo, v)}
            alElegir={(id) => alFiltrar(dim, id)}
            filas={filas.map((f) => ({
              clave: f.id,
              nombre: f.nombre,
              valor: f.indicador?.valor ?? null,
              tono: tonoDe(tipo, f.indicador?.valor ?? null),
              detalle: !f.indicador
                ? `${f.n_envios} respuestas, ninguna con este indicador`
                : f.indicador.valor === null
                  ? `Muestra insuficiente: n=${f.indicador.n}, mínimo ${datos.n_minimo}`
                  : `n=${f.indicador.n} respuestas`,
            }))}
          />
        ) : (
          <EstadoVacio escena="ninguna" titulo="Esta dimensión no tiene datos" descripcion="Cambia de dimensión o quita algún filtro." />
        )}
        <p className="mt-4 text-sm text-rel-muted">
          La sede, el servicio y el punto los fija la campaña dueña del enlace o QR, no quien responde. Para comparar dos
          puntos se necesita una campaña por punto; por eso varias dimensiones pueden mostrar las mismas cifras.
        </p>
      </Panel>

      <Panel titulo="Comparar dos segmentos" descripcion="Mismos filtros, un segmento frente a otro.">
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          {selector("a", "Primer segmento", a)}
          {selector("b", "Segundo segmento", b)}
        </div>
        {a && a === b ? <p className="mt-3 text-sm text-rel-muted">Elige dos segmentos distintos.</p> : null}
        {pedido && !vigente ? <EsqueletoTarjetas tarjetas={2} alto="h-24" className="mt-4" /> : null}
        {vigente?.error ? <Aviso className="mt-4" titulo="No pudimos comparar">{vigente.error}</Aviso> : null}
        {vigente?.datos && tipo ? (
          <div className="mt-4 grid min-w-0 gap-4">
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              {vigente.datos.map((corte, i) => {
                const indicador = corte.indicador_principal;
                return (
                  <IndicadorKpi
                    key={i}
                    etiqueta={nombre(i === 0 ? a : b)}
                    valor={escribirIndicador(tipo, indicador?.valor)}
                    contexto={`${NOMBRE_INDICADOR[tipo]} · n=${indicador?.n ?? 0} · ${corte.total_envios} respuestas`}
                    icono={Gauge}
                    tono={i === 0 ? "marca" : "info"}
                  />
                );
              })}
            </div>
            {datos.factores.length ? (
              <Mancuerna
                etiqueta="Medias por factor de los dos segmentos"
                dominio={[1, 5]}
                formatear={(v) => formatearCifra(v)}
                series={[
                  { clave: "a", nombre: nombre(a), tono: "marca" },
                  { clave: "b", nombre: nombre(b), tono: "info" },
                ]}
                filas={datos.factores.map((factor) => ({
                  clave: factor.id,
                  nombre: factor.nombre,
                  puntos: Object.fromEntries(
                    (["a", "b"] as const).map((serie, i) => {
                      const hallado = vigente.datos![i].factores.find((f) => f.id === factor.id);
                      return [serie, { valor: hallado?.media ?? null, n: hallado?.n ?? 0 }];
                    }),
                  ),
                }))}
              />
            ) : null}
          </div>
        ) : null}
      </Panel>
    </div>
  );
}
