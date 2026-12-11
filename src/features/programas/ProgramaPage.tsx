// Un programa: el cronograma del año y sus métricas.
//
// Las cifras salen del servidor. Aquí solo se leen y se dibujan.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { AlarmClock, CheckCircle2, ListChecks, Plus, Timer } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  obtenerPermisosProgramas, obtenerPrograma, type ActividadPrograma, type ProgramaDetalle, type PermisosProgramas,
} from "@/services/programasService";
import { Aviso } from "@/shared/ui/Aviso";
import { BotonVolver } from "@/shared/ui/BotonVolver";
import { Caja } from "@/shared/ui/Caja";
import { CronogramaAnual, type FilaCronograma } from "@/shared/ui/CronogramaAnual";
import { Desplegable } from "@/shared/ui/Desplegable";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pestanas } from "@/shared/ui/Pestanas";
import { BarrasClasificadas } from "@/shared/ui/reporte/BarrasClasificadas";
import { ComposicionBarra } from "@/shared/ui/reporte/ComposicionBarra";
import { DatosDeGrafica } from "@/shared/ui/reporte/DatosDeGrafica";
import { LineaTemporal } from "@/shared/ui/reporte/LineaTemporal";
import { TablaDatos } from "@/shared/ui/TablaDatos";

import { FormularioActividad } from "./FormularioActividad";
import { MES_CORTO, MESES, pct } from "./formato";
import { PanelActividad } from "./PanelActividad";

type Vista = "cronograma" | "metricas";

export default function ProgramaPage({ base }: { base: string }) {
  const { programaId = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const vista: Vista = params.get("vista") === "metricas" ? "metricas" : "cronograma";
  const [programa, setPrograma] = useState<ProgramaDetalle | null>(null);
  const [permisos, setPermisos] = useState<PermisosProgramas>({ gestionar: true, ejecutar: true });
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const [responsable, setResponsable] = useState("");
  const [ciclo, setCiclo] = useState("");
  const [abierta, setAbierta] = useState<string | null>(null);
  const [formulario, setFormulario] = useState<{ actividad: ActividadPrograma | null } | null>(null);

  useEffect(() => {
    void obtenerPermisosProgramas().then(setPermisos).catch(() => undefined);
  }, []);

  const cargar = useCallback(() => setIntento((n) => n + 1), []);
  useEffect(() => {
    let vigente = true;
    setError("");
    obtenerPrograma(programaId)
      .then((p) => vigente && setPrograma(p))
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [programaId, intento]);

  const ciclos = useMemo(() => [...new Set((programa?.actividades ?? []).map((a) => a.ciclo).filter(Boolean))] as string[], [programa]);
  const porConfirmar = useMemo(
    () => (programa?.actividades ?? []).reduce((n, a) => n + Object.values(a.meses).filter((m) => m.sugerida).length, 0),
    [programa],
  );
  const responsables = useMemo(() => [...new Set((programa?.actividades ?? []).map((a) => a.responsable).filter(Boolean))] as string[], [programa]);

  if (error) return <ErrorDeCarga mensaje={error} reintentar={cargar} />;
  if (!programa) return <p role="status" className="text-sm text-rel-muted">Cargando programa…</p>;

  const m = programa.metricas;
  const hoy = new Date();
  const actividades = programa.actividades.filter(
    (a) => (!responsable || a.responsable === responsable) && (!ciclo || a.ciclo === ciclo),
  );
  const filas: FilaCronograma[] = actividades.map((a) => ({
    id: a.id,
    titulo: a.nombre,
    detalle: [a.ciclo, a.responsable, a.estandar ? `estándar ${a.estandar}` : null].filter(Boolean).join(" · "),
    meses: Object.fromEntries(Object.entries(a.meses).map(([n, x]) => [Number(n) - 1, x.estado])),
  }));
  const actual = programa.actividades.find((a) => a.id === abierta) ?? null;

  return (
    <div className="space-y-5">
      <BotonVolver a={base}>Programas</BotonVolver>
      <PageHeader
        antetitulo={`Programa · ${programa.anio}`}
        titulo={programa.nombre}
        descripcion={programa.objetivo ?? "Cronograma de actividades del año y cómo van."}
        accion={
          permisos.gestionar ? (
            <Button type="button" variant="rel" onClick={() => setFormulario({ actividad: null })}>
              <Plus aria-hidden="true" />
              Nueva actividad
            </Button>
          ) : undefined
        }
      />

      <section aria-label="Resumen" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <IndicadorKpi
          etiqueta="Cumplimiento a la fecha"
          valor={pct(m.cumplimiento_a_la_fecha)}
          contexto={`${m.hechas} de ${m.cumplimiento_a_la_fecha.n} que ya debían estar hechas`}
          icono={CheckCircle2}
          tono="exito"
        />
        <IndicadorKpi
          etiqueta={`Avance de ${m.anio}`}
          valor={pct(m.cumplimiento_del_anio)}
          contexto={`${m.hechas} de ${m.programadas} programadas en el año`}
          icono={ListChecks}
        />
        <IndicadorKpi
          etiqueta="Atrasadas"
          valor={String(m.atrasadas)}
          contexto="Su mes ya pasó y no se registró ejecución"
          icono={AlarmClock}
          tono={m.atrasadas ? "peligro" : "neutro"}
          accion={m.atrasadas ? { etiqueta: "Ver el cronograma", alActivar: () => setParams({}, { replace: true }) } : undefined}
        />
        <IndicadorKpi
          etiqueta="Puntualidad"
          valor={pct(m.puntualidad)}
          contexto={`${m.puntualidad.n} ya ejecutadas · hechas dentro de su mes`}
          icono={Timer}
          tono="info"
        />
      </section>

      <Pestanas
        etiqueta="Vistas del programa"
        valor={vista}
        alCambiar={(v) => setParams(v === "metricas" ? { vista: "metricas" } : {}, { replace: true })}
        pestanas={[
          { id: "cronograma", nombre: "Cronograma", cuenta: programa.actividades.length },
          { id: "metricas", nombre: "Métricas" },
        ]}
      >
        {vista === "cronograma" ? (
          <div className="space-y-4">
            {programa.actividades.length === 0 ? (
              <EstadoVacio
                titulo="Este programa aún no tiene actividades"
                descripcion="Agrega la primera y marca los meses en que se hará."
                accion={permisos.gestionar ? <Button type="button" variant="rel" onClick={() => setFormulario({ actividad: null })}>Nueva actividad</Button> : undefined}
              />
            ) : (
              <>
                {porConfirmar > 0 ? (
                  <Aviso tono="info" titulo="Hay trabajo registrado que aún no marcaste como hecho">
                    {porConfirmar === 1 ? "1 mes tiene" : `${porConfirmar} meses tienen`} hechos en su fuente. Abre la actividad y confirma la fecha si corresponde: nada se marca solo.
                  </Aviso>
                ) : null}
                <div className="flex flex-wrap gap-3">
                  <div className="w-56">
                    <Desplegable aria-label="Responsable" value={responsable} onChange={(e) => setResponsable(e.target.value)}>
                      <option value="">Todos los responsables</option>
                      {responsables.map((r) => <option key={r} value={r}>{r}</option>)}
                    </Desplegable>
                  </div>
                  <div className="w-56">
                    <Desplegable aria-label="Ciclo o grupo" value={ciclo} onChange={(e) => setCiclo(e.target.value)}>
                      <option value="">Todos los ciclos</option>
                      {ciclos.map((c) => <option key={c} value={c}>{c}</option>)}
                    </Desplegable>
                  </div>
                </div>
                <CronogramaAnual
                  etiqueta={`Cronograma de ${programa.nombre}`}
                  filas={filas}
                  mesActual={programa.anio === hoy.getFullYear() ? hoy.getMonth() : undefined}
                  alAbrir={setAbierta}
                />
              </>
            )}
          </div>
        ) : (
          <Metricas programa={programa} />
        )}
      </Pestanas>

      {actual ? (
        <PanelActividad
          programaId={programa.id}
          actividad={actual}
          anio={programa.anio}
          puedeGestionar={permisos.gestionar}
          puedeEjecutar={permisos.ejecutar}
          alCerrar={() => setAbierta(null)}
          alCambiar={cargar}
          alEditar={() => setFormulario({ actividad: actual })}
        />
      ) : null}
      {formulario ? (
        <FormularioActividad
          programaId={programa.id}
          actividad={formulario.actividad}
          ciclos={ciclos}
          alCerrar={() => setFormulario(null)}
          alGuardado={() => {
            setFormulario(null);
            cargar();
          }}
        />
      ) : null}
    </div>
  );
}

function Metricas({ programa }: { programa: ProgramaDetalle }) {
  const m = programa.metricas;
  if (m.programadas === 0) {
    return <EstadoVacio titulo="Todavía no hay cifras" descripcion="Programa actividades por mes y registra su ejecución para ver el avance." />;
  }
  const grupo = (filas: typeof m.por_ciclo) =>
    filas.map((f) => ({
      clave: f.nombre,
      nombre: f.nombre,
      valor: f.cumplimiento_a_la_fecha.valor,
      detalle: `${f.hechas} hechas · ${f.atrasadas} atrasadas · ${f.por_hacer} por hacer`,
    }));
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Caja>
        <h3 className="mb-3 text-base font-semibold text-rel-dark">Estado de lo programado</h3>
        <ComposicionBarra
          etiqueta="Estado de las actividades programadas"
          segmentos={[
            { clave: "hechas", etiqueta: "Hechas", valor: m.hechas, tono: "exito" },
            { clave: "atrasadas", etiqueta: "Atrasadas", valor: m.atrasadas, tono: "peligro" },
            { clave: "por_hacer", etiqueta: "Por hacer (aún a tiempo)", valor: m.por_hacer, tono: "info" },
          ]}
        />
      </Caja>
      <Caja>
        <h3 className="mb-3 text-base font-semibold text-rel-dark">Cumplimiento mes a mes</h3>
        <LineaTemporal
          etiqueta="Cumplimiento por mes"
          puntos={m.por_mes.map((x) => ({
            clave: String(x.mes),
            etiqueta: MES_CORTO[x.mes - 1],
            valor: x.cumplimiento_a_la_fecha.valor,
            n: x.cumplimiento_a_la_fecha.n,
          }))}
          dominio={[0, 1]}
          marcas={[0, 0.5, 1]}
          formatear={(v) => `${Math.round(v * 100)} %`}
        />
        <DatosDeGrafica>
          <TablaDatos
            etiquetaTabla="Cumplimiento por mes"
            etiquetaElemento="meses"
            claveFila={(f) => String(f.mes)}
            filas={m.por_mes}
            pieSoloSiExcede
            columnas={[
              { clave: "mes", titulo: "Mes", celda: (f) => MESES[f.mes - 1] },
              { clave: "programadas", titulo: "Programadas", celda: (f) => f.programadas },
              { clave: "hechas", titulo: "Hechas", celda: (f) => f.hechas },
              { clave: "atrasadas", titulo: "Atrasadas", celda: (f) => f.atrasadas },
              { clave: "cumplimiento", titulo: "Cumplimiento", celda: (f) => pct(f.cumplimiento_a_la_fecha) },
            ]}
          />
        </DatosDeGrafica>
      </Caja>
      <Caja>
        <h3 className="mb-1 text-base font-semibold text-rel-dark">Por ciclo o grupo</h3>
        <p className="mb-2 text-xs text-rel-muted">Cumplimiento de lo que ya debía estar hecho.</p>
        <BarrasClasificadas etiqueta="Cumplimiento por ciclo" filas={grupo(m.por_ciclo)} dominio={[0, 1]} formatear={(v) => `${Math.round(v * 100)} %`} />
      </Caja>
      <Caja>
        <h3 className="mb-1 text-base font-semibold text-rel-dark">Por responsable</h3>
        <p className="mb-2 text-xs text-rel-muted">Primero quienes tienen más atrasos.</p>
        <BarrasClasificadas etiqueta="Cumplimiento por responsable" filas={grupo(m.por_responsable)} dominio={[0, 1]} formatear={(v) => `${Math.round(v * 100)} %`} />
      </Caja>
      <Caja>
        <h3 className="mb-1 text-base font-semibold text-rel-dark">Por estándar</h3>
        <p className="mb-2 text-xs text-rel-muted">Qué tan al día va lo que sirve a cada estándar de la Resolución 0312.</p>
        <BarrasClasificadas etiqueta="Cumplimiento por estándar" filas={grupo(m.por_estandar)} dominio={[0, 1]} formatear={(v) => `${Math.round(v * 100)} %`} />
      </Caja>
    </div>
  );
}
