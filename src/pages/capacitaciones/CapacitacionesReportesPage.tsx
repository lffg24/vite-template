// src/pages/capacitaciones/CapacitacionesReportesPage.tsx
//
// Reportes del módulo: cumplimiento y resultados de evaluación sobre un mismo corte.
//
// Inicio dice qué atender hoy, Avance quién va por dónde en UNA asignación y Matriz qué
// tiene vigente cada persona. Esto responde lo que ninguna respondía: qué porcentaje se
// cumplió, cómo ha cambiado, y cómo le va a la gente en las evaluaciones.
//
// La pantalla no calcula: pinta lo que devuelve el servidor. El Excel sale del mismo
// servicio y con el mismo filtro, así que no pueden discrepar.

import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChartColumn, ClipboardCheck, Download, Info, LayoutDashboard, ListTree } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CargandoPanel, ErrorConsulta } from "@/features/capacitaciones/components/EstadoPantalla";
import { formatearFecha } from "@/features/capacitaciones/formato";
import { MetodoReportes } from "@/features/capacitaciones/reportes/MetodoReportes";
import { CumplimientoReportes } from "@/features/capacitaciones/reportes/CumplimientoReportes";
import { EvaluacionesReportes } from "@/features/capacitaciones/reportes/EvaluacionesReportes";
import { ResumenReportes } from "@/features/capacitaciones/reportes/ResumenReportes";
import { CLAVES_DE_FILTRO, filtrosDesdeUrl, PERIODOS } from "@/features/capacitaciones/reportes/filtros";
import { RESULTADO } from "@/features/capacitaciones/reportes/presentacion";
import { useConsulta } from "@/features/capacitaciones/useConsulta";
import { useToast } from "@/hooks/use-toast";
import { descargarReporteExcel, obtenerReporte } from "@/services/capacitacionesReportesService";
import { DatePicker } from "@/shared/ui/DatePicker";
import { Desplegable } from "@/shared/ui/Desplegable";
import { EstadoVacio, SinResultados } from "@/shared/ui/EstadoVacio";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pestanas } from "@/shared/ui/Pestanas";
import { BarraFiltros, FiltrosActivos, type FichaFiltro } from "@/shared/ui/reporte";
import type { EstadoResultado } from "@/types/capacitacionesReportes";

const VISTAS = [
  { id: "resumen", nombre: "Resumen", icono: LayoutDashboard },
  { id: "cumplimiento", nombre: "Cursos y cargos", icono: ListTree },
  { id: "evaluaciones", nombre: "Evaluaciones", icono: ClipboardCheck },
] as const;

const ROTULO = "grid min-w-0 gap-1 text-xs font-semibold text-rel-muted";

export default function CapacitacionesReportesPage() {
  const [url, setUrl] = useSearchParams();
  const [metodo, setMetodo] = useState(false);
  const [exportando, setExportando] = useState(false);
  const { toast } = useToast();

  const filtros = filtrosDesdeUrl(url);
  const consulta = useConsulta(() => obtenerReporte(filtros), [JSON.stringify(filtros)]);
  const { datos, fase, error } = consulta;

  const vista = VISTAS.find((v) => v.id === url.get("vista"))?.id ?? "resumen";
  const periodo = PERIODOS.find((p) => p.valor === url.get("periodo")) ?? PERIODOS[0];
  const pedido = url.get("estado");
  const estado = pedido && pedido in RESULTADO ? (pedido as EstadoResultado) : undefined;
  const pagina = Math.max(1, Math.trunc(Number(url.get("pagina"))) || 1);

  const cambiar = (cambios: Record<string, string | undefined>) =>
    setUrl(
      (previa) => {
        const siguiente = new URLSearchParams(previa);
        for (const [clave, valor] of Object.entries(cambios)) {
          if (valor) siguiente.set(clave, valor);
          else siguiente.delete(clave);
        }
        return siguiente;
      },
      { replace: true },
    );
  /** Otro corte tiene otras páginas: la 4 de antes puede no existir. */
  const filtrar = (cambios: Record<string, string | undefined>) => cambiar({ ...cambios, pagina: undefined });
  const limpiar = () => filtrar(Object.fromEntries(CLAVES_DE_FILTRO.map((c) => [c, undefined])));

  const nombreDe = (tipo: "curso" | "cargo", id: string) =>
    datos?.opciones[tipo].find((o) => o.id === id)?.nombre ?? "seleccionado";

  const fichas: FichaFiltro[] = [];
  if (periodo.valor !== "todo") {
    fichas.push({
      clave: "periodo",
      etiqueta:
        periodo.valor === "rango"
          ? `Período: ${filtros.desde ? formatearFecha(filtros.desde) : "sin inicio"} a ${filtros.hasta ? formatearFecha(filtros.hasta) : "hoy"}`
          : periodo.etiqueta,
      alQuitar: () => filtrar({ periodo: undefined, desde: undefined, hasta: undefined }),
    });
  }
  if (filtros.curso_id) fichas.push({ clave: "curso", etiqueta: `Curso: ${nombreDe("curso", filtros.curso_id)}`, alQuitar: () => filtrar({ curso: undefined }) });
  if (filtros.cargo) fichas.push({ clave: "cargo", etiqueta: `Cargo: ${nombreDe("cargo", filtros.cargo)}`, alQuitar: () => filtrar({ cargo: undefined }) });

  async function exportar() {
    setExportando(true);
    try {
      await descargarReporteExcel(filtros);
    } catch (e) {
      toast({ title: "No se descargó el Excel", description: (e as Error).message, variant: "destructive" });
    } finally {
      setExportando(false);
    }
  }

  const selector = (tipo: "curso" | "cargo", rotulo: string, todos: string) => (
    <label className={ROTULO} htmlFor={`f-${tipo}`}>
      {rotulo}
      <Desplegable id={`f-${tipo}`} value={url.get(tipo) ?? ""} onChange={(e) => filtrar({ [tipo]: e.target.value })}>
        <option value="">{todos}</option>
        {(datos?.opciones[tipo] ?? []).map((o) => (
          <option key={o.id} value={o.id}>{o.nombre}</option>
        ))}
      </Desplegable>
    </label>
  );

  const vacio = datos?.cumplimiento.total === 0;
  return (
    <div className="mx-auto grid w-full max-w-screen-2xl min-w-0 grid-cols-1 gap-5">
      <PageHeader
        ambiente="puntos"
        titulo="Reportes"
        icono={ChartColumn}
        descripcion="Cumplimiento y resultados de evaluación de tus capacitaciones."
        accion={
          <>
            <Button type="button" variant="relGhost" className="min-h-11" onClick={() => setMetodo(true)}>
              <Info aria-hidden="true" />
              Método
            </Button>
            {fase === "listo" && !vacio ? (
              <Button type="button" variant="relOutline" className="min-h-11" onClick={exportar} disabled={exportando} title="Incluye nombres y documentos. La descarga queda registrada.">
                <Download aria-hidden="true" />
                {exportando ? "Preparando…" : "Descargar Excel"}
              </Button>
            ) : null}
          </>
        }
      />

      <BarraFiltros>
        <label className={ROTULO} htmlFor="f-periodo">
          Convocados en
          <Desplegable
            id="f-periodo"
            value={periodo.valor}
            onChange={(e) => filtrar({ periodo: e.target.value === "todo" ? undefined : e.target.value, desde: undefined, hasta: undefined })}
          >
            {PERIODOS.map((p) => (
              <option key={p.valor} value={p.valor}>{p.etiqueta}</option>
            ))}
          </Desplegable>
        </label>
        {selector("curso", "Curso", "Todos los cursos")}
        {selector("cargo", "Cargo", "Todos los cargos")}
        {periodo.valor === "rango" ? (
          <>
            <DatePicker label="Desde" value={filtros.desde} max={filtros.hasta} onChange={(v) => filtrar({ desde: v })} />
            <DatePicker label="Hasta" value={filtros.hasta} min={filtros.desde} onChange={(v) => filtrar({ hasta: v })} />
          </>
        ) : null}
      </BarraFiltros>
      <FiltrosActivos fichas={fichas} alLimpiar={limpiar} />

      {fase === "error" && error ? (
        <ErrorConsulta error={error} reintentar={consulta.refrescar} />
      ) : !datos ? (
        <CargandoPanel etiqueta="Cargando el reporte…" forma="detalle" />
      ) : (
        <div aria-busy={fase === "cargando" || undefined} className={`min-w-0 transition-opacity duration-context motion-reduce:transition-none ${fase === "cargando" ? "opacity-60" : ""}`}>
          {vacio ? (
            fichas.length ? (
              <SinResultados elemento="registro" limpiar={limpiar} />
            ) : (
              <EstadoVacio escena="capacitaciones" titulo="Todavía no hay qué reportar" descripcion="Asigna un curso e invita a tu gente. En cuanto haya convocados, aquí verás el cumplimiento." />
            )
          ) : (
            <Pestanas
              etiqueta="Vistas del reporte"
              claseLista="flex-row flex-wrap"
              pestanas={VISTAS}
              valor={vista}
              alCambiar={(id) => cambiar({ vista: id === "resumen" ? undefined : id, estado: undefined, pagina: undefined })}
            >
              {vista === "resumen" ? (
                <ResumenReportes datos={datos} alIr={cambiar} />
              ) : vista === "cumplimiento" ? (
                <CumplimientoReportes datos={datos} alFiltrar={(clave, id) => filtrar({ [clave]: id, vista: undefined })} />
              ) : (
                <EvaluacionesReportes datos={datos} filtros={filtros} estado={estado} pagina={pagina} alCambiar={cambiar} />
              )}
            </Pestanas>
          )}
        </div>
      )}

      <p aria-live="polite" className="sr-only">{fase === "cargando" && datos ? "Actualizando el reporte" : ""}</p>
      <MetodoReportes abierto={metodo} alCerrar={() => setMetodo(false)} minimo={datos?.evaluaciones.minimo_respuestas_pregunta} />
    </div>
  );
}
