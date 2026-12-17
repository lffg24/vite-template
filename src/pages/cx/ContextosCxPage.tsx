import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { DialogoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import { Link } from "react-router-dom";
import { Building2, Link2, Pencil, Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Aviso } from "@/shared/ui/Aviso";
import { Pill } from "@/shared/ui/Pill";
import { CeldaPrincipal, TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import { useToast } from "@/hooks/use-toast";
import {
  cambiarEstadoContexto, crearSede, crearServicio, desvincularServicio,
  editarSede, editarServicio, listarContextos, listarServiciosDeSede, vincularServicio,
} from "@/services/cxContextosService";
import type { SedeCx, ServicioCx, ServicioDeSede, TipoContexto } from "@/types/cxContextos";
import ServicioAreasSheet from "./ServicioAreasSheet";
import { Desplegable } from "@/shared/ui/Desplegable";
import CamposAreasServicioCx, { type AsignacionAreasCx } from "./CamposAreasServicioCx";
import { guardarAreasServicioCx, obtenerAreasServicioCx } from "@/services/cxAreasService";
import type { AreaCx } from "@/types/cxAreas";

type Fila = SedeCx | ServicioCx;
type Formulario = { codigo: string; nombre: string; detalle: string };
const VACIO: Formulario = { codigo: "", nombre: "", detalle: "" };

/**
 * Columnas del catalogo de sedes o servicios.
 *
 * Depende de `tipo` porque la tercera columna no es la misma: una sede tiene
 * zona horaria. El servicio conserva su clasificación histórica en el contrato,
 * pero su responsabilidad se administra mediante el catálogo de áreas.
 * es UNA funcion con un parametro y no dos tablas parecidas.
 *
 * De paso arregla algo que estaba: el estado decia "Activa" en la tarjeta y
 * "Activo" en la tabla para la misma fila.
 */
function columnasContexto(
  esSede: boolean,
  editar: (fila: SedeCx | ServicioCx) => void,
  cambiarEstado: (fila: SedeCx | ServicioCx) => void,
  verVinculos: (fila: SedeCx) => void,
  verAreas: (fila: ServicioCx) => void,
): ColumnaTabla<SedeCx | ServicioCx>[] {
  return [
    { clave: "codigo", titulo: "C\u00f3digo", celda: (f) => f.codigo, valor: (f) => f.codigo },
    {
      clave: "nombre",
      titulo: "Nombre",
      movil: "titular",
      celda: (f) => <CeldaPrincipal titulo={f.nombre} alAbrir={() => editar(f)} />,
      valor: (f) => f.nombre,
    },
    ...(esSede ? [{
      clave: "contexto",
      titulo: "Zona horaria",
      celda: (f: Fila) => (f as SedeCx).zona_horaria,
      valor: (f: Fila) => (f as SedeCx).zona_horaria,
    }] : []),
    {
      clave: "estado",
      titulo: "Estado",
      celda: (f) => <Pill tono={f.activo ? "exito" : "neutro"}>{f.activo ? "Activo" : "Inactivo"}</Pill>,
      valor: (f) => (f.activo ? "Activo" : "Inactivo"),
    },
    {
      clave: "acciones",
      titulo: "Acciones",
      soloAcciones: true,
      alineacion: "derecha",
      celda: (f) => (
        <Acciones
          fila={f}
          esSede={esSede}
          editar={editar}
          estado={cambiarEstado}
          vinculos={verVinculos}
          areas={verAreas}
        />
      ),
    },
  ];
}

export default function ContextosCxPage() {
  const { toast } = useToast();
  const [tipo, setTipo] = useState<TipoContexto>("sedes");
  const [busqueda, setBusqueda] = useState("");
  const [consulta, setConsulta] = useState("");
  const [estado, setEstado] = useState<"activos" | "inactivos" | "todos">("activos");
  const [filas, setFilas] = useState<Fila[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [siguiente, setSiguiente] = useState<string | null>(null);
  const [historial, setHistorial] = useState<(string | null)[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [edicion, setEdicion] = useState<Fila | "nuevo" | null>(null);
  const [formulario, setFormulario] = useState<Formulario>(VACIO);
  const [errorFormulario, setErrorFormulario] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [aCambiar, setACambiar] = useState<Fila | null>(null);
  const [sedeVinculos, setSedeVinculos] = useState<SedeCx | null>(null);
  const [servicioAreas, setServicioAreas] = useState<ServicioCx | null>(null);
  const [areasFormulario, setAreasFormulario] = useState<AsignacionAreasCx | null>(null);
  const [areasIniciales, setAreasIniciales] = useState<AreaCx[]>([]);
  const [cargandoAreas, setCargandoAreas] = useState(false);
  const [errorAreas, setErrorAreas] = useState("");
  const [areasCambiadas, setAreasCambiadas] = useState(false);
  const [altaAreaAbierta, setAltaAreaAbierta] = useState(false);
  const [revisionAreas, setRevisionAreas] = useState(0);
  const asignacionPendiente = useRef<{ id: string; valor: AsignacionAreasCx } | null>(null);

  useEffect(() => {
    if (edicion && edicion !== "nuevo" && asignacionPendiente.current?.id === edicion.id) {
      setAreasFormulario(asignacionPendiente.current.valor);
      setAreasCambiadas(true); setCargandoAreas(false);
      return;
    }
    setAreasIniciales([]); setAreasCambiadas(false); setErrorAreas(""); setAltaAreaAbierta(false);
    setAreasFormulario(null); setCargandoAreas(false);
    if (!edicion || tipo !== "servicios") return;
    if (edicion === "nuevo") {
      setAreasFormulario({ principal_area_id: null, colaboradora_area_ids: [] });
      return;
    }
    let vigente = true;
    setCargandoAreas(true);
    obtenerAreasServicioCx(edicion.id).then(a => {
      if (!vigente) return;
      setAreasFormulario({ principal_area_id: a.principal_area_id, colaboradora_area_ids: a.colaboradora_area_ids });
      setAreasIniciales(a.items.map(item => ({ id: item.area_id, nombre: item.nombre, activo: true, descripcion: null })));
    }).catch((e: Error) => { if (vigente) setErrorAreas(e.message); })
      .finally(() => { if (vigente) setCargandoAreas(false); });
    return () => { vigente = false; };
  }, [edicion, tipo, revisionAreas]);

  const recargar = useCallback(() => setRevision((n) => n + 1), []);
  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError("");
    listarContextos<Fila>(tipo, {
      buscar: consulta, activo: estado === "todos" ? null : estado === "activos", cursor, limite: 20,
    }).then((pagina) => {
      if (!vigente) return;
      setFilas(pagina.items);
      setSiguiente(pagina.siguiente_cursor);
    }).catch((e: Error) => { if (vigente) setError(e.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [tipo, consulta, estado, cursor, revision]);

  function reiniciarPagina() { setCursor(null); setHistorial([]); }
  function abrirFormulario(fila: Fila | "nuevo") {
    asignacionPendiente.current = null;
    setEdicion(fila);
    setErrorFormulario("");
    setFormulario(fila === "nuevo" ? VACIO : {
      codigo: fila.codigo, nombre: fila.nombre,
      detalle: tipo === "sedes" ? (fila as SedeCx).zona_horaria : (fila as ServicioCx).sector || "",
    });
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault();
    if (guardando || altaAreaAbierta || cargandoAreas) return;
    if (!formulario.codigo.trim() || !formulario.nombre.trim() || (tipo === "sedes" && !formulario.detalle.trim())) {
      setErrorFormulario("Completa los campos obligatorios.");
      return;
    }
    setGuardando(true);
    setErrorFormulario("");
    try {
      const nombre = formulario.nombre.trim();
      if (tipo === "sedes") {
        const datos = { nombre, zona_horaria: formulario.detalle.trim() };
        if (edicion === "nuevo") await crearSede({ ...datos, codigo: formulario.codigo.trim() });
        else if (edicion) await editarSede(edicion.id, datos);
      } else {
        // La etiqueta histórica no se borra ni se transforma en un área.
        const datos = { nombre, sector: edicion !== "nuevo" && edicion ? (edicion as ServicioCx).sector : null };
        const servicio = edicion === "nuevo"
          ? await crearServicio({ ...datos, codigo: formulario.codigo.trim() })
          : edicion ? await editarServicio(edicion.id, datos) : null;
        if (servicio && areasCambiadas && areasFormulario) {
          try { await guardarAreasServicioCx(servicio.id, areasFormulario); }
          catch (e) {
            // Son dos operaciones existentes. Si la segunda falla, conservamos
            // el ID creado para que reintentar no cree otro servicio.
            asignacionPendiente.current = { id: servicio.id, valor: areasFormulario };
            setEdicion(servicio);
            setErrorFormulario(`El servicio quedó guardado, pero no pudimos asignar las áreas: ${(e as Error).message}`);
            recargar();
            return;
          }
        }
      }
      setEdicion(null);
      recargar();
      toast({ title: edicion === "nuevo" ? "Registro creado" : "Cambios guardados" });
    } catch (e) { setErrorFormulario((e as Error).message); }
    finally { setGuardando(false); }
  }

  async function cambiarEstado() {
    if (!aCambiar) return;
    setGuardando(true);
    try {
      await cambiarEstadoContexto(tipo, aCambiar.id, !aCambiar.activo);
      setACambiar(null);
      recargar();
      toast({ title: "Estado actualizado" });
    } catch (e) { setError((e as Error).message); setACambiar(null); }
    finally { setGuardando(false); }
  }

  const etiqueta = tipo === "sedes" ? "sede" : "servicio";
  return <div className="space-y-6">
    <PageHeader antetitulo="Experiencia del cliente" titulo="Sedes y servicios" icono={Building2}
      descripcion="Organiza dónde se presta el servicio y qué experiencias se pueden calificar."
      accion={<Button variant="rel" className="w-full sm:w-auto" onClick={() => abrirFormulario("nuevo")}><Plus aria-hidden="true" /> Nuevo {etiqueta}</Button>} />

    <nav aria-label="Configuración CX" className="mb-5 flex flex-wrap gap-2">
      <Button asChild variant="relOutline"><Link viewTransition to="/cx/configuracion/puntos">Puntos de contacto</Link></Button>
      <Button asChild variant="relOutline"><Link viewTransition to="/cx/configuracion/factores">Factores</Link></Button>
      <Button asChild variant="relOutline"><Link viewTransition to="/cx/configuracion/areas">Áreas</Link></Button>
    </nav>
    {error ? <Aviso titulo={`No pudimos cargar ${tipo === "sedes" ? "las sedes" : "los servicios"}`} acciones={<Button type="button" variant="relOutline" size="sm" onClick={recargar}>Reintentar</Button>}>{error}</Aviso> : null}
    <TablaDatos
      filas={error ? [] : filas}
      columnas={columnasContexto(tipo === "sedes", abrirFormulario, setACambiar, setSedeVinculos, setServicioAreas)}
      claveFila={(f) => String(f.id)}
      etiquetaTabla={`Cat\u00e1logo de ${tipo}`}
      etiquetaElemento={tipo}
      cargando={cargando}
      vacio={`No hay ${tipo} para este filtro.`}
      escenaVacio="settingsParameters"
      cabecera={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tipo de catálogo">
            {(["sedes", "servicios"] as const).map((opcion) => <Button key={opcion} type="button"
              variant={tipo === opcion ? "rel" : "relOutline"} aria-pressed={tipo === opcion}
              onClick={() => { setTipo(opcion); reiniciarPagina(); }}>
              {opcion === "sedes" ? "Sedes" : "Servicios"}</Button>)}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <form onSubmit={(e) => { e.preventDefault(); setConsulta(busqueda.trim()); reiniciarPagina(); }} className="flex min-w-0 flex-1 gap-2">
              <div className="min-w-0 flex-1"><Label htmlFor="buscar-contexto">Buscar por código o nombre</Label>
                <Input id="buscar-contexto" type="search" value={busqueda} maxLength={80} onChange={(e) => setBusqueda(e.target.value)} /></div>
              <Button type="submit" variant="relOutline" className="self-end" aria-label="Buscar"><Search aria-hidden="true" /></Button>
            </form>
            <div><Label htmlFor="estado-contexto">Estado</Label>
              <Desplegable id="estado-contexto" value={estado} onChange={(e) => { setEstado(e.target.value as typeof estado); reiniciarPagina(); }}
                className="sm:w-40">
                <option value="activos">Activos</option><option value="inactivos">Inactivos</option><option value="todos">Todos</option>
              </Desplegable></div>
          </div>
        </div>
      }
      control={{
        modo: "cursor",
        pagina: historial.length + 1,
        hayAnterior: historial.length > 0,
        haySiguiente: Boolean(siguiente),
        onAnterior: () => { setCursor(historial[historial.length - 1]); setHistorial((h) => h.slice(0, -1)); },
        onSiguiente: () => { setHistorial((h) => [...h, cursor]); setCursor(siguiente); },
      }}
    />

    <Sheet open={edicion !== null} onOpenChange={(v) => { if (!v && !guardando && !altaAreaAbierta) setEdicion(null); }}>
      <SheetContent className="rel-scope w-full overflow-y-auto bg-rel-surface font-rel-body sm:max-w-lg"><SheetHeader>
        <SheetTitle className="font-rel-heading text-rel-dark">{edicion === "nuevo" ? "Nuevo" : "Editar"} {etiqueta}</SheetTitle>
        <SheetDescription>El código identifica el registro y no cambia después de crearlo.</SheetDescription>
      </SheetHeader><form onSubmit={guardar} className="mt-6 space-y-5" noValidate>
        <div><Label htmlFor="cx-codigo">Código *</Label><Input id="cx-codigo" value={formulario.codigo} disabled={edicion !== "nuevo" || guardando} maxLength={32} onChange={(e) => setFormulario({ ...formulario, codigo: e.target.value })} /></div>
        <div><Label htmlFor="cx-nombre">Nombre *</Label><Input id="cx-nombre" value={formulario.nombre} disabled={guardando} maxLength={160} onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })} /></div>
        {tipo === "sedes" ? <div><Label htmlFor="cx-detalle">Zona horaria *</Label><Input id="cx-detalle" value={formulario.detalle} disabled={guardando} maxLength={64} placeholder="America/Bogota" onChange={(e) => setFormulario({ ...formulario, detalle: e.target.value })} /></div> : <>
          {cargandoAreas ? <p role="status" className="text-sm text-rel-muted">Cargando responsabilidad del servicio…</p> : null}
          {errorAreas ? <Aviso titulo="No pudimos cargar la responsabilidad" acciones={<Button type="button" variant="relOutline" size="sm" onClick={() => setRevisionAreas(n => n + 1)}>Reintentar áreas</Button>}>{errorAreas} Puedes guardar el nombre sin modificar las áreas actuales.</Aviso> : null}
          {areasFormulario ? <CamposAreasServicioCx id="cx-area-responsable"
            valor={areasFormulario} alCambiar={a => { setAreasFormulario(a); setAreasCambiadas(true); }} iniciales={areasIniciales}
            deshabilitado={guardando} alOcuparse={setAltaAreaAbierta} /> : null}
        </>}
        {errorFormulario ? <p role="alert" className="text-sm text-rel-danger">{errorFormulario}</p> : null}
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="relOutline" disabled={guardando || altaAreaAbierta} onClick={() => setEdicion(null)}>Cancelar</Button><Button type="submit" variant="rel" disabled={guardando || altaAreaAbierta || cargandoAreas || Boolean(areasFormulario && areasFormulario.colaboradora_area_ids.length + Number(areasFormulario.principal_area_id !== null) > 50)}>{guardando ? "Guardando…" : "Guardar"}</Button></div>
      </form></SheetContent>
    </Sheet>

    <DialogoConfirmacion
      abierto={aCambiar !== null}
      alCerrar={() => setACambiar(null)}
      tono={aCambiar?.activo ? "peligro" : "neutro"}
      titulo={`${aCambiar?.activo ? "Desactivar" : "Activar"} ${etiqueta}`}
      descripcion={aCambiar?.activo ? "Dejará de estar disponible para nuevas calificaciones. Sus registros históricos se conservan." : "Volverá a estar disponible para nuevas calificaciones."}
      etiquetaOcupado="Actualizando…"
      ocupado={guardando}
      alConfirmar={() => void cambiarEstado()}
    />

    <VinculosSheet sede={sedeVinculos} cerrar={() => setSedeVinculos(null)} />
    <ServicioAreasSheet servicio={servicioAreas} cerrar={() => setServicioAreas(null)} />
  </div>;
}

function Acciones({ fila, esSede, editar, estado, vinculos, areas }: { fila: Fila; esSede: boolean; editar: (fila: Fila) => void; estado: (fila: Fila) => void; vinculos: (sede: SedeCx) => void; areas: (servicio: ServicioCx) => void }) {
  return <div className="mt-3 flex flex-wrap gap-2 md:mt-0">
    <Button type="button" size="sm" variant="relOutline" onClick={() => editar(fila)}><Pencil aria-hidden="true" /> Editar</Button>
    {esSede && fila.activo ? <Button type="button" size="sm" variant="relOutline" onClick={() => vinculos(fila as SedeCx)}><Link2 aria-hidden="true" /> Servicios</Button> : null}
    {!esSede && fila.activo ? <Button type="button" size="sm" variant="relOutline" onClick={() => areas(fila as ServicioCx)}>Áreas</Button> : null}
    <Button type="button" size="sm" variant="relGhost" onClick={() => estado(fila)}>{fila.activo ? "Desactivar" : "Activar"}</Button>
  </div>;
}

function VinculosSheet({ sede, cerrar }: { sede: SedeCx | null; cerrar: () => void }) {
  const [vinculados, setVinculados] = useState<ServicioDeSede[]>([]);
  const [disponibles, setDisponibles] = useState<ServicioCx[]>([]);
  const [buscar, setBuscar] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!sede) return;
    let vigente = true;
    setCargando(true);
    Promise.all([listarServiciosDeSede(sede.id), listarContextos<ServicioCx>("servicios", { buscar, activo: true, limite: 50 })])
      .then(([relaciones, pagina]) => { if (vigente) { setVinculados(relaciones); setDisponibles(pagina.items); setError(""); } })
      .catch((e: Error) => { if (vigente) setError(e.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [sede, buscar, revision]);
  async function alternar(servicioId: string, vinculado: boolean) {
    if (!sede) return;
    setOcupado(servicioId);
    try {
      if (vinculado) await desvincularServicio(sede.id, servicioId);
      else await vincularServicio(sede.id, servicioId);
      setRevision((n) => n + 1);
    } catch (e) { setError((e as Error).message); }
    finally { setOcupado(null); }
  }
  return <Sheet open={sede !== null} onOpenChange={(v) => { if (!v && !ocupado) cerrar(); }}><SheetContent className="rel-scope w-full overflow-y-auto bg-rel-surface font-rel-body sm:max-w-lg">
    <SheetHeader><SheetTitle>Servicios de {sede?.nombre}</SheetTitle><SheetDescription>Vincula los servicios que se ofrecen en esta sede. Las relaciones anteriores quedan en el historial.</SheetDescription></SheetHeader>
    <div className="mt-6 space-y-4">
      <section aria-labelledby="servicios-vinculados"><h3 id="servicios-vinculados" className="font-semibold text-rel-dark">Vinculados ({vinculados.length})</h3>
        {!cargando && vinculados.length === 0 ? <p className="mt-2 text-sm text-rel-muted">Esta sede aún no tiene servicios vinculados.</p> : null}
        <ul className="mt-2 space-y-2">{vinculados.map((v) => <li key={v.id} className="flex items-center justify-between gap-2 rounded-rel-card border border-rel-border p-3">
          <span className="min-w-0"><strong className="block wrap-break-word">{v.nombre}</strong><span className="text-sm text-rel-muted">{v.codigo}</span></span>
          <Button type="button" variant="relOutline" size="sm" disabled={ocupado !== null} onClick={() => alternar(v.servicio_id, true)}>{ocupado === v.servicio_id ? "Guardando…" : "Desvincular"}</Button>
        </li>)}</ul>
      </section>
      <div><Label htmlFor="cx-buscar-servicio">Buscar servicio activo para vincular</Label><Input id="cx-buscar-servicio" type="search" value={buscar} maxLength={80} onChange={(e) => setBuscar(e.target.value)} /></div>
      {error ? <p role="alert" className="text-sm text-rel-danger">{error}</p> : null}
      {cargando ? <p role="status" className="text-rel-muted">Cargando servicios…</p> : null}
      {!cargando && disponibles.length === 0 ? <p className="text-rel-muted">No hay servicios activos para esta búsqueda.</p> : null}
      {!cargando ? <ul className="space-y-2">{disponibles.filter((s) => !vinculados.some((v) => v.servicio_id === s.id)).map((servicio) => <li key={servicio.id} className="flex items-center justify-between gap-2 rounded-rel-card border border-rel-border p-3">
        <span className="min-w-0"><strong className="block wrap-break-word">{servicio.nombre}</strong><span className="text-sm text-rel-muted">{servicio.codigo}</span></span>
        <Button type="button" variant="rel" size="sm" disabled={ocupado !== null} onClick={() => alternar(servicio.id, false)}>{ocupado === servicio.id ? "Guardando…" : "Vincular"}</Button>
      </li>)}</ul> : null}
    </div>
  </SheetContent></Sheet>;
}
