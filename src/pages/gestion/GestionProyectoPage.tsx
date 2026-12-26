import { MenuOpciones } from "@/shared/ui/MenuOpciones";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, FileUp, Plus, SquareKanban, Users } from "lucide-react";
import { Link, useMatch, useParams } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Aviso } from "@/shared/ui/Aviso";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Panel } from "@/shared/ui/Panel";
import { VistaTareas } from "@/shared/ui/tablero";
import { adaptarIssueATarea, columnasDeGestion, transicionPermitida } from "@/features/gestion/adaptador";
import { FormularioNuevoIssue, type NuevoIssue } from "@/features/gestion/components/FormularioNuevoIssue";
import { ImportarIssues } from "@/features/gestion/components/ImportarIssues";
import { MiembrosProyectoDialog } from "@/features/gestion/components/MiembrosProyectoDialog";
import { BuscarIssues } from "@/features/gestion/components/BuscarIssues";
import { Pestanas } from "@/shared/ui/Pestanas";
import { CompartirProyectoDialog } from "@/features/gestion/components/CompartirProyectoDialog";
import { VentanaIssue } from "@/features/gestion/components/VentanaIssue";
import {
  buscarClientesGestion, crearIssueGestion, listarAsignablesGestion, listarIssuesGestion, obtenerIssueGestion,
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
  // El tablero llega por tandas; `siguiente` dice desde dónde seguir.
  const [siguiente, setSiguiente] = useState<number | null>(null);
  const [cargandoMas, setCargandoMas] = useState(false);
  // Subtareas abiertas en esta sesión: no están en el tablero.
  const [sueltos, setSueltos] = useState<Record<string, IssueGestion>>({});
  const [cambio, setCambio] = useState<{ issue: IssueGestion; nuevo: boolean } | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogo, setDialogo] = useState(false);
  const [dialogoMiembros, setDialogoMiembros] = useState(false);
  const [dialogoImportar, setDialogoImportar] = useState(false);
  const [tipoCodigo, setTipoCodigo] = useState("");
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
  // Por defecto las subtareas viven dentro de su padre; quien quiera las ve en el tablero.
  const [mostrarSubtareas, setMostrarSubtareas] = useState(() => {
    try { return window.localStorage.getItem("abril360.gestion.tablero.subtareas") === "1"; } catch { return false; }
  });
  function cambiarMostrarSubtareas(valor: boolean) {
    setMostrarSubtareas(valor);
    try { window.localStorage.setItem("abril360.gestion.tablero.subtareas", valor ? "1" : "0"); } catch { /* sin almacenamiento */ }
  }

  const cargar = useCallback(async (signal?: AbortSignal) => {
    if (!espacioId || !proyectoId) return;
    setCargando(true); setError(null);
    try {
      const [p, c, i, personas, servicioLista, clienteLista] = await Promise.all([
        obtenerProyectoGestion(espacioId, proyectoId, signal, ambito),
        obtenerConfiguracionGestion(espacioId, signal, ambito),
        listarIssuesGestion(espacioId, proyectoId, signal, ambito, 0, mostrarSubtareas),
        // Los catálogos mejoran la ficha pero no son imprescindibles: si fallan,
        // el tablero se ve igual y los selectores quedan vacíos.
        listarAsignablesGestion(espacioId, proyectoId, signal, ambito).catch(() => []),
        listarServiciosGestion(signal).catch(() => []),
        buscarClientesGestion("", signal).catch(() => []),
      ]);
      if (!signal?.aborted) {
        setProyecto(p); setConfiguracion(c); setIssues(i.items); setSiguiente(i.siguiente);
        setMiembros(personas); setServicios(servicioLista); setClientes(clienteLista);
      }
    } catch (e) {
      if (!signal?.aborted) setError(mensajeError(e));
    } finally {
      if (!signal?.aborted) setCargando(false);
    }
  }, [espacioId, proyectoId, ambito, mostrarSubtareas]);

  useEffect(() => {
    const controller = new AbortController();
    void cargar(controller.signal);
    return () => controller.abort();
  }, [cargar, revision]);

  const soloLectura = proyecto?.mi_rol === "OBSERVADOR";
  const [vistaProyecto, setVistaProyecto] = useState<"trabajo" | "buscar">("trabajo");
  const tipos = useMemo(() => configuracion?.definicion.tipos.filter((tipo) => !tipo.archivado) ?? [], [configuracion]);
  const tiposSubtarea = useMemo(() => tipos.filter((tipo) => tipo.es_subtarea), [tipos]);

  async function crearIssue(datos: NuevoIssue) {
    const nuevo = await crearIssueGestion(espacioId, proyectoId, datos, ambito);
    registrarCreado(nuevo);
    setDialogo(false);
  }

  function esSubtarea(issue: IssueGestion) {
    return tiposSubtarea.some((t) => t.codigo === issue.tipo_codigo);
  }

  function registrarCreado(nuevo: IssueGestion) {
    if (mostrarSubtareas || !esSubtarea(nuevo)) setIssues((actual) => [...actual, nuevo]);
    setCambio({ issue: nuevo, nuevo: true });
    refrescarPadre(nuevo);
  }

  async function cargarMas() {
    if (siguiente === null) return;
    setCargandoMas(true);
    try {
      const pagina = await listarIssuesGestion(espacioId, proyectoId, undefined, ambito, siguiente, mostrarSubtareas);
      setIssues((actual) => {
        const vistos = new Set(actual.map((i) => i.id));
        return [...actual, ...pagina.items.filter((i) => !vistos.has(i.id))];
      });
      setSiguiente(pagina.siguiente);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargandoMas(false);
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
      actualizarIssue(actualizado);
      refrescarPadre(actualizado);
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
    setError(null); setTipoCodigo(tipos.find((t) => !t.es_subtarea)?.codigo ?? tipos[0]?.codigo ?? ""); setPadreId("");
    setDialogo(true);
  }

  function abrirCreacionSubtarea(padre: IssueGestion) {
    const hijosPermitidos = configuracion?.definicion.jerarquia
      .filter((relacion) => relacion.padre === padre.tipo_codigo)
      .map((relacion) => relacion.hijo) ?? [];
    const tipoHijo = tiposSubtarea.find((tipo) => hijosPermitidos.includes(tipo.codigo));
    if (!tipoHijo) return;
    setError(null); setTipoCodigo(tipoHijo.codigo); setPadreId(padre.id);
    setDialogo(true);
  }

  /** Una subtarea se abre en el panel lateral; cualquier otro issue, en el modal central. */
  const abrirIssue = useCallback((issue: IssueGestion) => {
    setSueltos((actual) => ({ ...actual, [issue.id]: issue }));
    if (issue.padre_issue_id) {
      setLateralId(issue.id);
    } else {
      setModalId(issue.id);
      setLateralId(null);
    }
  }, []);

  const actualizarIssue = useCallback((actualizado: IssueGestion) => {
    setIssues((actual) => actual.map((item) => item.id === actualizado.id ? actualizado : item));
    setSueltos((actual) => actual[actualizado.id] ? { ...actual, [actualizado.id]: actualizado } : actual);
    setCambio({ issue: actualizado, nuevo: false });
  }, []);

  /** El avance que muestra la tarjeta del padre lo calcula el servidor. */
  const refrescarPadre = useCallback((hija: IssueGestion) => {
    if (!hija.padre_issue_id) return;
    void obtenerIssueGestion(espacioId, proyectoId, hija.padre_issue_id, ambito)
      .then((padre) => {
        setIssues((actual) => actual.map((i) => i.id === padre.id ? padre : i));
        setSueltos((actual) => actual[padre.id] ? { ...actual, [padre.id]: padre } : actual);
      })
      .catch(() => undefined);
  }, [espacioId, proyectoId, ambito]);

  const actualizarDesdeVentana = useCallback((actualizado: IssueGestion) => {
    actualizarIssue(actualizado);
    refrescarPadre(actualizado);
  }, [actualizarIssue, refrescarPadre]);

  /** El que está en el tablero manda; si no está (subtarea), el que se abrió. */
  const buscarIssue = useCallback(
    (id: string | null) => (id === null ? null : issues.find((i) => i.id === id) ?? sueltos[id] ?? null),
    [issues, sueltos],
  );

  const resolverConflicto = useCallback(() => {
    setRevision((r) => r + 1);
    for (const id of [modalId, lateralId]) {
      if (!id) continue;
      void obtenerIssueGestion(espacioId, proyectoId, id, ambito).then(actualizarIssue).catch(() => undefined);
    }
  }, [modalId, lateralId, espacioId, proyectoId, ambito, actualizarIssue]);

  const contextoVentana = useMemo(() => configuracion ? {
    espacioId, proyectoId, ambito, definicion: configuracion.definicion, issues, miembros, servicios, clientes,
    cambio,
    soloLectura,
    alCreado: registrarCreado,
    alActualizar: actualizarDesdeVentana,
    alConflicto: resolverConflicto,
    alAbrirIssue: abrirIssue,
    alNuevaSubtarea: abrirCreacionSubtarea,
  } : null, [configuracion, espacioId, proyectoId, ambito, issues, miembros, servicios, clientes, cambio, soloLectura, actualizarDesdeVentana, mostrarSubtareas, resolverConflicto, abrirIssue]);

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo={proyecto?.clave || "Proyecto"}
        titulo={proyecto?.nombre || (cargando ? "Cargando proyecto…" : "Proyecto")}
        descripcion={proyecto?.descripcion || (esPersonal
          ? "Organiza tus tareas y sigue su avance en tu espacio personal."
          : "Organiza el trabajo, sus estados y las subtareas del equipo.")}
        icono={SquareKanban}
        accion={<div className="flex flex-wrap gap-2">{!esPersonal || proyecto?.mi_rol === "ADMIN_PROYECTO" ? <Button type="button" variant="relOutline" onClick={() => setDialogoMiembros(true)} disabled={!proyecto}><Users aria-hidden="true" />{esPersonal ? "Compartir" : "Equipo"}</Button> : null}<Button asChild type="button" variant="relOutline"><Link to={esPersonal ? "/gestion/personal" : "/gestion/proyectos"} viewTransition><ArrowLeft aria-hidden="true" />{esPersonal ? "Volver a mi espacio" : "Volver a proyectos"}</Link></Button></div>}
      />

      {soloLectura ? <Aviso tono="info" titulo="Acceso de solo lectura">Puedes consultar el trabajo de este proyecto, pero no crear ni cambiar nada.</Aviso> : null}

      {error ? <Aviso titulo="No se pudo completar la operación" acciones={<Button type="button" size="sm" variant="relOutline" onClick={() => setRevision((r) => r + 1)}>Recargar</Button>}>{error}</Aviso> : null}

      <Pestanas<"trabajo" | "buscar">
        etiqueta="Vistas del proyecto"
        pestanas={[{ id: "trabajo" as const, nombre: "Trabajo" }, { id: "buscar" as const, nombre: "Buscar y reporte" }]}
        valor={vistaProyecto}
        alCambiar={setVistaProyecto}
      >
        {vistaProyecto === "buscar" && configuracion ? (
          <BuscarIssues
            espacioId={espacioId}
            proyectoId={proyectoId}
            ambito={ambito}
            definicion={configuracion.definicion}
            miembros={miembros}
            soloLectura={soloLectura}
            recarga={cambio}
            alAbrir={(id) => { void obtenerIssueGestion(espacioId, proyectoId, id, ambito).then(abrirIssue).catch(() => setError("No pudimos abrir el issue.")); }}
            alCambiar={() => setRevision((r) => r + 1)}
          />
        ) : (
      <Panel
        titulo="Trabajo del proyecto"
        descripcion="Cambia entre lista y tablero. Las transiciones se validan con el flujo del tipo de issue."
        icono={SquareKanban}
        accion={
          <div className="flex flex-wrap gap-2">
            {soloLectura ? null : <>
              <Button type="button" variant="relOutline" onClick={() => setDialogoImportar(true)} disabled={!configuracion || tipos.length === 0}><FileUp aria-hidden="true" />Importar CSV</Button>
              <Button type="button" variant="rel" onClick={abrirCreacion} disabled={!configuracion || tipos.length === 0}><Plus aria-hidden="true" />Nuevo issue</Button>
            </>}
            <MenuOpciones
              etiqueta="Opciones del tablero"
              filtros={[{ id: "subtareas", texto: "Mostrar subtareas en el tablero", marcado: mostrarSubtareas, alCambiar: cambiarMostrarSubtareas }]}
            />
          </div>
        }
      >
        {configuracion && issues.length > 0 ? (
          <VistaTareas
            columnas={columnas}
            tareas={tareas}
            // Sin función de mover, el tablero no ofrece arrastrar: es lo que ve un observador.
            alSolicitarMovimiento={soloLectura ? undefined : moverIssue}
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
            descripcion={soloLectura ? "Cuando haya trabajo en este proyecto, lo verás aquí." : "Crea el primer issue o una subtarea y el equipo podrá seguir su avance aquí."}
            accion={soloLectura ? undefined : <Button type="button" variant="rel" onClick={abrirCreacion} disabled={tipos.length === 0}><Plus aria-hidden="true" />Crear primer issue</Button>}
          />
        ) : null}
        {siguiente !== null ? (
          <Button type="button" variant="relOutline" className="mt-3 w-full" disabled={cargandoMas} onClick={() => void cargarMas()}>
            {cargandoMas ? "Cargando…" : "Cargar más issues"}
          </Button>
        ) : null}
      </Panel>
        )}
      </Pestanas>

      {configuracion ? (
        <FormularioNuevoIssue
          abierto={dialogo}
          alCerrar={() => setDialogo(false)}
          alCrear={crearIssue}
          definicion={configuracion.definicion}
          issues={issues}
          miembros={miembros}
          servicios={servicios}
          clientes={clientes}
          tipoInicial={tipoCodigo}
          padreInicial={padreId}
        />
      ) : null}
      {configuracion ? (
        <ImportarIssues
          abierto={dialogoImportar}
          alCerrar={() => setDialogoImportar(false)}
          alImportar={() => setRevision((r) => r + 1)}
          espacioId={espacioId}
          proyectoId={proyectoId}
          ambito={ambito}
          definicion={configuracion.definicion}
        />
      ) : null}
      {contextoVentana ? (
        <>
          <VentanaIssue
            issue={buscarIssue(modalId)}
            disposicion="modal"
            alCerrar={() => { setModalId(null); setLateralId(null); }}
            contexto={contextoVentana}
          />
          <VentanaIssue
            issue={buscarIssue(lateralId)}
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
      {esPersonal
        ? <CompartirProyectoDialog abierto={dialogoMiembros} alCambiar={setDialogoMiembros} espacioId={espacioId} proyectoId={proyectoId} alActualizar={setMiembros} />
        : <MiembrosProyectoDialog abierto={dialogoMiembros} alCambiar={setDialogoMiembros} espacioId={espacioId} proyectoId={proyectoId} />}
    </div>
  );
}
