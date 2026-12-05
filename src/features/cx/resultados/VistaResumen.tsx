import { Gauge, ThumbsDown, ThumbsUp, TrendingDown, TrendingUp, Users, UsersRound } from "lucide-react";

import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { Panel } from "@/shared/ui/Panel";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import {
  ComposicionBarra, DatosDeGrafica, formatearCifra, HallazgoClave, Histograma, LineaTemporal, porcentaje,
} from "@/shared/ui/reporte";
import type { GrupoNpsCx, IndicadorCx, ResumenResultadosCx } from "@/types/cxResultados";

import { calcularHallazgos, type Hallazgo } from "./hallazgos";
import {
  dominioDe, esNps, escribirFecha, escribirIndicador, escribirMes, GRUPOS_NPS, NOMBRE_INDICADOR, subirEsMejor,
} from "./indicadores";

const ICONO_HALLAZGO = { brecha: UsersRound, segmento: TrendingDown, tendencia: TrendingUp };

function muestra(indicador: IndicadorCx, minimo: number) {
  return indicador.valor === null
    ? `Muestra insuficiente: n=${indicador.n}, mínimo ${minimo}`
    : `n=${indicador.n} respuestas`;
}

function Tarjetas({ datos, alVerMetodo }: { datos: ResumenResultadosCx; alVerMetodo: () => void }) {
  const principal = datos.indicador_principal;
  const comparacion = datos.comparacion;
  let variacion: React.ComponentProps<typeof IndicadorKpi>["variacion"];
  if (principal && comparacion) {
    const referencia = `${escribirFecha(comparacion.desde)} a ${escribirFecha(comparacion.hasta)}`;
    const v = comparacion.variacion;
    const mejor = subirEsMejor(principal.tipo);
    variacion =
      v === null
        ? { texto: `Sin muestra suficiente para comparar con ${referencia}`, sentido: "igual" }
        : {
            texto: `${formatearCifra(v, { signo: true })} ${principal.tipo === "CSAT" ? "puntos porcentuales" : "puntos"} frente a ${referencia}`,
            sentido: v > 0 ? "sube" : v < 0 ? "baja" : "igual",
            favorable: v === 0 || mejor === undefined ? undefined : (v > 0) === mejor,
          };
  }

  const otros = datos.indicadores.filter((i) => i.tipo !== principal?.tipo);
  const grupos =
    principal && esNps(principal.tipo)
      ? [
          { clave: "promotores", etiqueta: "Promotores", icono: ThumbsUp, tono: "exito" as const, rango: "9 y 10" },
          { clave: "detractores", etiqueta: "Detractores", icono: ThumbsDown, tono: "peligro" as const, rango: "0 a 6" },
        ]
      : [];
  const secundarias = [
    ...otros.map((i) => (
      <IndicadorKpi key={i.tipo} etiqueta={NOMBRE_INDICADOR[i.tipo]} valor={escribirIndicador(i.tipo, i.valor)} contexto={muestra(i, datos.n_minimo)} icono={Gauge} tono="info" />
    )),
    ...grupos.map((g) => (
      <IndicadorKpi
        key={g.clave}
        etiqueta={g.etiqueta}
        valor={porcentaje(principal!.distribucion[g.clave] ?? 0, principal!.n)}
        contexto={`${principal!.distribucion[g.clave] ?? 0} de ${principal!.n} · puntúan ${g.rango}`}
        icono={g.icono}
        tono={g.tono}
      />
    )),
  ].slice(0, 2);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <IndicadorKpi
        etiqueta={principal ? NOMBRE_INDICADOR[principal.tipo] : "Indicador principal"}
        valor={principal ? escribirIndicador(principal.tipo, principal.valor) : formatearCifra(null)}
        contexto={principal ? muestra(principal, datos.n_minimo) : "Las encuestas del corte no miden NPS, CSAT ni CES"}
        variacion={variacion}
        accion={{ etiqueta: "Cómo se calcula", alActivar: alVerMetodo }}
        icono={Gauge}
      />
      <IndicadorKpi
        etiqueta="Respuestas"
        valor={datos.total_envios}
        contexto={`${escribirFecha(datos.periodo.desde)} a ${escribirFecha(datos.periodo.hasta)}`}
        icono={Users}
        tono="info"
      />
      {secundarias}
    </div>
  );
}

export function VistaResumen({
  datos,
  alElegirGrupo,
  alIr,
  alVerMetodo,
}: {
  datos: ResumenResultadosCx;
  alElegirGrupo: (grupo: GrupoNpsCx) => void;
  alIr: (destino: Hallazgo["destino"]) => void;
  alVerMetodo: () => void;
}) {
  const principal = datos.indicador_principal;
  const hallazgos = calcularHallazgos(datos);
  const mensual = datos.mensual.map((m) => ({ mes: m.mes, valor: m.indicador.valor, n: m.indicador.n }));
  const columnasMes: ColumnaTabla<(typeof mensual)[number]>[] = [
    { clave: "mes", titulo: "Mes", celda: (f) => escribirMes(f.mes), valor: (f) => f.mes },
    { clave: "valor", titulo: "Valor", celda: (f) => escribirIndicador(principal!.tipo, f.valor), alineacion: "derecha", valor: (f) => f.valor },
    { clave: "n", titulo: "Muestra", celda: (f) => f.n, alineacion: "derecha", valor: (f) => f.n },
  ];

  return (
    <div className="grid min-w-0 gap-5">
      <Tarjetas datos={datos} alVerMetodo={alVerMetodo} />

      {principal ? (
        <div className="grid min-w-0 items-start gap-5 xl:grid-cols-12">
          <Panel
            className="min-w-0 xl:col-span-7"
            titulo={`Evolución mensual · ${NOMBRE_INDICADOR[principal.tipo]}`}
            descripcion={`Escala fija de ${dominioDe(principal.tipo)[0]} a ${dominioDe(principal.tipo)[1]}. La línea se corta en los meses con menos de ${datos.n_minimo} respuestas.`}
          >
            <LineaTemporal
              etiqueta={`Evolución mensual de ${NOMBRE_INDICADOR[principal.tipo]}`}
              dominio={dominioDe(principal.tipo)}
              formatear={(v) => escribirIndicador(principal.tipo, v)}
              puntos={mensual.map((m) => ({ clave: m.mes, etiqueta: escribirMes(m.mes), valor: m.valor, n: m.n }))}
            />
            <DatosDeGrafica>
              <TablaDatos filas={mensual} columnas={columnasMes} claveFila={(f) => f.mes} etiquetaTabla="Indicador por mes" etiquetaElemento="meses" pieSoloSiExcede />
            </DatosDeGrafica>
          </Panel>

          <Panel
            className="min-w-0 xl:col-span-5"
            titulo={esNps(principal.tipo) ? "Quiénes responden" : "Cómo se reparten las respuestas"}
            descripcion={esNps(principal.tipo) ? "Pulsa un grupo para ver cómo califica cada factor." : undefined}
          >
            {esNps(principal.tipo) ? (
              <div className="grid gap-5">
                <ComposicionBarra
                  etiqueta="Composición de promotores, pasivos y detractores"
                  segmentos={GRUPOS_NPS.map((g) => ({ clave: g.clave, etiqueta: `${g.nombre} (${g.rango})`, valor: principal.distribucion[g.clave] ?? 0, tono: g.tono }))}
                  alElegir={(clave) => alElegirGrupo(clave as GrupoNpsCx)}
                />
                <Histograma
                  etiqueta="Respuestas por puntuación de 0 a 10"
                  barras={Array.from({ length: 11 }, (_, i) => ({
                    clave: String(i), etiqueta: String(i), valor: principal.histograma?.[String(i)] ?? 0,
                    tono: i >= 9 ? "exito" : i >= 7 ? "neutro" : "peligro",
                  }))}
                />
              </div>
            ) : (
              <Histograma
                etiqueta="Respuestas por puntuación"
                barras={Array.from({ length: principal.tipo === "CES" ? 7 : 5 }, (_, i) => String(i + 1)).map((v) => ({
                  clave: v, etiqueta: v, valor: principal.distribucion[v] ?? 0,
                }))}
              />
            )}
          </Panel>
        </div>
      ) : null}

      {hallazgos.length ? (
        <section aria-labelledby="hallazgos-titulo" className="grid min-w-0 gap-3">
          <h2 id="hallazgos-titulo" className="font-heading text-base font-bold text-rel-dark">Qué mirar primero</h2>
          <div className="grid min-w-0 gap-3 lg:grid-cols-3">
            {hallazgos.map((h) => (
              <HallazgoClave
                key={h.clave}
                icono={ICONO_HALLAZGO[h.clave]}
                tono={h.clave === "segmento" ? "atencion" : "info"}
                titulo={h.titulo}
                accion={{ etiqueta: "Ver la evidencia", alActivar: () => alIr(h.destino) }}
              >
                {h.evidencia}
              </HallazgoClave>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
