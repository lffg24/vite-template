import { useConsulta } from "@/features/capacitaciones/useConsulta";
import { CargandoTabla, ErrorConsulta } from "@/features/capacitaciones/components/EstadoPantalla";
import { formatearFecha } from "@/features/capacitaciones/formato";
import { useIsMobile, useMenorQue } from "@/hooks/use-mobile";
import { obtenerResultados } from "@/services/capacitacionesReportesService";
import { EstadoVacio, SinResultados } from "@/shared/ui/EstadoVacio";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { Panel } from "@/shared/ui/Panel";
import { Pill } from "@/shared/ui/Pill";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import { BarrasClasificadas, formatearCifra } from "@/shared/ui/reporte";
import type {
  EstadoResultado, EvaluacionReporte, FiltrosReporte, ReporteCapacitacion, ResultadoEvaluacion,
} from "@/types/capacitacionesReportes";

import { escribirPorcentaje, RESULTADO } from "./presentacion";

/** Filas por página para que el listado quepa casi entero. En móvil cada fila es una tarjeta. */
function useFilasPorPagina() {
  const movil = useIsMobile();
  const estrecha = useMenorQue(1280);
  return movil ? 3 : estrecha ? 4 : 6;
}
const PREGUNTAS_POR_PAGINA = 5;

const ESTADOS = Object.keys(RESULTADO) as EstadoResultado[];

const COLUMNAS_EVALUACION: ColumnaTabla<EvaluacionReporte>[] = [
  {
    clave: "evaluacion", titulo: "Evaluación", valor: (e) => `${e.curso} ${e.evaluacion}`,
    celda: (e) => (
      <div className="min-w-0">
        <p className="wrap-break-word font-semibold text-rel-dark">{e.curso}</p>
        <p className="wrap-break-word text-xs text-rel-muted">{e.evaluacion}</p>
      </div>
    ),
  },
  { clave: "respondidas", titulo: "Respondidas", alineacion: "derecha", celda: (e) => e.respondidas, valor: (e) => e.respondidas },
  { clave: "aprobacion", titulo: "Aprobación", alineacion: "derecha", celda: (e) => escribirPorcentaje(e.aprobacion), valor: (e) => e.aprobacion },
  { clave: "primero", titulo: "Al primer intento", alineacion: "derecha", celda: (e) => escribirPorcentaje(e.aprobacion_primer_intento), valor: (e) => e.aprobacion_primer_intento },
  { clave: "nota", titulo: "Nota promedio", alineacion: "derecha", celda: (e) => formatearCifra(e.nota_promedio, { decimales: 1 }), valor: (e) => e.nota_promedio },
];

const COLUMNAS_PERSONA: ColumnaTabla<ResultadoEvaluacion>[] = [
  {
    clave: "persona", titulo: "Persona",
    celda: (r) => (
      <div className="min-w-0">
        <p className="wrap-break-word font-semibold text-rel-dark">{r.apellidos}, {r.nombres}</p>
        <p className="wrap-break-word text-xs text-rel-muted">{r.tipo_documento} {r.numero_documento}{r.cargo ? ` · ${r.cargo}` : ""}</p>
      </div>
    ),
  },
  {
    clave: "evaluacion", titulo: "Evaluación", movil: "titular",
    celda: (r) => (
      <div className="min-w-0">
        <p className="wrap-break-word text-rel-dark">{r.curso}</p>
        <p className="wrap-break-word text-xs text-rel-muted">
          {r.evaluacion}
          {/* Sin sitio para seis columnas, intentos y fecha van en esta línea. */}
          <span className="xl:hidden"> · {r.intentos} de {r.intentos_max} intentos · {formatearFecha(r.ultimo_intento)}</span>
        </p>
      </div>
    ),
  },
  {
    clave: "resultado", titulo: "Resultado",
    celda: (r) => (
      <>
        <Pill tono={RESULTADO[r.estado].tono}>{RESULTADO[r.estado].etiqueta}</Pill>
        <span className="mt-1 block whitespace-nowrap text-xs tabular-nums text-rel-muted xl:hidden">
          Nota <strong className="text-rel-dark">{r.mejor_puntaje}</strong>{r.nota_minima === null ? "" : ` · mínima ${r.nota_minima}`}
        </span>
      </>
    ),
  },
  {
    clave: "nota", titulo: "Mejor nota", alineacion: "derecha",
    celda: (r) => (
      <span className="tabular-nums">
        <span className="font-semibold text-rel-dark">{r.mejor_puntaje}</span>
        {r.nota_minima === null ? null : <span className="block whitespace-nowrap text-xs text-rel-muted">mínima {r.nota_minima}</span>}
      </span>
    ),
  },
  { clave: "intentos", titulo: "Intentos", alineacion: "derecha", celda: (r) => <span className="whitespace-nowrap tabular-nums">{r.intentos} de {r.intentos_max}</span> },
  { clave: "fecha", titulo: "Último intento", celda: (r) => <span className="whitespace-nowrap text-sm text-rel-muted">{formatearFecha(r.ultimo_intento)}</span> },
];

/** Por debajo de `xl`: lo que se quita ya va escrito dentro de estas tres. */
const COLUMNAS_PERSONA_ESTRECHA = COLUMNAS_PERSONA.filter((c) => ["persona", "evaluacion", "resultado"].includes(c.clave));

function ResultadosPorPersona({
  filtros, estado, pagina, cuentas, alCambiar,
}: {
  filtros: FiltrosReporte;
  estado?: EstadoResultado;
  pagina: number;
  cuentas: Record<EstadoResultado, number>;
  alCambiar: (cambios: Record<string, string | undefined>) => void;
}) {
  const tamano = useFilasPorPagina();
  const estrecha = useMenorQue(1280);
  const consulta = useConsulta(
    () => obtenerResultados(filtros, { estado, pagina, por_pagina: tamano }),
    [JSON.stringify(filtros), estado, pagina, tamano],
  );
  return (
    <div className="min-w-0">
      <FiltroChips
        etiqueta="Filtrar por resultado"
        className="mb-3"
        valor={estado ?? "TODOS"}
        alCambiar={(v) => alCambiar({ estado: v === "TODOS" ? undefined : v, pagina: undefined })}
        opciones={[
          { valor: "TODOS" as const, etiqueta: "Todos", cuenta: ESTADOS.reduce((n, e) => n + cuentas[e], 0) },
          ...ESTADOS.map((e) => ({ valor: e, etiqueta: RESULTADO[e].etiqueta, cuenta: cuentas[e], tono: RESULTADO[e].tono })),
        ]}
      />
      {consulta.fase === "error" && consulta.error ? (
        <ErrorConsulta error={consulta.error} reintentar={consulta.refrescar} />
      ) : consulta.fase === "cargando" || !consulta.datos ? (
        <CargandoTabla />
      ) : consulta.datos.total === 0 ? (
        <SinResultados elemento="resultado" limpiar={() => alCambiar({ estado: undefined, pagina: undefined })} />
      ) : (
        <TablaDatos
          filas={consulta.datos.filas}
          columnas={estrecha ? COLUMNAS_PERSONA_ESTRECHA : COLUMNAS_PERSONA}
          claveFila={(r) => `${r.participante_id}:${r.leccion_id}:${r.ultimo_intento}`}
          etiquetaTabla="Resultados por persona"
          etiquetaElemento="resultados"
          control={{
            pagina: consulta.datos.pagina, tamano: consulta.datos.por_pagina, total: consulta.datos.total,
            onPagina: (p) => alCambiar({ pagina: p > 1 ? String(p) : undefined }),
          }}
        />
      )}
    </div>
  );
}

export function EvaluacionesReportes({
  vista, datos, filtros, estado, pagina, alCambiar,
}: {
  vista: "evaluaciones" | "preguntas" | "personas";
  datos: ReporteCapacitacion;
  filtros: FiltrosReporte;
  estado?: EstadoResultado;
  pagina: number;
  alCambiar: (cambios: Record<string, string | undefined>) => void;
}) {
  const tamano = useFilasPorPagina();
  const e = datos.evaluaciones;
  if (!e.respondidas) {
    return (
      <EstadoVacio
        escena="evaluationProgress"
        titulo="Nadie ha respondido una evaluación"
        descripcion="Cuando alguien responda la evaluación de un curso de este corte, aquí verás su nota y las preguntas que más se fallan."
      />
    );
  }
  if (vista === "personas") {
    return <ResultadosPorPersona filtros={filtros} estado={estado} pagina={pagina} cuentas={e.estados} alCambiar={alCambiar} />;
  }
  if (vista === "evaluaciones") {
    return (
      <Panel className="min-w-0" titulo="Por evaluación" descripcion="Cuenta la mejor nota de cada persona.">
        <TablaDatos filas={e.por_evaluacion} columnas={COLUMNAS_EVALUACION} claveFila={(f) => f.id} etiquetaTabla="Resultados por evaluación" etiquetaElemento="evaluaciones" tamanoPaginaInicial={tamano} pieSoloSiExcede />
      </Panel>
    );
  }
  const minimo = e.minimo_respuestas_pregunta;
  return (
    <Panel
      className="min-w-0"
      titulo="Preguntas que más se fallan"
      descripcion={`En el primer intento.${e.preguntas_total > e.preguntas.length ? ` Se muestran ${e.preguntas.length} de ${e.preguntas_total}; el Excel las trae todas.` : ""}`}
    >
      <BarrasClasificadas
        etiqueta="Porcentaje de fallo por pregunta"
        dominio={[0, 100]}
        formatear={(v) => escribirPorcentaje(v)}
        compacta
        porPagina={PREGUNTAS_POR_PAGINA}
        etiquetaElemento="preguntas"
        filas={e.preguntas.map((p) => ({
          clave: p.id,
          nombre: p.enunciado,
          valor: p.porcentaje_fallo,
          detalle: `${p.curso} · ${p.fallos} de ${p.respuestas} la fallaron${p.porcentaje_fallo === null ? ` · hacen falta ${minimo} respuestas para el porcentaje` : ""}`,
          tono: "atencion",
        }))}
      />
    </Panel>
  );
}
