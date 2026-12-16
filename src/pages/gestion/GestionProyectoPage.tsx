import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, Plus, SquareKanban, Users } from "lucide-react";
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
import { VistaTareas } from "@/shared/ui/tablero";
import { adaptarIssueATarea, columnasDeGestion, transicionPermitida } from "@/features/gestion/adaptador";
import { CamposIssueForm, camposRequeridosCompletos } from "@/features/gestion/components/CamposIssueForm";
import { MiembrosProyectoDialog } from "@/features/gestion/components/MiembrosProyectoDialog";
import { VentanaIssue } from "@/features/gestion/components/VentanaIssue";
import {
  buscarClientesGestion, crearIssueGestion, listarAsignablesGestion, listarIssuesGestion,
  listarServiciosGestion, obtenerConfiguracionGestion, obtenerProyectoGestion, transicionarIssueGestion,
} from "@/features/gestion/api";
import type { AmbitoGestion } from "@/features/gestion/api";
import { mensajeError } from "@/features/gestion/errores";
import type {
  ClienteGestion, ConfiguracionGestion, IssueGestion, MiembroGestion, ProyectoGestion, ServicioGestion,
} from "@/features/gestion/types";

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
  const [tipoCodigo, setTipoCodigo] = useState("");
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [prioridad, setPrioridad] = useState<IssueGestion["prioridad"]>("MEDIA");
  const [camposIssue, setCamposIssue] = useState<Record<string, unknown>>({});
  // Qué issue está abierto en cada ventana: el padre en el modal central y la
  // subtarea en el panel lateral. Pueden estar las dos a la vez.
  const [modalId, setModalId] = useState<string | null>(null);
  const [lateralId, setLateralId] = useState<string | null>(null);
  const [miembros, setMiembros] = useState<MiembroGestion[]>([]);
  const [servicios, setServicios] = useState<ServicioGestion[]>([]);
  const [clientes, setClientes] = useState<ClienteGestion[]>([]);
  const [padreId, setPadreId] = useState("");
  const [enVuelo, setEnVuelo] = useState<Set<string>>(() => new Set());
  const [revision, setRevision] = useState(0);

  const cargar = useCallback(async (signal?: AbortSignal) => {
    if (!espacioId || !proyectoId) return;
    setCargando(true); setError(null);
    try {
      const [p, c, i, personas, servicioLista, clienteLista] = await Promise.all([
        obtenerProyectoGestion(espacioId, proyectoId, signal, ambito),
        obtenerConfiguracionGestion(espacioId, signal, ambito),
        listarIssuesGestion(espacioId, proyectoId, signal, ambito),
        // Los catálogos mejoran la ficha pero no son imprescindibles: si fallan,
        // el tablero se ve igual y los selectores quedan vacíos.
        listarAsignablesGestion(espacioId, proyectoId, signal, ambito).catch(() => []),
        listarServiciosGestion(signal).catch(() => []),
        buscarClientesGestion("", signal).catch(() => []),
      ]);
      if (!signal?.aborted) {
        setProyecto(p); setConfiguracion(c); setIssues(i.items);
        setMiembros(personas); setServicios(servicioLista); setClientes(clienteLista);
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
      const nuevo = await crearIssueGestion(espacioId, proyectoId, {
        tipo_codigo: tipoCodigo,
        titulo: titulo.trim(),
        descripcion: descripcion.trim() || undefined,
        prioridad,
        padre_issue_id: padreId || undefined,
        campos: valoresPermitidos,
      }, ambito);
      setIssues((actual) => [...actual, nuevo]);
      setDialogo(false); setTitulo(""); setDescripcion(""); setPrioridad("MEDIA"); setPadreId(""); setCamposIssue({});
    } catch (e) { setError(mensajeError(e)); }
    finally { setGuardando(false); }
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
  const tareas = issues.map((issue) => adaptarIssueATarea(issue));

  function abrirCreacion() {
    setError(null); setTipoCodigo(tipos[0]?.codigo ?? "");
    setTitulo(""); setDescripcion(""); setPrioridad("MEDIA"); setPadreId(""); setCamposIssue({});
    setDialogo(true);
  }

  function abrirCreacionSubtarea(padre: IssueGestion) {
    const hijosPermitidos = configuracion?.definicion.jerarquia
      .filter((relacion) => relacion.padre === padre.tipo_codigo)
      .map((relacion) => relacion.hijo) ?? [];
    const tipoHijo = tiposSubtarea.find((tipo) => hijosPermitidos.includes(tipo.codigo));
    if (!tipoHijo) return;
    setError(null); setTipoCodigo(tipoHijo.codigo); setPadreId(padre.id);
    setTitulo(""); setDescripcion(""); setPrioridad("MEDIA"); setCamposIssue({});
    setDialogo(true);
  }

  /** Una subtarea se abre en el panel lateral; cualquier otro issue, en el modal central. */
  const abrirIssue = useCallback((issue: IssueGestion) => {
    if (issue.padre_issue_id) {
      setLateralId(issue.id);
    } else {
      setModalId(issue.id);
      setLateralId(null);
    }
  }, []);

  const actualizarIssue = useCallback((actualizado: IssueGestion) => {
    setIssues((actual) => actual.map((item) => item.id === actualizado.id ? actualizado : item));
  }, []);

  const contextoVentana = useMemo(() => configuracion ? {
    espacioId, proyectoId, ambito, definicion: configuracion.definicion, issues, miembros, servicios, clientes,
    alActualizar: actualizarIssue,
    alConflicto: () => setRevision((r) => r + 1),
    alAbrirIssue: abrirIssue,
    alNuevaSubtarea: abrirCreacionSubtarea,
  } : null, [configuracion, espacioId, proyectoId, ambito, issues, miembros, servicios, clientes, actualizarIssue, abrirIssue]);

  function cerrarFormulario(abierto: boolean) {
    setDialogo(abierto);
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
            nombreElemento="issues"
            claveMemoria={`abril360.gestion.${espacioId}.${proyectoId}.vista`}
            alAbrirTarea={(tarea) => { if (tarea.origen) abrirIssue(tarea.origen); }}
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
          <DialogHeader><DialogTitle>Crear issue</DialogTitle><DialogDescription>Completa la información según los campos definidos para este tipo. Los campos configurables obligatorios deben tener un valor.</DialogDescription></DialogHeader>
          <form className="space-y-4" onSubmit={guardarIssue}>
            <div className="space-y-2"><Label htmlFor="gestion-issue-tipo">Tipo de issue</Label><Desplegable id="gestion-issue-tipo" value={tipoCodigo} onChange={(e) => { setTipoCodigo(e.target.value); setPadreId(""); setCamposIssue({}); }} required>{tipos.map((tipo) => <option key={tipo.codigo} value={tipo.codigo}>{tipo.nombre}</option>)}</Desplegable></div>
            {tipoActual?.es_subtarea ? <div className="space-y-2"><Label htmlFor="gestion-issue-padre">Issue padre</Label><Desplegable id="gestion-issue-padre" value={padreId} onChange={(e) => setPadreId(e.target.value)} required><option value="">Seleccionar issue padre</option>{padresElegibles.map((issue) => <option key={issue.id} value={issue.id}>{issue.clave} · {issue.titulo}</option>)}</Desplegable>{padresElegibles.length === 0 ? <p className="text-sm text-rel-muted">No hay issues compatibles. Primero crea un issue padre permitido por la jerarquía.</p> : null}</div> : null}
            <div className="space-y-2"><Label htmlFor="gestion-issue-titulo">Resumen</Label><Input id="gestion-issue-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={240} required autoFocus /></div>
            <div className="space-y-2"><Label htmlFor="gestion-issue-descripcion">Descripción (opcional)</Label><Textarea id="gestion-issue-descripcion" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} maxLength={12000} /></div>
            <div className="space-y-2"><Label htmlFor="gestion-issue-prioridad">Prioridad</Label><Desplegable id="gestion-issue-prioridad" value={prioridad} onChange={(e) => setPrioridad(e.target.value as IssueGestion["prioridad"])}><option value="BAJA">Baja</option><option value="MEDIA">Media</option><option value="ALTA">Alta</option><option value="CRITICA">Crítica</option></Desplegable></div>
            <CamposIssueForm campos={configuracion?.definicion.campos ?? []} tipoCodigo={tipoCodigo} valores={camposIssue} alCambiar={(codigo, valor) => setCamposIssue((actual) => ({ ...actual, [codigo]: valor }))} />
            <DialogFooter><Button type="button" variant="relOutline" onClick={() => cerrarFormulario(false)}>Cancelar</Button><Button type="submit" variant="rel" disabled={guardando || (Boolean(tipoActual?.es_subtarea) && padresElegibles.length === 0)}>{guardando ? "Guardando…" : "Crear issue"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {contextoVentana ? (
        <>
          <VentanaIssue
            issue={issues.find((i) => i.id === modalId) ?? null}
            disposicion="modal"
            alCerrar={() => { setModalId(null); setLateralId(null); }}
            contexto={contextoVentana}
          />
          <VentanaIssue
            issue={issues.find((i) => i.id === lateralId) ?? null}
            disposicion="lateral"
            alCerrar={() => setLateralId(null)}
            contexto={{
              ...contextoVentana,
              // Desde una subtarea, «Subtarea de…» abre el padre en el modal y cierra el panel.
              alAbrirIssue: (issue) => { if (!issue.padre_issue_id) setLateralId(null); abrirIssue(issue); },
            }}
          />
        </>
      ) : null}
      {!esPersonal ? <MiembrosProyectoDialog abierto={dialogoMiembros} alCambiar={setDialogoMiembros} espacioId={espacioId} proyectoId={proyectoId} /> : null}
    </div>
  );
}
