import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { ArrowLeft, ListTree, Pencil, Plus, SquareKanban, Users } from "lucide-react";
import { Link, useMatch, useParams } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Aviso } from "@/shared/ui/Aviso";
import { Desplegable } from "@/shared/ui/Desplegable";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Panel } from "@/shared/ui/Panel";
import { VistaTareas, type EventoActividad } from "@/shared/ui/tablero";
import { adaptarIssueATarea, columnasDeGestion, transicionPermitida } from "@/features/gestion/adaptador";
import { CamposIssueForm, camposRequeridosCompletos } from "@/features/gestion/components/CamposIssueForm";
import { MiembrosProyectoDialog } from "@/features/gestion/components/MiembrosProyectoDialog";
import {
  crearComentarioGestion, crearIssueGestion, editarIssueGestion, listarComentariosGestion,
  listarHistorialGestion, listarIssuesGestion, obtenerConfiguracionGestion,
  obtenerProyectoGestion, transicionarIssueGestion,
} from "@/features/gestion/api";
import type { AmbitoGestion } from "@/features/gestion/api";
import type { ConfiguracionGestion, DefinicionGestion, IssueGestion, ProyectoGestion } from "@/features/gestion/types";

function mensajeError(error: unknown) {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (error.response?.status === 403) return "No tienes acceso a este proyecto o no puedes realizar esta acción.";
    if (error.response?.status === 409) return "Otra persona actualizó este issue. Recargamos el estado actual; vuelve a intentar si hace falta.";
    return "No pudimos completar la solicitud. Inténtalo de nuevo.";
  }
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

function camposDetalle(issue: IssueGestion, definicion?: DefinicionGestion) {
  const etiquetas = new Map(definicion?.campos.map((campo) => [campo.codigo, campo.etiqueta]) ?? []);
  return [
    { etiqueta: "Tipo", valor: issue.tipo_nombre },
    { etiqueta: "Prioridad", valor: issue.prioridad },
    { etiqueta: "Estado", valor: issue.estado_nombre },
    { etiqueta: "Creado", valor: new Date(issue.creado_en).toLocaleDateString("es-CO") },
    ...(issue.padre_issue_id ? [{ etiqueta: "Issue padre", valor: issue.padre_issue_id }] : []),
    ...Object.entries(issue.campos ?? {}).map(([etiqueta, valor]) => ({
      etiqueta: etiquetas.get(etiqueta) ?? etiqueta,
      valor: typeof valor === "string" ? valor : JSON.stringify(valor),
    })),
  ];
}

export default function GestionProyectoPage() {
  const { espacioId = "", proyectoId = "" } = useParams();
  const esPersonal = useMatch("/gestion/personal/espacios/:espacioId/proyectos/:proyectoId") !== null;
  const ambito: AmbitoGestion = esPersonal ? "personal" : "empresa";
  const [proyecto, setProyecto] = useState<ProyectoGestion | null>(null);
  const [configuracion, setConfiguracion] = useState<ConfiguracionGestion | null>(null);
  const [issues, setIssues] = useState<IssueGestion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dialogo, setDialogo] = useState(false);
  const [dialogoMiembros, setDialogoMiembros] = useState(false);
  const [issueEditando, setIssueEditando] = useState<IssueGestion | null>(null);
  const [tipoCodigo, setTipoCodigo] = useState("");
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [prioridad, setPrioridad] = useState<IssueGestion["prioridad"]>("MEDIA");
  const [camposIssue, setCamposIssue] = useState<Record<string, unknown>>({});
  const [actividad, setActividad] = useState<EventoActividad[]>([]);
  const [cargandoActividad, setCargandoActividad] = useState(false);
  const [idIssueAbierto, setIdIssueAbierto] = useState<string | null>(null);
  const [textoComentario, setTextoComentario] = useState("");
  const [guardandoComentario, setGuardandoComentario] = useState(false);
  const [errorComentario, setErrorComentario] = useState<string | null>(null);
  const controladorActividad = useRef<AbortController | null>(null);
  const temporizadorFormulario = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [padreId, setPadreId] = useState("");
  const [enVuelo, setEnVuelo] = useState<Set<string>>(() => new Set());
  const [revision, setRevision] = useState(0);

  const cargar = useCallback(async (signal?: AbortSignal) => {
    if (!espacioId || !proyectoId) return;
    setCargando(true); setError(null);
    try {
      const [p, c, i] = await Promise.all([
        obtenerProyectoGestion(espacioId, proyectoId, signal, ambito),
        obtenerConfiguracionGestion(espacioId, signal, ambito),
        listarIssuesGestion(espacioId, proyectoId, signal, ambito),
      ]);
      if (!signal?.aborted) {
        setProyecto(p); setConfiguracion(c); setIssues(i.items);
      }
    } catch (e) {
      if (!signal?.aborted) setError(mensajeError(e));
    } finally {
      if (!signal?.aborted) setCargando(false);
    }
  }, [espacioId, proyectoId, ambito]);

  useEffect(() => {
    const controller = new AbortController();
    void cargar(controller.signal);
    return () => controller.abort();
  }, [cargar, revision]);

  const tipos = useMemo(() => configuracion?.definicion.tipos.filter((tipo) => !tipo.archivado) ?? [], [configuracion]);
  const tipoActual = tipos.find((tipo) => tipo.codigo === tipoCodigo);
  const padresElegibles = useMemo(() => {
    if (!tipoActual) return [];
    const permitidos = new Set(configuracion?.definicion.jerarquia
      .filter((relacion) => relacion.hijo === tipoActual.codigo)
      .map((relacion) => relacion.padre) ?? []);
    return issues.filter((issue) => permitidos.has(issue.tipo_codigo) && issue.estado_registro === "ACTIVO");
  }, [configuracion, issues, tipoActual]);
  const tiposSubtarea = useMemo(() => tipos.filter((tipo) => tipo.es_subtarea), [tipos]);

  useEffect(() => () => {
    if (temporizadorFormulario.current) clearTimeout(temporizadorFormulario.current);
  }, []);

  async function guardarIssue(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!configuracion || !tipoActual) return;
    const camposDelTipo = configuracion.definicion.campos.filter((campo) =>
      !campo.archivado && campo.asignaciones.some((asignacion) => asignacion.tipo === tipoCodigo),
    );
    if (!camposRequeridosCompletos(camposDelTipo, tipoCodigo, camposIssue)) {
      setError("Completa los campos adicionales obligatorios para guardar este issue.");
      return;
    }
    if (tipoActual.es_subtarea && !padreId) {
      setError("Selecciona el issue padre para crear una subtarea.");
      return;
    }
    setGuardando(true); setError(null);
    try {
      const valoresPermitidos = Object.fromEntries(camposDelTipo
        .filter((campo) => Object.prototype.hasOwnProperty.call(camposIssue, campo.codigo))
        .map((campo) => [campo.codigo, camposIssue[campo.codigo]]));
      if (issueEditando) {
        const actualizado = await editarIssueGestion(espacioId, proyectoId, issueEditando.id, {
          version_esperada: issueEditando.version,
          titulo: titulo.trim(),
          descripcion: descripcion.trim() || null,
          prioridad,
          campos: valoresPermitidos,
        }, ambito);
        setIssues((actual) => actual.map((item) => item.id === actualizado.id ? actualizado : item));
      } else {
        const nuevo = await crearIssueGestion(espacioId, proyectoId, {
          tipo_codigo: tipoCodigo,
          titulo: titulo.trim(),
          descripcion: descripcion.trim() || undefined,
          prioridad,
          padre_issue_id: padreId || undefined,
          campos: valoresPermitidos,
        }, ambito);
        setIssues((actual) => [...actual, nuevo]);
      }
      setDialogo(false); setIssueEditando(null); setTitulo(""); setDescripcion(""); setPrioridad("MEDIA"); setPadreId(""); setCamposIssue({});
    } catch (e) { setError(mensajeError(e)); }
    finally { setGuardando(false); }
  }

  const cambiarIssueAbierto = useCallback((issueId: string | null) => {
    controladorActividad.current?.abort();
    setIdIssueAbierto(issueId);
    setErrorComentario(null);
    setTextoComentario("");
    if (!issueId) {
      setActividad([]); setCargandoActividad(false);
      return;
    }
    const controller = new AbortController();
    controladorActividad.current = controller;
    setCargandoActividad(true);
    Promise.all([
      listarComentariosGestion(espacioId, proyectoId, issueId, controller.signal, ambito),
      listarHistorialGestion(espacioId, proyectoId, issueId, controller.signal, ambito),
    ]).then(([comentarios, historial]) => {
      if (controller.signal.aborted) return;
      const items: EventoActividad[] = [
        ...comentarios.items.map((item) => ({
          id: `comentario-${item.id}`,
          autor: item.nombre ?? `Usuario ${item.autor_id}`,
          texto: `comentó: “${item.contenido}”`,
          cuando: new Date(item.creado_en).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" }),
          instante: Date.parse(item.creado_en),
        })),
        ...historial.items.filter((item) => !["COMENTARIO_CREADO", "COMENTARIO_EDITADO"].includes(item.tipo)).map((item) => {
          const detalle = item.nuevo?.estado ?? item.nuevo?.prioridad ?? item.nuevo?.valor;
          const accion = item.tipo === "CREADO" ? "creó el issue."
            : item.tipo === "TRANSICION" ? `cambió el estado a ${String(detalle ?? "otro estado")}.`
              : item.tipo === "ASIGNACION" ? "actualizó la asignación."
                : item.tipo === "PRIORIDAD" ? `cambió la prioridad a ${String(detalle ?? "otra prioridad")}.`
                  : item.tipo === "ARCHIVADO" ? "archivó el issue."
                    : item.tipo === "REORDENADO" ? "cambió el orden del issue."
                      : item.tipo === "PADRE" ? "actualizó su relación de subtarea."
                        : "actualizó el issue.";
          return {
            id: `evento-${item.id}`, autor: item.nombre ?? `Usuario ${item.actor_id}`, texto: accion,
            cuando: new Date(item.creado_en).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" }),
            instante: Date.parse(item.creado_en),
          };
        }),
      ].sort((a, b) => b.instante - a.instante).map(({ instante: _instante, ...item }) => item);
      setActividad(items);
    }).catch((e: unknown) => {
      if (!controller.signal.aborted) setErrorComentario(mensajeError(e));
    }).finally(() => {
      if (!controller.signal.aborted) setCargandoActividad(false);
    });
  }, [espacioId, proyectoId, ambito]);

  async function guardarComentario(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!idIssueAbierto || !textoComentario.trim()) return;
    setGuardandoComentario(true); setErrorComentario(null);
    try {
      await crearComentarioGestion(espacioId, proyectoId, idIssueAbierto, textoComentario.trim(), ambito);
      setTextoComentario("");
      cambiarIssueAbierto(idIssueAbierto);
    } catch (e) {
      setErrorComentario(mensajeError(e));
    } finally {
      setGuardandoComentario(false);
    }
  }

  async function moverIssue(tarea: ReturnType<typeof adaptarIssueATarea>, destino: { id: string }) {
    const issue = tarea.origen;
    if (!issue || !configuracion) return;
    if (!transicionPermitida(configuracion.definicion, issue, destino.id)) {
      setError(`El flujo de ${issue.tipo_nombre} no permite pasar de ${issue.estado_nombre} a ese estado.`);
      return;
    }
    setError(null);
    setEnVuelo((actual) => new Set(actual).add(issue.id));
    try {
      const actualizado = await transicionarIssueGestion(espacioId, proyectoId, issue.id, {
        version_esperada: issue.version,
        estado_destino: destino.id,
      }, ambito);
      setIssues((actual) => actual.map((item) => item.id === actualizado.id ? actualizado : item));
    } catch (e) {
      setError(mensajeError(e));
      setRevision((r) => r + 1);
    } finally {
      setEnVuelo((actual) => { const siguiente = new Set(actual); siguiente.delete(issue.id); return siguiente; });
    }
  }

  const columnas = configuracion ? columnasDeGestion(configuracion.definicion) : [];
  const tareas = issues.map(adaptarIssueATarea);

  function abrirCreacion() {
    setError(null); setIssueEditando(null); setTipoCodigo(tipos[0]?.codigo ?? "");
    setTitulo(""); setDescripcion(""); setPrioridad("MEDIA"); setPadreId(""); setCamposIssue({});
    setDialogo(true);
  }

  function prepararFormulario(issue: IssueGestion | null, tipoInicial: string, idPadre = "") {
    setError(null);
    setIssueEditando(issue);
    setTipoCodigo(tipoInicial);
    setTitulo(issue?.titulo ?? "");
    setDescripcion(issue?.descripcion ?? "");
    setPrioridad(issue?.prioridad ?? "MEDIA");
    setPadreId(issue?.padre_issue_id ?? idPadre);
    setCamposIssue(issue?.campos ?? {});
  }

  function abrirFormularioAlCerrarDetalle(issue: IssueGestion | null, tipoInicial: string, cambiarDetalle: (id: string | null) => void, idPadre = "") {
    prepararFormulario(issue, tipoInicial, idPadre);
    // El panel de detalle usa un portal propio. Se desmonta primero para que
    // el diálogo no quede detrás de su capa modal en navegadores móviles.
    cambiarDetalle(null);
    if (temporizadorFormulario.current) clearTimeout(temporizadorFormulario.current);
    temporizadorFormulario.current = setTimeout(() => {
      temporizadorFormulario.current = null;
      setDialogo(true);
    }, 0);
  }

  function abrirEdicion(issue: IssueGestion, cambiarDetalle: (id: string | null) => void) {
    abrirFormularioAlCerrarDetalle(issue, issue.tipo_codigo, cambiarDetalle);
  }

  function abrirCreacionSubtarea(padre: IssueGestion, cambiarDetalle: (id: string | null) => void) {
    const hijosPermitidos = configuracion?.definicion.jerarquia
      .filter((relacion) => relacion.padre === padre.tipo_codigo)
      .map((relacion) => relacion.hijo) ?? [];
    const tipoHijo = tiposSubtarea.find((tipo) => hijosPermitidos.includes(tipo.codigo));
    if (!tipoHijo) return;
    abrirFormularioAlCerrarDetalle(null, tipoHijo.codigo, cambiarDetalle, padre.id);
  }

  function cerrarFormulario(abierto: boolean) {
    setDialogo(abierto);
    if (!abierto) setIssueEditando(null);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo={proyecto?.clave || "Proyecto"}
        titulo={proyecto?.nombre || (cargando ? "Cargando proyecto…" : "Proyecto")}
        descripcion={proyecto?.descripcion || (esPersonal
          ? "Organiza tus tareas y sigue su avance en tu espacio personal."
          : "Organiza el trabajo, sus estados y las subtareas del equipo.")}
        icono={SquareKanban}
        accion={<div className="flex flex-wrap gap-2">{!esPersonal ? <Button type="button" variant="relOutline" onClick={() => setDialogoMiembros(true)} disabled={!proyecto}><Users aria-hidden="true" />Equipo</Button> : null}<Button asChild type="button" variant="relOutline"><Link to={esPersonal ? "/gestion/personal" : "/gestion/proyectos"} viewTransition><ArrowLeft aria-hidden="true" />{esPersonal ? "Volver a mi espacio" : "Volver a proyectos"}</Link></Button></div>}
      />

      {error ? <Aviso titulo="No se pudo completar la operación" acciones={<Button type="button" size="sm" variant="relOutline" onClick={() => setRevision((r) => r + 1)}>Recargar</Button>}>{error}</Aviso> : null}

      <Panel
        titulo="Trabajo del proyecto"
        descripcion="Cambia entre lista y tablero. Las transiciones se validan con el flujo del tipo de issue."
        icono={SquareKanban}
        accion={<Button type="button" variant="rel" onClick={abrirCreacion} disabled={!configuracion || tipos.length === 0}><Plus aria-hidden="true" />Nuevo issue</Button>}
      >
        {configuracion && issues.length > 0 ? (
          <VistaTareas
            columnas={columnas}
            tareas={tareas}
            alSolicitarMovimiento={moverIssue}
            cargando={cargando}
            enVuelo={enVuelo}
            alCambiarTareaAbierta={cambiarIssueAbierto}
            nombreElemento="issues"
            claveMemoria={`abril360.gestion.${espacioId}.${proyectoId}.vista`}
            detalle={(tarea, cambiarDetalle) => ({
              descripcion: tarea.origen?.descripcion || "Sin descripción.",
              campos: tarea.origen ? [
                ...camposDetalle(tarea.origen, configuracion?.definicion).filter((campo) => campo.etiqueta !== "Issue padre"),
                ...(tarea.origen.padre_issue_id ? (() => {
                  const padre = issues.find((issue) => issue.id === tarea.origen!.padre_issue_id);
                  return [{ etiqueta: "Issue padre", valor: padre ? `${padre.clave} · ${padre.titulo}` : "Issue padre" }];
                })() : []),
                ...(() => {
                  const hijos = issues.filter((issue) => issue.padre_issue_id === tarea.origen!.id && issue.estado_registro === "ACTIVO");
                  if (!hijos.length) return [];
                  return [{
                    etiqueta: "Subtareas",
                    valor: <ul className="space-y-2">{hijos.map((hijo) => (
                      <li key={hijo.id}>
                        <button type="button" className="text-left font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => cambiarDetalle(hijo.id)}>
                          {hijo.clave} · {hijo.titulo} <span className="text-rel-muted">({hijo.estado_nombre})</span>
                        </button>
                      </li>
                    ))}</ul>,
                  }];
                })(),
              ] : [],
              acciones: tarea.origen ? <div className="flex flex-wrap gap-2">
                {tiposSubtarea.some((tipo) => configuracion?.definicion.jerarquia.some((relacion) => relacion.padre === tarea.origen!.tipo_codigo && relacion.hijo === tipo.codigo)) ? <Button type="button" variant="relOutline" onClick={() => abrirCreacionSubtarea(tarea.origen!, cambiarDetalle)}><ListTree aria-hidden="true" />Nueva subtarea</Button> : null}
                <Button type="button" variant="relOutline" onClick={() => abrirEdicion(tarea.origen!, cambiarDetalle)}><Pencil aria-hidden="true" />Editar issue</Button>
              </div> : undefined,
              actividad,
              cargandoActividad,
              actividadAccion: <form className="space-y-3" onSubmit={guardarComentario}>
                <div className="space-y-2"><Label htmlFor="gestion-comentario">Agregar comentario</Label><Textarea id="gestion-comentario" value={textoComentario} onChange={(event) => setTextoComentario(event.target.value)} maxLength={8000} required placeholder="Escribe una actualización para el equipo…" /></div>
                {errorComentario ? <p role="alert" className="text-sm text-rel-danger">{errorComentario}</p> : null}
                <div className="flex justify-end"><Button type="submit" variant="rel" disabled={guardandoComentario || !textoComentario.trim()}>{guardandoComentario ? "Publicando…" : "Comentar"}</Button></div>
              </form>,
            })}
          />
        ) : cargando ? (
          <div className="space-y-3" aria-label="Cargando proyecto"><div className="h-5 animate-pulse rounded bg-rel-neutral-subtle" /><div className="h-40 animate-pulse rounded-rel-card bg-rel-neutral-subtle" /></div>
        ) : configuracion ? (
          <EstadoVacio
            escena="ninguna"
            titulo="Este proyecto todavía no tiene trabajo"
            descripcion="Crea el primer issue o una subtarea y el equipo podrá seguir su avance aquí."
            accion={<Button type="button" variant="rel" onClick={abrirCreacion} disabled={tipos.length === 0}><Plus aria-hidden="true" />Crear primer issue</Button>}
          />
        ) : null}
      </Panel>

      <Dialog open={dialogo} onOpenChange={cerrarFormulario}>
        <DialogContent>
          <DialogHeader><DialogTitle>{issueEditando ? `Editar ${issueEditando.clave}` : "Crear issue"}</DialogTitle><DialogDescription>Completa la información según los campos definidos para este tipo. Los campos configurables obligatorios deben tener un valor.</DialogDescription></DialogHeader>
          <form className="space-y-4" onSubmit={guardarIssue}>
            {!issueEditando ? <div className="space-y-2"><Label htmlFor="gestion-issue-tipo">Tipo de issue</Label><Desplegable id="gestion-issue-tipo" value={tipoCodigo} onChange={(e) => { setTipoCodigo(e.target.value); setPadreId(""); setCamposIssue({}); }} required>{tipos.map((tipo) => <option key={tipo.codigo} value={tipo.codigo}>{tipo.nombre}</option>)}</Desplegable></div> : null}
            {!issueEditando && tipoActual?.es_subtarea ? <div className="space-y-2"><Label htmlFor="gestion-issue-padre">Issue padre</Label><Desplegable id="gestion-issue-padre" value={padreId} onChange={(e) => setPadreId(e.target.value)} required><option value="">Seleccionar issue padre</option>{padresElegibles.map((issue) => <option key={issue.id} value={issue.id}>{issue.clave} · {issue.titulo}</option>)}</Desplegable>{padresElegibles.length === 0 ? <p className="text-sm text-rel-muted">No hay issues compatibles. Primero crea un issue padre permitido por la jerarquía.</p> : null}</div> : null}
            <div className="space-y-2"><Label htmlFor="gestion-issue-titulo">Resumen</Label><Input id="gestion-issue-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={240} required autoFocus /></div>
            <div className="space-y-2"><Label htmlFor="gestion-issue-descripcion">Descripción (opcional)</Label><Textarea id="gestion-issue-descripcion" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} maxLength={12000} /></div>
            <div className="space-y-2"><Label htmlFor="gestion-issue-prioridad">Prioridad</Label><Desplegable id="gestion-issue-prioridad" value={prioridad} onChange={(e) => setPrioridad(e.target.value as IssueGestion["prioridad"])}><option value="BAJA">Baja</option><option value="MEDIA">Media</option><option value="ALTA">Alta</option><option value="CRITICA">Crítica</option></Desplegable></div>
            <CamposIssueForm campos={configuracion?.definicion.campos ?? []} tipoCodigo={tipoCodigo} valores={camposIssue} alCambiar={(codigo, valor) => setCamposIssue((actual) => ({ ...actual, [codigo]: valor }))} />
            <DialogFooter><Button type="button" variant="relOutline" onClick={() => cerrarFormulario(false)}>Cancelar</Button><Button type="submit" variant="rel" disabled={guardando || (!issueEditando && Boolean(tipoActual?.es_subtarea) && padresElegibles.length === 0)}>{guardando ? "Guardando…" : issueEditando ? "Guardar cambios" : "Crear issue"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {!esPersonal ? <MiembrosProyectoDialog abierto={dialogoMiembros} alCambiar={setDialogoMiembros} espacioId={espacioId} proyectoId={proyectoId} /> : null}
    </div>
  );
}
