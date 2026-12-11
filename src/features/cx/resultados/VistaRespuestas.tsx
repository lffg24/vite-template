// Hechos inmutables y acceso explícito a contenido privado. El panel se desmonta
// al cerrar/cambiar la selección: los datos revelados no se conservan en caché.
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useConsulta } from "@/hooks/useConsulta";
import { useListadoCursor } from "@/hooks/useListadoCursor";
import { listarRespuestasCx, obtenerRespuestaCx, revelarContactoCx, leerComentarioRespuestaCx,
  type RespuestaCx } from "@/services/cxRespuestasService";
import { Aviso } from "@/shared/ui/Aviso";
import { Esqueleto } from "@/shared/ui/Esqueleto";
import { Panel } from "@/shared/ui/Panel";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { Pill } from "@/shared/ui/Pill";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import type { FiltrosResultadoCx } from "@/types/cxResultados";
import { RevisionComentario } from "./RevisionComentario";

const fecha = (valor: string) => new Date(valor).toLocaleString("es-CO", { timeZone: "America/Bogota" });

export function VistaRespuestas({ filtros }: { filtros: FiltrosResultadoCx }) {
  const [seleccion, setSeleccion] = useState<RespuestaCx | null>(null);
  const lista = useListadoCursor(cursor => listarRespuestasCx(filtros, cursor), JSON.stringify(filtros));
  const columnas: ColumnaTabla<RespuestaCx>[] = [
    { clave: "fecha", titulo: "Recibida", celda: f => fecha(f.enviado_en) },
    { clave: "encuesta", titulo: "Encuesta", celda: f => <span className="break-words">{f.encuesta}<small className="block text-rel-muted">Versión {f.version} · {f.campana}</small></span> },
    { clave: "contenido", titulo: "Contenido", celda: f => <div className="flex flex-wrap gap-2"><Pill tono="neutro">{f.tiene_contacto ? "Con contacto" : "Anónima"}</Pill>{f.tiene_comentario && <Pill tono="info">Con comentario</Pill>}</div> },
    { clave: "detalle", titulo: "", soloAcciones: true, celda: f => <Button variant="relOutline" size="sm" onClick={() => setSeleccion(f)} aria-label={`Ver respuesta del ${fecha(f.enviado_en)}`}>Ver respuesta</Button> },
  ];
  return <div className="min-w-0 space-y-4">
    <h2 className="font-heading text-xl font-bold text-rel-dark">Respuestas recibidas</h2>
    <p className="text-sm text-rel-muted">Preguntas y puntuaciones de cada envío, con la versión presentada al responder. Los filtros del reporte se aplican a este listado. El contacto se revela solo mediante una acción auditada.</p>
    {lista.error ? <Aviso tono="atencion" titulo="Respuestas no disponibles" acciones={<Button variant="relOutline" onClick={lista.recargar}>Reintentar</Button>}>{lista.error}</Aviso>
      : <TablaDatos filas={lista.filas} columnas={columnas} claveFila={f => f.id} control={lista.control} cargando={lista.cargando}
          etiquetaTabla="Respuestas CX" etiquetaElemento="respuestas" escenaVacio="feedbackRating" vacio="No hay respuestas en este corte." />}
    <PanelLateral abierto={seleccion !== null} alCerrar={() => setSeleccion(null)} titulo="Respuesta recibida" descripcion={seleccion ? `${fecha(seleccion.enviado_en)} · ${seleccion.campana}` : undefined}>
      {seleccion && <DetalleRespuesta key={seleccion.id} id={seleccion.id} />}
    </PanelLateral>
  </div>;
}

function DetalleRespuesta({ id }: { id: string }) {
  const consulta = useConsulta(() => obtenerRespuestaCx(id), [id]);
  const [contacto, setContacto] = useState(false);
  const [comentario, setComentario] = useState(false);
  if (consulta.fase === "error") return <Aviso tono="atencion" titulo="Respuesta no disponible" acciones={<Button variant="relOutline" onClick={() => void consulta.refrescar()}>Reintentar</Button>}>{consulta.error?.message}</Aviso>;
  if (!consulta.datos) return <Esqueleto className="h-64 w-full" />;
  const dato = consulta.datos;
  return <div className="min-w-0 space-y-5">
    <div><h3 className="font-heading text-lg font-bold text-rel-dark">{dato.encuesta}</h3><p className="mt-1 text-sm text-rel-muted">Versión publicada {dato.version} · {dato.id}</p></div>
    <ol className="space-y-3">{dato.preguntas.map(p => <li key={p.orden} className="rounded-rel-card border border-rel-border p-4">
      <p className="break-words font-semibold text-rel-dark">{p.orden}. {p.enunciado}</p>
      <p className="mt-2 text-sm text-rel-muted">{p.tipo === "FACTOR" ? "Factor" : p.tipo.replaceAll("_", " ")} · {p.valor === null ? "Sin respuesta · opcional" : `Puntuación ${p.valor} de ${p.tipo.startsWith("NPS") ? 10 : p.tipo === "CES" ? 7 : 5}`}</p>
    </li>)}</ol>
    <Panel titulo="Comentario">
      {!dato.tiene_comentario ? <p className="text-sm text-rel-muted">No se registró un comentario.</p> : !dato.puede_ver_comentario ? <p className="text-sm text-rel-muted">Necesitas el permiso de consulta de comentarios para leer este contenido.</p>
        : comentario ? <ComentarioPrivado id={id} /> : <Button variant="relOutline" onClick={() => setComentario(true)}>Leer comentario</Button>}
    </Panel>
    <Panel titulo="Datos de contacto">
      {!dato.tiene_contacto ? <p className="text-sm text-rel-muted">Respuesta anónima. No se registraron datos de contacto.</p> : !dato.puede_ver_contacto ? <p className="text-sm text-rel-muted">Necesitas el permiso de contactos para revelar estos datos.</p>
        : contacto ? <ContactoPrivado id={id} /> : <div className="space-y-3"><p className="text-sm text-rel-muted">La consulta quedará registrada. Usa estos datos conforme a la autorización de tratamiento de la persona.</p><Button variant="relOutline" onClick={() => setContacto(true)}>Revelar contacto</Button></div>}
    </Panel>
  </div>;
}

function ContactoPrivado({ id }: { id: string }) {
  const consulta = useConsulta(() => revelarContactoCx(id), [id]);
  if (consulta.fase === "error") return <Aviso tono="atencion" titulo="Contacto no disponible" acciones={<Button variant="relOutline" onClick={() => void consulta.refrescar()}>Reintentar consulta</Button>}>{consulta.error?.message}</Aviso>;
  if (!consulta.datos) return <Esqueleto className="h-24 w-full" />;
  const dato = consulta.datos;
  return <dl className="space-y-3 text-sm"><div><dt className="text-rel-muted">Nombre</dt><dd className="break-words font-semibold text-rel-dark">{dato.nombre}</dd></div><div><dt className="text-rel-muted">Correo</dt><dd className="break-all text-rel-dark">{dato.correo}</dd></div><div><dt className="text-rel-muted">Teléfono</dt><dd className="break-words text-rel-dark">{dato.telefono || "No registrado"}</dd></div></dl>;
}

function ComentarioPrivado({ id }: { id: string }) {
  const consulta = useConsulta(() => leerComentarioRespuestaCx(id), [id]);
  if (consulta.fase === "error") return <Aviso tono="atencion" titulo="Comentario no disponible" acciones={<Button variant="relOutline" onClick={() => void consulta.refrescar()}>Reintentar lectura</Button>}>{consulta.error?.message}</Aviso>;
  if (!consulta.datos) return <Esqueleto className="h-24 w-full" />;
  const dato = consulta.datos;
  return dato.vencido ? <p className="text-sm text-rel-muted">Texto retirado por retención.</p> : <div><p className="mb-3 text-sm text-rel-muted">{dato.enunciado}</p><p className="whitespace-pre-wrap break-words text-rel-dark">{dato.texto}</p><RevisionComentario id={dato.id} alGuardar={() => undefined} /></div>;
}
