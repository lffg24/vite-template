// Voz del cliente: texto privado y participación, sin inventar análisis automático.
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useListadoCursor } from "@/hooks/useListadoCursor";
import { obtenerComentariosCx, type ComentarioCx, type PaginaComentariosCx } from "@/services/cxComentariosService";
import { Aviso } from "@/shared/ui/Aviso";
import { AnalisisComentarios, type VistaAnalitica } from "./AnalisisComentarios";
import { RevisionComentario } from "./RevisionComentario";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import type { FiltrosResultadoCx } from "@/types/cxResultados";

export function VistaComentarios({ filtros, temaId, temaNombre, alCambiarTema, vistaAnalisis, alCambiarVistaAnalisis }: {
  filtros: FiltrosResultadoCx; temaId?: string; temaNombre?: string;
  alCambiarTema?: (id?: string, nombre?: string) => void;
  vistaAnalisis?: string; alCambiarVistaAnalisis?: (vista: VistaAnalitica) => void;
}) {
  const [resumen, setResumen] = useState<PaginaComentariosCx | null>(null);
  const [seleccion, setSeleccion] = useState<ComentarioCx | null>(null);
  const [analisisId, setAnalisisId] = useState<string | null>(null);
  const [temaLocal, setTemaLocal] = useState<{ id: string; nombre: string } | null>(null);
  const [actualizacion, setActualizacion] = useState(0);
  const tema = alCambiarTema ? (temaId ? { id: temaId, nombre: temaNombre || "Tema seleccionado" } : null) : temaLocal;
  function cambiarTema(id?: string, nombre?: string) {
    if (alCambiarTema) alCambiarTema(id, nombre);
    else setTemaLocal(id ? { id, nombre: nombre || "Tema seleccionado" } : null);
  }
  const solicitud = useRef(0);
  const lista = useListadoCursor(async cursor => {
    const actual = ++solicitud.current;
    const pagina = await obtenerComentariosCx(filtros, cursor, tema?.id);
    if (actual === solicitud.current) setResumen(pagina);
    return pagina;
  }, JSON.stringify([filtros, tema?.id, actualizacion]));
  const columnas: ColumnaTabla<ComentarioCx>[] = [
    { clave: "fecha", titulo: "Fecha", celda: f => new Date(f.enviado_en).toLocaleString("es-CO") },
    { clave: "comentario", titulo: "Comentario", celda: f => <p className="max-w-prose whitespace-pre-wrap break-words">{f.vencido ? "Texto retirado por retención" : (f.texto ?? "").slice(0, 140) + ((f.texto?.length ?? 0) > 140 ? "…" : "")}</p> },
    { clave: "detalle", titulo: "", celda: f => <Button variant="relOutline" size="sm" disabled={f.vencido} onClick={() => setSeleccion(f)}>Leer comentario</Button> },
  ];
  if (lista.error) return <Aviso tono="atencion" titulo="Comentarios no disponibles" acciones={<Button variant="relOutline" onClick={lista.recargar}>Reintentar</Button>}>{lista.error}</Aviso>;
  return <div className="min-w-0 space-y-5">
    {resumen && !lista.cargando && <p className="text-sm text-rel-muted">Participación en comentarios: <strong>{resumen.participacion === null ? "Sin muestra suficiente" : `${resumen.participacion.toLocaleString("es-CO")}%`}</strong>. <span>{resumen.con_comentario} de {resumen.ofrecidos} envíos · mínimo {resumen.n_minimo}</span>. La cantidad recibida se conserva tras retirar el texto.</p>}
    <AnalisisComentarios filtros={filtros} actualizacion={actualizacion} alElegirTema={cambiarTema} alAbrirAnalisis={setAnalisisId}
      vista={vistaAnalisis && ["resumen", "aspectos", "temas", "oportunidades"].includes(vistaAnalisis) ? vistaAnalisis as VistaAnalitica : undefined}
      alCambiarVista={alCambiarVistaAnalisis} />
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-heading text-lg font-bold text-rel-dark">Evidencia: comentarios recibidos</h2>
      {tema && <Button variant="relOutline" onClick={() => cambiarTema()}>Quitar filtro: {tema.nombre}</Button>}
    </div>
    <p className="text-sm text-rel-muted">Se aplican los filtros del reporte. Este listado privado no muestra datos de contacto.</p>
    <TablaDatos filas={lista.filas} columnas={columnas} claveFila={f => f.id} control={lista.control}
      cargando={lista.cargando} etiquetaTabla="Comentarios de clientes" etiquetaElemento="comentarios"
      escenaVacio="feedbackRating" vacio="Aún no hay comentarios en este corte. La pregunta debe estar habilitada en la versión publicada." />
    <PanelLateral abierto={Boolean(seleccion || analisisId)} alCerrar={() => { setSeleccion(null); setAnalisisId(null); }} titulo={seleccion ? "Comentario recibido" : "Análisis y evidencia del comentario"} descripcion={seleccion?.enunciado}>
      {seleccion && <p className="whitespace-pre-wrap break-words text-rel-dark">{seleccion.texto}</p>}
      {(seleccion || analisisId) && <RevisionComentario key={seleccion?.id ?? analisisId!} id={seleccion?.id ?? analisisId!} alGuardar={() => setActualizacion(n => n + 1)} />}
    </PanelLateral>
  </div>;
}
