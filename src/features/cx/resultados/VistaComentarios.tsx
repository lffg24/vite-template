// Voz del cliente: texto privado y participación, sin inventar análisis automático.
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useListadoCursor } from "@/hooks/useListadoCursor";
import { obtenerComentariosCx, type ComentarioCx, type PaginaComentariosCx } from "@/services/cxComentariosService";
import { Aviso } from "@/shared/ui/Aviso";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import type { FiltrosResultadoCx } from "@/types/cxResultados";

export function VistaComentarios({ filtros }: { filtros: FiltrosResultadoCx }) {
  const [resumen, setResumen] = useState<PaginaComentariosCx | null>(null);
  const [seleccion, setSeleccion] = useState<ComentarioCx | null>(null);
  const solicitud = useRef(0);
  const lista = useListadoCursor(async cursor => {
    const actual = ++solicitud.current;
    const pagina = await obtenerComentariosCx(filtros, cursor);
    if (actual === solicitud.current) setResumen(pagina);
    return pagina;
  }, JSON.stringify(filtros));
  const columnas: ColumnaTabla<ComentarioCx>[] = [
    { clave: "fecha", titulo: "Fecha", celda: f => new Date(f.enviado_en).toLocaleString("es-CO") },
    { clave: "comentario", titulo: "Comentario", celda: f => <p className="max-w-prose whitespace-pre-wrap break-words">{f.vencido ? "Texto retirado por retención" : (f.texto ?? "").slice(0, 140) + ((f.texto?.length ?? 0) > 140 ? "…" : "")}</p> },
    { clave: "detalle", titulo: "", celda: f => <Button variant="relOutline" size="sm" disabled={f.vencido} onClick={() => setSeleccion(f)}>Leer comentario</Button> },
  ];
  if (lista.error) return <Aviso tono="atencion" titulo="Comentarios no disponibles" acciones={<Button variant="relOutline" onClick={lista.recargar}>Reintentar</Button>}>{lista.error}</Aviso>;
  return <div className="min-w-0 space-y-5">
    {resumen && !lista.cargando && <div className="grid gap-4 sm:grid-cols-3">
      <IndicadorKpi etiqueta="Pregunta ofrecida" valor={resumen.ofrecidos} contexto="Envíos completos que incluían la pregunta abierta" />
      <IndicadorKpi etiqueta="Comentarios recibidos" valor={resumen.con_comentario} contexto="Cuenta la presencia; conserva la cifra tras retirar el texto" />
      <IndicadorKpi etiqueta="Participación en comentarios" valor={resumen.participacion === null ? "Sin muestra suficiente" : `${resumen.participacion.toLocaleString("es-CO")}%`}
        contexto={`${resumen.con_comentario} de ${resumen.ofrecidos} envíos · mínimo ${resumen.n_minimo}`} />
    </div>}
    <p className="text-sm text-rel-muted">Se aplican los filtros del reporte. Son opiniones voluntarias: no representan a toda la clientela. Este listado no muestra datos de contacto ni clasifica sentimientos automáticamente.</p>
    <TablaDatos filas={lista.filas} columnas={columnas} claveFila={f => f.id} control={lista.control}
      cargando={lista.cargando} etiquetaTabla="Comentarios de clientes" etiquetaElemento="comentarios"
      escenaVacio="feedbackRating" vacio="Aún no hay comentarios en este corte. La pregunta debe estar habilitada en la versión publicada." />
    <PanelLateral abierto={Boolean(seleccion)} alCerrar={() => setSeleccion(null)} titulo="Comentario recibido" descripcion={seleccion?.enunciado}>
      <p className="whitespace-pre-wrap break-words text-rel-dark">{seleccion?.texto}</p>
    </PanelLateral>
  </div>;
}
