// El reporte distingue opinión recibida, muestra revisable y análisis automático.
import { useEffect, useId, useState } from "react";
import { MessagesSquare, MessageSquareText, ScanText, ChartNoAxesCombined, Lightbulb, LayoutDashboard, Layers, Tags } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Aviso } from "@/shared/ui/Aviso";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { EsqueletoTarjetas, ZonaCargando } from "@/shared/ui/Esqueleto";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { Panel } from "@/shared/ui/Panel";
import { Pill } from "@/shared/ui/Pill";
import { Pestanas } from "@/shared/ui/Pestanas";
import { Desplegable } from "@/shared/ui/Desplegable";
import { BarrasClasificadas } from "@/shared/ui/reporte/BarrasClasificadas";
import { ComposicionBarra } from "@/shared/ui/reporte/ComposicionBarra";
import { HallazgoClave } from "@/shared/ui/reporte/HallazgoClave";
import { DatosDeGrafica } from "@/shared/ui/reporte/DatosDeGrafica";
import { LineaTemporal } from "@/shared/ui/reporte/LineaTemporal";
import { formatearCifra } from "@/shared/ui/reporte/formato";
import { obtenerAnaliticaComentarios, errorRevisionComentario, type AnaliticaComentarios, type TonoComentario } from "@/services/cxComentariosService";
import type { FiltrosResultadoCx } from "@/types/cxResultados";
import { AspectosComentarios } from "./AspectosComentarios";
import { PropuestasComentarios } from "./PropuestasComentarios";
import { NOMBRES_TONO } from "./comentariosPresentacion";

export { NOMBRES_TONO } from "./comentariosPresentacion";
export type VistaAnalitica = "resumen" | "aspectos" | "temas" | "oportunidades";
const VISTAS = [{ id: "resumen", nombre: "Resumen", icono: LayoutDashboard }, { id: "aspectos", nombre: "Aspectos (ABSA)", icono: Layers },
  { id: "temas", nombre: "Temas", icono: Tags }, { id: "oportunidades", nombre: "Oportunidades", icono: Lightbulb }] as const;
const porcentaje = (n: number) => formatearCifra(n, { decimales: 1, sufijo: " %" });

export function AnalisisComentarios({ filtros, actualizacion, alElegirTema, alAbrirAnalisis, vista: vistaExterna, alCambiarVista }: {
  filtros: FiltrosResultadoCx; actualizacion: number; alElegirTema: (id: string, nombre: string) => void;
  alAbrirAnalisis?: (id: string) => void; vista?: VistaAnalitica; alCambiarVista?: (vista: VistaAnalitica) => void;
}) {
  const clave = JSON.stringify(filtros);
  const [estado, setEstado] = useState<{ clave: string; datos?: AnaliticaComentarios; error?: string; denegado?: boolean } | null>(null);
  const [reintento, setReintento] = useState(0);
  const [vistaLocal, setVistaLocal] = useState<VistaAnalitica>("resumen");
  const [tonoEvolucion, setTonoEvolucion] = useState<TonoComentario>("NEGATIVO");
  const tonoId = useId();
  const vista = vistaExterna ?? vistaLocal;
  useEffect(() => {
    let vigente = true;
    setEstado(null);
    obtenerAnaliticaComentarios(filtros).then(datos => {
      if (vigente) setEstado({ clave, datos });
    }).catch(error => { if (vigente) setEstado({ clave, error: errorRevisionComentario(error), denegado: error?.response?.status === 403 }); });
    return () => { vigente = false; };
  }, [clave, actualizacion, reintento]);
  if (!estado || estado.clave !== clave) return <ZonaCargando cargando esqueleto={<EsqueletoTarjetas />} etiqueta="Preparando el análisis de comentarios…">{null}</ZonaCargando>;
  if (estado.error) return <Aviso tono="atencion" titulo={estado.denegado ? "Sin acceso al análisis de comentarios" : "Análisis no disponible"} acciones={!estado.denegado && <Button variant="relOutline" onClick={() => setReintento(n => n + 1)}>Reintentar consulta</Button>}>{estado.error}</Aviso>;
  const datos = estado.datos!;
  const suficiente = datos.revisados >= datos.n_minimo;
  const composicionCompleta = datos.tonos.reduce((total, t) => total + t.n, 0) === datos.revisados;
  const temaDestacado = suficiente ? [...datos.temas].filter(t => t.n >= datos.n_minimo && t.porcentaje !== null)
    .sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre, "es"))[0] : undefined;
  const periodo = filtros.desde || filtros.hasta
    ? `${filtros.desde ?? "Inicio disponible"} — ${filtros.hasta ?? "Hoy"}` : "Todo el período seleccionado";
  return <div className="min-w-0 space-y-5">
    <div className="flex flex-wrap items-center gap-3"><h2 className="font-heading text-xl font-bold text-rel-dark">Qué dicen los comentarios</h2>
      {(datos.analizados_sinteticos ?? 0) > 0 ? <Pill tono="neutro">{datos.analizados_sinteticos} análisis de prueba</Pill>
        : datos.modo === "FREE_SYNTHETIC" && <Pill tono="neutro">Modo de prueba</Pill>}
      {datos.pendientes > 0 && <Pill tono="info">Resultados parciales</Pill>}
    </div>
    <p className="text-sm text-rel-muted">{periodo} · Percepciones, temas y oportunidades con evidencia.</p>
    <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
      <IndicadorKpi icono={MessageSquareText} etiqueta="Texto disponible" valor={datos.elegibles} contexto={`${datos.caducados} retirados por retención · ${datos.recibidos} recibidos`} />
      <IndicadorKpi icono={ScanText} tono="info" etiqueta="Comentarios analizados" valor={datos.revisados} contexto={`${datos.pendientes} comentarios sin análisis`} />
      <IndicadorKpi icono={ChartNoAxesCombined} etiqueta="Cobertura automática" valor={datos.cobertura === null ? "Sin muestra suficiente" : porcentaje(datos.cobertura)} contexto={`${datos.revisados} de ${datos.elegibles} disponibles · mínimo ${datos.n_minimo}`} />
      <IndicadorKpi icono={Lightbulb} tono="info" etiqueta="Sugerencias explícitas" valor={datos.sugerencias} contexto="Comentarios analizados con una propuesta citada del texto" />
    </div>
    <DatosDeGrafica etiqueta="Base y alcance del análisis">
      <div className="space-y-2 text-sm text-rel-muted">
        {(datos.analizados_sinteticos ?? 0) > 0 && <p>El corte incluye {datos.analizados_sinteticos} análisis de ejemplos sintéticos de QA, que no representan opiniones reales de clientes.</p>}
        {datos.modo === "FREE_SYNTHETIC" && <p>Este entorno admite análisis de ejemplos de prueba. En este modo no se procesan automáticamente comentarios reales.</p>}
        {!datos.ia_habilitada && <p>El análisis automático no está habilitado para esta empresa. Abril360 gestiona su disponibilidad; no necesitas configurar ni clasificar los comentarios.</p>}
        {(datos.errores > 0 || datos.agotados > 0) && <p>Hay análisis no completados. Las respuestas originales se conservan.</p>}
        <p>{datos.oportunidades} comentarios con oportunidades para evaluar. Los porcentajes usan los comentarios analizados. Un comentario puede mencionar varios temas; sus porcentajes no suman necesariamente 100 %. La clasificación no prueba causas ni representa a toda la clientela.</p>
        <p>La evolución usa los comentarios analizados de cada mes de recepción. Los meses sin muestra suficiente interrumpen la línea; no representan un cero.</p>
      </div>
    </DatosDeGrafica>
    <Pestanas etiqueta="Vistas del análisis de comentarios" pestanas={VISTAS} valor={vista} alCambiar={alCambiarVista ?? setVistaLocal} aspecto="pildora">
    <div className="space-y-5">
    {vista === "resumen" && !datos.revisados && datos.mensual.length > 0 && <Panel titulo="Comentarios disponibles y análisis por mes" descripcion="Cantidades del servidor. Incluye texto vigente, no comentarios retirados por retención ni personas únicas.">
      <BarrasClasificadas compacta etiqueta="Comentarios disponibles por mes" dominio={[0, Math.max(1, ...datos.mensual.map(m => m.comentarios))]} formatear={n => formatearCifra(n, { decimales: 0 })}
        filas={datos.mensual.map(m => ({ clave: m.mes, nombre: m.mes, valor: m.comentarios, detalle: `${m.revisados} analizados de ${m.comentarios} disponibles` }))} />
    </Panel>}
    {!datos.revisados ? <EstadoVacio escena="feedbackRating" titulo="Aún no hay comentarios analizados" descripcion="Aquí aparecerán los resultados cuando existan análisis completados. Los comentarios recibidos permanecen disponibles en la evidencia." /> : <>
      {!suficiente && <Aviso tono="info" titulo="Muestra insuficiente para interpretar el tono">Hay {datos.revisados} análisis completados; el mínimo del corte es {datos.n_minimo}. No se presentan porcentajes de composición ni hallazgos como si hubiera una muestra suficiente.</Aviso>}
      {vista === "resumen" && <div className="grid min-w-0 items-start gap-4 xl:grid-cols-12">
        <Panel className="min-w-0 xl:col-span-7" titulo="Evolución del sentimiento" descripcion="Porcentaje por mes de recepción · hora de Colombia.">
          <div className="mb-3 max-w-xs"><label htmlFor={tonoId} className="mb-2 block text-sm font-semibold text-rel-dark">Tono de la evolución</label>
            <Desplegable id={tonoId} value={tonoEvolucion} onChange={e => setTonoEvolucion(e.target.value as TonoComentario)}>
              {Object.entries(NOMBRES_TONO).map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}
            </Desplegable></div>
          <LineaTemporal compacta etiqueta={`Evolución del tono ${NOMBRES_TONO[tonoEvolucion].toLocaleLowerCase("es-CO")}`} dominio={[0, 100]} formatear={porcentaje}
            puntos={datos.mensual.map(m => ({ clave: m.mes, etiqueta: m.mes,
              valor: m.tonos?.find(t => t.tono === tonoEvolucion)?.porcentaje ?? (tonoEvolucion === "NEGATIVO" ? m.porcentaje_negativo : null), n: m.revisados }))} />
        </Panel>
        <div className="min-w-0 space-y-4 xl:col-span-5">
        <Panel className="min-w-0" titulo="Tono de los comentarios" descripcion={`Base: ${datos.revisados} analizados. Cada comentario cuenta una vez.`}>
          {suficiente && composicionCompleta ? <ComposicionBarra etiqueta="Distribución del tono"
            segmentos={datos.tonos.map(t => ({ clave: t.tono, etiqueta: NOMBRES_TONO[t.tono], valor: t.n,
              tono: t.tono === "POSITIVO" ? "exito" : t.tono === "NEGATIVO" ? "peligro" : t.tono === "MIXTO" ? "info" : "neutro" }))} />
            : <EstadoVacio escena="ninguna" titulo={suficiente ? "Composición no disponible" : "Sin muestra suficiente"} descripcion={suficiente ? "La distribución no coincide con la base del corte; no se representan proporciones incompletas." : `Mínimo ${datos.n_minimo} comentarios analizados.`} />}
        </Panel>
      {vista === "resumen" && temaDestacado && <HallazgoClave icono={MessagesSquare} titulo={`Tema recurrente: ${temaDestacado.nombre}`}
        accion={{ etiqueta: "Comprobar comentarios del tema", alActivar: () => alElegirTema(temaDestacado.id, temaDestacado.nombre) }}>
        {temaDestacado.n} de {datos.revisados} comentarios analizados mencionan este tema ({porcentaje(temaDestacado.porcentaje!)}). {temaDestacado.negativos} contienen una valoración negativa del tema. No es una causa demostrada.
      </HallazgoClave>}
        </div>
      </div>}
      <div className={vista === "resumen" ? "grid min-w-0 items-start gap-4 xl:grid-cols-2 2xl:grid-cols-3" : "space-y-5"}>
      {(vista === "resumen" || vista === "aspectos") && <AspectosComentarios aspectos={datos.aspectos} minimo={datos.n_minimo} limite={vista === "resumen" ? 5 : 200} alElegir={alElegirTema} />}
      {(vista === "resumen" || vista === "temas") && <div className="min-w-0">
        <Panel titulo="Temas mencionados" descripcion="Participación entre los comentarios analizados." icono={Tags}>
          {datos.temas.length ? <BarrasClasificadas compacta etiqueta="Temas con evidencia" dominio={[0, 100]} formatear={porcentaje}
            filas={datos.temas.slice(0, vista === "resumen" ? 5 : 200).map(t => ({ clave: t.id, nombre: t.nombre, valor: t.porcentaje, detalle: `${t.n} comentarios · ${t.negativos} con valoración negativa` }))}
            alElegir={id => { const tema = datos.temas.find(t => t.id === id)!; alElegirTema(id, tema.nombre); }} textoAccion="Ver evidencia del tema" /> : <EstadoVacio escena="ninguna" titulo="Todavía no hay aspectos con evidencia" />}
        </Panel>
      </div>}
      {(vista === "resumen" || vista === "oportunidades") && <PropuestasComentarios datos={datos} limite={vista === "resumen" ? 3 : 10} alAbrir={alAbrirAnalisis} />}
      {(vista === "resumen" || vista === "oportunidades") && <Panel titulo="Intenciones expresadas" descripcion="Comentarios por intención; pueden mencionar más de una." icono={MessagesSquare}>
        {datos.intenciones.length ? <ul className="flex flex-wrap gap-3">{datos.intenciones.map(i => <li key={i.intencion}><Pill tono="neutro">{i.intencion.toLocaleLowerCase("es-CO")} · {i.n}</Pill></li>)}</ul> : <EstadoVacio escena="ninguna" titulo="Sin intenciones identificadas en el análisis" />}
      </Panel>}
      {vista === "resumen" && datos.mensual.length > 0 && <Panel titulo="Comentarios disponibles y análisis por mes" descripcion="Volumen de texto vigente y cobertura por mes." icono={ChartNoAxesCombined}>
        <BarrasClasificadas compacta etiqueta="Comentarios disponibles por mes" dominio={[0, Math.max(1, ...datos.mensual.map(m => m.comentarios))]} formatear={n => formatearCifra(n, { decimales: 0 })}
          filas={datos.mensual.map(m => ({ clave: m.mes, nombre: m.mes, valor: m.comentarios, detalle: `${m.revisados} analizados de ${m.comentarios} disponibles` }))} />
      </Panel>}
      </div>
    </>}
    </div>
    </Pestanas>
  </div>;
}
