import { useEffect, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { FolderKanban, Plus, SquareKanban, Users } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Panel } from "@/shared/ui/Panel";
import { Pill } from "@/shared/ui/Pill";
import { Esqueleto } from "@/shared/ui/Esqueleto";
import { Desplegable } from "@/shared/ui/Desplegable";
import {
  crearEspacioGestionPersonal,
  crearProyectoGestionPersonal,
  listarEspaciosGestionPersonales,
  listarProyectosGestionPersonales,
  listarCompartidosGestion,
} from "@/features/gestion/api";
import type { EspacioGestion, ProyectoCompartidoGestion, ProyectoGestion } from "@/features/gestion/types";

function mensajeError(error: unknown) {
  if (isAxiosError(error) && error.response?.status === 403) {
    return "El acceso personal de Gestión está apagado o tu rol no lo tiene asignado. Pide a un administrador que revise el maestro de roles y la bandera del módulo.";
  }
  return error instanceof Error ? error.message : "No pudimos completar la solicitud.";
}

export default function GestionPersonalPage() {
  const [espacios, setEspacios] = useState<EspacioGestion[]>([]);
  const [espacioId, setEspacioId] = useState("");
  const [proyectos, setProyectos] = useState<ProyectoGestion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [sinEspacioPropio, setSinEspacioPropio] = useState(false);
  const [dialogoEspacio, setDialogoEspacio] = useState(false);
  const [dialogoProyecto, setDialogoProyecto] = useState(false);
  const [nombreEspacio, setNombreEspacio] = useState("");
  const [claveProyecto, setClaveProyecto] = useState("");
  const [nombreProyecto, setNombreProyecto] = useState("");
  const [descripcionProyecto, setDescripcionProyecto] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setCargando(true);
    setError(null);
    listarEspaciosGestionPersonales(controller.signal)
      .then((pagina) => {
        setEspacios(pagina.items);
        setEspacioId((actual) => pagina.items.some((item) => item.id === actual) ? actual : pagina.items[0]?.id ?? "");
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setSinEspacioPropio(isAxiosError(e) && e.response?.status === 403);
        setError(mensajeError(e));
      })
      .finally(() => { if (!controller.signal.aborted) setCargando(false); });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    if (!espacioId) { setProyectos([]); return; }
    const controller = new AbortController();
    listarProyectosGestionPersonales(espacioId, controller.signal)
      .then((pagina) => setProyectos(pagina.items))
      .catch((e: unknown) => { if (!controller.signal.aborted) setError(mensajeError(e)); });
    return () => controller.abort();
  }, [espacioId]);

  async function guardarEspacio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setGuardando(true); setError(null);
    try {
      const nuevo = await crearEspacioGestionPersonal(nombreEspacio.trim());
      setEspacios((actual) => [...actual, nuevo]); setEspacioId(nuevo.id);
      setNombreEspacio(""); setDialogoEspacio(false);
    } catch (e) { setError(mensajeError(e)); }
    finally { setGuardando(false); }
  }

  async function guardarProyecto(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!espacioId) return;
    setGuardando(true); setError(null);
    try {
      const nuevo = await crearProyectoGestionPersonal(espacioId, {
        clave: claveProyecto.trim().toUpperCase(), nombre: nombreProyecto.trim(),
        descripcion: descripcionProyecto.trim() || null,
      });
      setProyectos((actual) => [nuevo, ...actual]);
      setClaveProyecto(""); setNombreProyecto(""); setDescripcionProyecto(""); setDialogoProyecto(false);
    } catch (e) { setError(mensajeError(e)); }
    finally { setGuardando(false); }
  }

  const [compartidos, setCompartidos] = useState<ProyectoCompartidoGestion[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    listarCompartidosGestion(controller.signal)
      .then((items) => setCompartidos(items))
      .catch(() => { if (!controller.signal.aborted) setCompartidos([]); });
    return () => controller.abort();
  }, [revision]);
  // Quien solo entra por invitación no tiene espacio propio: no es un error.
  const soloInvitado = sinEspacioPropio && compartidos.length > 0;

  const espacioActual = espacios.find((item) => item.id === espacioId);

  return <div className="space-y-5">
    <PageHeader antetitulo="Gestión · Plataforma" titulo="Mi espacio de trabajo" descripcion="Organiza proyectos propios en un ámbito personal, separado de las empresas y sus módulos." icono={FolderKanban} accion={soloInvitado ? undefined : <Button variant="rel" className="w-full sm:w-auto" onClick={() => setDialogoEspacio(true)}><Plus aria-hidden="true" />Nuevo espacio</Button>} />
    {error && !soloInvitado && <Aviso titulo="No pudimos completar la solicitud" acciones={<Button type="button" size="sm" variant="relOutline" onClick={() => setRevision((actual) => actual + 1)}>Reintentar</Button>}>{error}</Aviso>}
    {compartidos.length ? <Panel titulo="Compartidos conmigo" descripcion="Proyectos de otras personas en los que participas." icono={Users}>
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{compartidos.map((proyecto) => (
        <li key={proyecto.id}>
          <Link to={`/gestion/personal/espacios/${proyecto.espacio_id}/proyectos/${proyecto.id}`} viewTransition aria-label={`Abrir proyecto ${proyecto.nombre}`} className="block rounded-rel-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rel-primary focus-visible:ring-offset-2">
            <Caja papel="caja" aire="normal" viva className="h-full">
              <div className="flex items-start justify-between gap-3"><span className="font-mono text-xs font-semibold text-rel-accent-ink">{proyecto.clave}</span><Pill tono="neutro">{proyecto.mi_rol === "OBSERVADOR" ? "Solo lectura" : "Miembro"}</Pill></div>
              <h3 className="mt-3 font-rel-heading font-bold">{proyecto.nombre}</h3>
              <p className="mt-1 text-sm text-rel-muted">De {proyecto.propietario_nombre} · {proyecto.espacio_nombre}</p>
            </Caja>
          </Link>
        </li>
      ))}</ul>
    </Panel> : null}
    {soloInvitado ? null : <>
    <Panel titulo="Espacio personal" descripcion="Tus espacios. Los demás solo ven los proyectos que compartas." icono={FolderKanban}>
      {cargando ? <Esqueleto className="h-11 w-full sm:max-w-md" /> : espacios.length ? <div className="flex flex-col gap-3 sm:flex-row sm:items-center"><Desplegable aria-label="Seleccionar espacio personal" value={espacioId} onChange={(evento) => { setError(null); setEspacioId(evento.target.value); }} className="w-full sm:max-w-md">{espacios.map((espacio) => <option key={espacio.id} value={espacio.id}>{espacio.nombre}</option>)}</Desplegable><span className="text-sm text-rel-muted">{espacios.length} espacio{espacios.length === 1 ? "" : "s"}</span></div> : !error && <EstadoVacio escena="ninguna" titulo="Todavía no tienes un espacio personal" descripcion="Crea uno para organizar tus propios proyectos sin vincularlos a una empresa." accion={<Button variant="rel" onClick={() => setDialogoEspacio(true)}><Plus aria-hidden="true" />Crear espacio</Button>} />}
    </Panel>
    <Panel titulo={espacioActual ? `Proyectos · ${espacioActual.nombre}` : "Proyectos personales"} descripcion="Las claves que defines aquí se mantienen únicas dentro de este espacio." icono={SquareKanban} accion={<Button variant="relOutline" disabled={!espacioId} onClick={() => setDialogoProyecto(true)}><Plus aria-hidden="true" />Nuevo proyecto</Button>}>
      {proyectos.length ? <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{proyectos.map((proyecto) => <li key={proyecto.id}><Link to={`/gestion/personal/espacios/${espacioId}/proyectos/${proyecto.id}`} viewTransition aria-label={`Abrir proyecto ${proyecto.nombre}`} className="block rounded-rel-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rel-primary focus-visible:ring-offset-2"><Caja papel="caja" aire="normal" viva className="h-full"><div className="flex items-start justify-between gap-3"><span className="grid h-10 w-10 place-items-center rounded-rel-control bg-rel-accent-subtle text-rel-primary"><SquareKanban aria-hidden="true" /></span><span className="font-mono text-xs font-semibold text-rel-accent-ink">{proyecto.clave}</span></div><h3 className="mt-4 font-rel-heading font-bold">{proyecto.nombre}</h3><p className="mt-1 text-sm text-rel-muted">{proyecto.descripcion || "Sin descripción"}</p></Caja></Link></li>)}</ul> : espacioId && <EstadoVacio escena="ninguna" titulo="Este espacio aún no tiene proyectos" descripcion="Crea un proyecto para empezar a organizar tu trabajo." accion={<Button variant="rel" onClick={() => setDialogoProyecto(true)}><Plus aria-hidden="true" />Crear proyecto</Button>} />}
    </Panel>
    </>}
    <Dialog open={dialogoEspacio} onOpenChange={setDialogoEspacio}><DialogContent><DialogHeader><DialogTitle>Nuevo espacio personal</DialogTitle><DialogDescription>Este espacio es tuyo. Podrás compartir sus proyectos uno a uno.</DialogDescription></DialogHeader><form className="space-y-4" onSubmit={guardarEspacio}><div className="space-y-2"><Label htmlFor="gestion-personal-espacio">Nombre</Label><Input id="gestion-personal-espacio" value={nombreEspacio} onChange={(e) => setNombreEspacio(e.target.value)} maxLength={160} required autoFocus /></div><DialogFooter><Button type="button" variant="relOutline" onClick={() => setDialogoEspacio(false)}>Cancelar</Button><Button type="submit" variant="rel" disabled={guardando}>{guardando ? "Guardando…" : "Crear espacio"}</Button></DialogFooter></form></DialogContent></Dialog>
    <Dialog open={dialogoProyecto} onOpenChange={setDialogoProyecto}><DialogContent><DialogHeader><DialogTitle>Nuevo proyecto personal</DialogTitle><DialogDescription>La clave corta identifica el proyecto, por ejemplo PER-12.</DialogDescription></DialogHeader><form className="space-y-4" onSubmit={guardarProyecto}><div className="space-y-2"><Label htmlFor="gestion-personal-clave">Clave corta</Label><Input id="gestion-personal-clave" value={claveProyecto} onChange={(e) => setClaveProyecto(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} minLength={2} maxLength={10} pattern="[A-Z][A-Z0-9]{1,9}" required autoFocus /></div><div className="space-y-2"><Label htmlFor="gestion-personal-nombre">Nombre</Label><Input id="gestion-personal-nombre" value={nombreProyecto} onChange={(e) => setNombreProyecto(e.target.value)} maxLength={160} required /></div><div className="space-y-2"><Label htmlFor="gestion-personal-descripcion">Descripción (opcional)</Label><Textarea id="gestion-personal-descripcion" value={descripcionProyecto} onChange={(e) => setDescripcionProyecto(e.target.value)} maxLength={4000} /></div><DialogFooter><Button type="button" variant="relOutline" onClick={() => setDialogoProyecto(false)}>Cancelar</Button><Button type="submit" variant="rel" disabled={guardando || !espacioId}>{guardando ? "Guardando…" : "Crear proyecto"}</Button></DialogFooter></form></DialogContent></Dialog>
  </div>;
}
