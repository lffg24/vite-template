// El reporte distingue opinión recibida, muestra revisable y análisis automático.
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Aviso } from "@/shared/ui/Aviso";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { Panel } from "@/shared/ui/Panel";
import { Pill } from "@/shared/ui/Pill";
import { BarrasClasificadas } from "@/shared/ui/reporte/BarrasClasificadas";
import { LineaTemporal } from "@/shared/ui/reporte/LineaTemporal";
import { formatearCifra } from "@/shared/ui/reporte/formato";
import { obtenerAnaliticaComentarios, errorRevisionComentario, type AnaliticaComentarios, type TonoComentario } from "@/services/cxComentariosService";
import type { FiltrosResultadoCx } from "@/types/cxResultados";

export const NOMBRES_TONO: Record<TonoComentario, string> = {
  POSITIVO: "Positivo", NEGATIVO: "Negativo", NEUTRO: "Neutro", MIXTO: "Mixto", NO_CONCLUYENTE: "No concluyente",
};
const porcentaje = (n: number) => formatearCifra(n, { decimales: 1, sufijo: " %" });

export function AnalisisComentarios({ filtros, actualizacion, alElegirTema }: {
  filtros: FiltrosResultadoCx; actualizacion: number; alElegirTema: (id: string, nombre: string) => void;
}) {
  const clave = JSON.stringify(filtros);
  const [estado, setEstado] = useState<{ clave: string; datos?: AnaliticaComentarios; error?: string } | null>(null);
  const [reintento, setReintento] = useState(0);
  useEffect(() => {
    let vigente = true;
    setEstado(null);
    obtenerAnaliticaComentarios(filtros).then(datos => {
      if (vigente) setEstado({ clave, datos });
    }).catch(error => { if (vigente) setEstado({ clave, error: errorRevisionComentario(error) }); });
    return () => { vigente = false; };
  }, [clave, actualizacion, reintento]);
  if (!estado || estado.clave !== clave) return <p role="status" className="text-sm text-rel-muted">Preparando el análisis de comentarios…</p>;
  if (estado.error) return <Aviso tono="atencion" titulo="Análisis no disponible" acciones={<Button variant="relOutline" onClick={() => setReintento(n => n + 1)}>Reintentar consulta</Button>}>{estado.error}</Aviso>;
  const datos = estado.datos!;
  return <div className="min-w-0 space-y-5">
    <div className="flex flex-wrap items-center gap-3"><h2 className="font-heading text-xl font-bold text-rel-dark">Qué dicen los comentarios</h2><Pill tono="info">Análisis automático</Pill></div>
    {datos.modo === "FREE_SYNTHETIC" && <Aviso tono="info" titulo="Piloto con datos sintéticos">El modo gratuito no envía comentarios reales de clientes. Los ejemplos autorizados se analizan automáticamente.</Aviso>}
    {!datos.ia_habilitada && <Aviso tono="info" titulo="Análisis automático sin habilitar">La captura y los indicadores numéricos continúan funcionando. El análisis necesita habilitación para esta empresa.</Aviso>}
    {(datos.errores > 0 || datos.agotados > 0) && <Aviso tono="atencion" titulo="Procesamiento parcial">{datos.errores} con error · {datos.agotados} por límite de consumo. Se conservan las respuestas originales y solo se cuentan análisis completos.</Aviso>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <IndicadorKpi etiqueta="Texto disponible" valor={datos.elegibles} contexto={`${datos.caducados} retirados por retención · ${datos.recibidos} recibidos`} />
      <IndicadorKpi etiqueta="Comentarios analizados" valor={datos.revisados} contexto={`${datos.pendientes} pendientes de análisis`} />
      <IndicadorKpi etiqueta="Cobertura automática" valor={datos.cobertura === null ? "Sin muestra suficiente" : porcentaje(datos.cobertura)} contexto={`${datos.revisados} de ${datos.elegibles} disponibles · mínimo ${datos.n_minimo}`} />
      <IndicadorKpi etiqueta="Sugerencias explícitas" valor={datos.sugerencias} contexto="Comentarios analizados con una propuesta citada del texto" />
    </div>
    <p className="text-sm text-rel-muted">{datos.oportunidades} comentarios con oportunidades para evaluar; disponibles junto a su evidencia en el detalle. Opiniones voluntarias. Los porcentajes de tono y temas usan los comentarios analizados, no todas las respuestas. Un comentario puede mencionar varios temas; sus porcentajes no suman necesariamente 100 %. La clasificación no prueba causas ni representa a toda la clientela.</p>
    {!datos.revisados ? <EstadoVacio escena="feedbackRating" titulo="Aún no hay comentarios analizados" descripcion="Los comentarios se procesan en segundo plano cuando la empresa y el consumo están habilitados. El reporte no ejecuta llamadas a Google." /> : <>
      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <Panel titulo="Tono de los comentarios" descripcion={`Base: ${datos.revisados} analizados. Cada comentario cuenta una vez.`}>
          <BarrasClasificadas etiqueta="Distribución del tono" dominio={[0, 100]} formatear={porcentaje}
            filas={datos.tonos.map(t => ({ clave: t.tono, nombre: NOMBRES_TONO[t.tono], valor: t.porcentaje,
              detalle: `${t.n} comentarios`, tono: t.tono === "POSITIVO" ? "exito" : t.tono === "NEGATIVO" ? "peligro" : "neutro" }))} />
        </Panel>
        <Panel titulo="Temas mencionados" descripcion="Un clic abre los comentarios que sustentan el tema. Las menciones repetidas de un tema cuentan una sola vez por comentario.">
          {datos.temas.length ? <BarrasClasificadas etiqueta="Temas con evidencia" dominio={[0, 100]} formatear={porcentaje}
            filas={datos.temas.map(t => ({ clave: t.id, nombre: t.nombre, valor: t.porcentaje, detalle: `${t.n} comentarios · ${t.negativos} con valoración negativa` }))}
            alElegir={id => { const tema = datos.temas.find(t => t.id === id)!; alElegirTema(id, tema.nombre); }} textoAccion="Ver evidencia del tema" /> : <EstadoVacio escena="ninguna" titulo="Todavía no hay aspectos con evidencia" />}
        </Panel>
      </div>
      <Panel titulo="Comentarios negativos a lo largo del tiempo" descripcion="Porcentaje sobre los analizados del mes de recepción, en hora de Colombia. Sin muestra suficiente se interrumpe la línea.">
        <LineaTemporal etiqueta="Evolución del tono negativo" dominio={[0, 100]} formatear={porcentaje}
          puntos={datos.mensual.map(m => ({ clave: m.mes, etiqueta: m.mes, valor: m.porcentaje_negativo, n: m.revisados }))} />
      </Panel>
      <Panel titulo="Intenciones expresadas" descripcion="Un comentario puede registrar varias intenciones. Son cantidades de comentarios, no puntuaciones NPS, CSAT o CES.">
        {datos.intenciones.length ? <ul className="flex flex-wrap gap-3">{datos.intenciones.map(i => <li key={i.intencion}><Pill tono="neutro">{i.intencion.toLocaleLowerCase("es-CO")} · {i.n}</Pill></li>)}</ul> : <EstadoVacio escena="ninguna" titulo="Sin intenciones identificadas en el análisis" />}
      </Panel>
    </>}
  </div>;
}
