import { useEffect, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { ArrowRight, FolderKanban, Plus, Settings2, SquareKanban } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Aviso } from "@/shared/ui/Aviso";
import { Desplegable } from "@/shared/ui/Desplegable";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { Caja } from "@/shared/ui/Caja";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Panel } from "@/shared/ui/Panel";
import { Esqueleto } from "@/shared/ui/Esqueleto";
import { ConfiguracionEspacioDialog } from "@/features/gestion/components/ConfiguracionEspacioDialog";
import { crearEspacioGestion, crearProyectoGestion, listarEspaciosGestion, listarProyectosGestion } from "@/features/gestion/api";
import type { EspacioGestion, ProyectoGestion } from "@/features/gestion/types";

function mensajeError(error: unknown) {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (error.response?.status === 403) return "Tu usuario no tiene permiso para esta acción o el módulo no está habilitado para la empresa.";
    return "No pudimos completar la solicitud. Inténtalo de nuevo.";
  }
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

export default function GestionProyectosPage() {
  const [espacios, setEspacios] = useState<EspacioGestion[]>([]);
  const [espacioId, setEspacioId] = useState("");
  const [proyectos, setProyectos] = useState<ProyectoGestion[]>([]);
  const [cargandoEspacios, setCargandoEspacios] = useState(true);
  const [cargandoProyectos, setCargandoProyectos] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dialogoEspacio, setDialogoEspacio] = useState(false);
  const [dialogoProyecto, setDialogoProyecto] = useState(false);
  const [dialogoConfiguracion, setDialogoConfiguracion] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [nombreEspacio, setNombreEspacio] = useState("");
  const [claveProyecto, setClaveProyecto] = useState("");
  const [nombreProyecto, setNombreProyecto] = useState("");
  const [descripcionProyecto, setDescripcionProyecto] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setCargandoEspacios(true);
    setError(null);
    listarEspaciosGestion(controller.signal)
      .then((pagina) => {
        setEspacios(pagina.items);
        setEspacioId((actual) => pagina.items.some((item) => item.id === actual) ? actual : pagina.items[0]?.id ?? "");
      })
      .catch((e: unknown) => { if (!controller.signal.aborted) setError(mensajeError(e)); })
      .finally(() => { if (!controller.signal.aborted) setCargandoEspacios(false); });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    if (!espacioId) { setProyectos([]); return; }
    const controller = new AbortController();
    setProyectos([]);
    setError(null);
    setCargandoProyectos(true);
    listarProyectosGestion(espacioId, controller.signal)
      .then((pagina) => setProyectos(pagina.items))
      .catch((e: unknown) => { if (!controller.signal.aborted) setError(mensajeError(e)); })
      .finally(() => { if (!controller.signal.aborted) setCargandoProyectos(false); });
    return () => controller.abort();
  }, [espacioId]);

  async function guardarEspacio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setGuardando(true); setError(null);
    try {
      const nuevo = await crearEspacioGestion(nombreEspacio.trim());
      setDialogoEspacio(false); setNombreEspacio("");
      setEspacios((actual) => [...actual, nuevo]); setEspacioId(nuevo.id);
    } catch (e) { setError(mensajeError(e)); }
    finally { setGuardando(false); }
  }

  async function guardarProyecto(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!espacioId) return;
    setGuardando(true); setError(null);
    try {
      const nuevo = await crearProyectoGestion(espacioId, {
        clave: claveProyecto.trim().toUpperCase(), nombre: nombreProyecto.trim(),
        descripcion: descripcionProyecto.trim() || null,
      });
      setProyectos((actual) => [nuevo, ...actual]);
      setDialogoProyecto(false); setClaveProyecto(""); setNombreProyecto(""); setDescripcionProyecto("");
    } catch (e) { setError(mensajeError(e)); }
    finally { setGuardando(false); }
  }

  const espacioActual = espacios.find((item) => item.id === espacioId);

  return (
    <div className="space-y-5">
      <PageHeader ambiente="puntos"
        antetitulo="Gestión de proyectos"
        titulo="Proyectos y tareas"
        descripcion="Organiza el trabajo del equipo con proyectos, flujos y seguimiento claro."
        icono={FolderKanban}
        accion={<div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Button type="button" variant="relOutline" onClick={() => setDialogoEspacio(true)}><Plus aria-hidden="true" />Nuevo espacio</Button>
          <Button type="button" variant="rel" disabled={!espacioId} onClick={() => setDialogoProyecto(true)}><Plus aria-hidden="true" />Nuevo proyecto</Button>
        </div>}
      />

      {error ? <Aviso titulo="No pudimos completar la solicitud" acciones={<Button type="button" size="sm" variant="relOutline" onClick={() => setRevision((r) => r + 1)}>Reintentar</Button>}>{error}</Aviso> : null}

      <Panel titulo="Espacio de trabajo" descripcion="Tus proyectos se agrupan por espacio y mantienen su propio esquema de trabajo." icono={FolderKanban} accion={<Button type="button" variant="relOutline" disabled={!espacioId} onClick={() => setDialogoConfiguracion(true)}><Settings2 aria-hidden="true" />Configurar espacio</Button>}>
        {cargandoEspacios ? <Esqueleto className="h-11 w-full sm:max-w-md" /> : espacios.length > 0 ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Desplegable aria-label="Seleccionar espacio de trabajo" value={espacioId} onChange={(e) => { setError(null); setEspacioId(e.target.value); }} className="w-full sm:max-w-md">
              {espacios.map((espacio) => <option key={espacio.id} value={espacio.id}>{espacio.nombre}</option>)}
            </Desplegable>
            {espacioActual ? <span className="text-sm text-rel-muted">{proyectos.length} proyectos visibles</span> : null}
          </div>
        ) : error ? null : (
          <EstadoVacio
            escena="ninguna"
            titulo="Todavía no tienes un espacio de trabajo"
            descripcion="Un espacio reúne los proyectos del equipo y conserva la configuración de tipos y flujos."
            accion={<Button type="button" variant="rel" onClick={() => setDialogoEspacio(true)}><Plus aria-hidden="true" />Crear espacio</Button>}
          />
        )}
      </Panel>

      <Panel titulo={espacioActual ? `Proyectos · ${espacioActual.nombre}` : "Proyectos"} descripcion="Abre un proyecto para consultar su lista, tablero e historial de trabajo." icono={SquareKanban}>
        {cargandoProyectos ? <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((n) => <Esqueleto key={n} className="h-36 rounded-rel-card" />)}</div> : proyectos.length > 0 ? (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {proyectos.map((proyecto) => (
              <li key={proyecto.id}>
                <Caja papel="caja" aire="normal" viva className="h-full p-0">
                  <Link
                  to={`/gestion/espacios/${espacioId}/proyectos/${proyecto.id}`}
                  viewTransition
                  className="group block h-full rounded-rel-card p-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-rel-control bg-rel-accent-subtle text-rel-primary"><SquareKanban className="h-5 w-5" aria-hidden="true" /></span>
                    <span className="font-mono text-xs font-semibold text-rel-accent-ink">{proyecto.clave}</span>
                  </span>
                  <span className="mt-4 flex items-center justify-between gap-2">
                    <span className="font-rel-heading font-bold text-rel-dark">{proyecto.nombre}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-rel-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                  <span className="mt-1 line-clamp-2 block min-h-10 text-sm text-rel-muted">{proyecto.descripcion || "Sin descripción"}</span>
                  </Link>
                </Caja>
              </li>
            ))}
          </ul>
        ) : !cargandoEspacios && espacioId ? (
          <EstadoVacio escena="ninguna" titulo="Este espacio aún no tiene proyectos" descripcion="Crea un proyecto para empezar a organizar actividades y subtareas." accion={<Button type="button" variant="rel" onClick={() => setDialogoProyecto(true)}><Plus aria-hidden="true" />Crear proyecto</Button>} />
        ) : null}
      </Panel>

      <Dialog open={dialogoEspacio} onOpenChange={setDialogoEspacio}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nuevo espacio de trabajo</DialogTitle><DialogDescription>Los espacios separan configuración y proyectos del equipo.</DialogDescription></DialogHeader>
          <form className="space-y-4" onSubmit={guardarEspacio}>
            <div className="space-y-2"><Label htmlFor="gestion-espacio-nombre">Nombre del espacio</Label><Input id="gestion-espacio-nombre" value={nombreEspacio} onChange={(e) => setNombreEspacio(e.target.value)} maxLength={160} required autoFocus /></div>
            <DialogFooter><Button type="button" variant="relOutline" onClick={() => setDialogoEspacio(false)}>Cancelar</Button><Button type="submit" variant="rel" disabled={guardando}>{guardando ? "Guardando…" : "Crear espacio"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={dialogoProyecto} onOpenChange={setDialogoProyecto}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nuevo proyecto</DialogTitle><DialogDescription>Define la clave corta que identificará sus issues, por ejemplo ABR-12.</DialogDescription></DialogHeader>
          <form className="space-y-4" onSubmit={guardarProyecto}>
            <div className="space-y-2"><Label htmlFor="gestion-proyecto-clave">Clave corta</Label><Input id="gestion-proyecto-clave" value={claveProyecto} onChange={(e) => setClaveProyecto(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} minLength={2} maxLength={10} pattern="[A-Z][A-Z0-9]{1,9}" required autoFocus aria-describedby="gestion-proyecto-clave-ayuda" /><p id="gestion-proyecto-clave-ayuda" className="text-xs text-rel-muted">2 a 10 caracteres; inicia con una letra. Quedará fija en las claves de trabajo.</p></div>
            <div className="space-y-2"><Label htmlFor="gestion-proyecto-nombre">Nombre</Label><Input id="gestion-proyecto-nombre" value={nombreProyecto} onChange={(e) => setNombreProyecto(e.target.value)} maxLength={160} required /></div>
            <div className="space-y-2"><Label htmlFor="gestion-proyecto-descripcion">Descripción (opcional)</Label><Textarea id="gestion-proyecto-descripcion" value={descripcionProyecto} onChange={(e) => setDescripcionProyecto(e.target.value)} maxLength={4000} /></div>
            <DialogFooter><Button type="button" variant="relOutline" onClick={() => setDialogoProyecto(false)}>Cancelar</Button><Button type="submit" variant="rel" disabled={guardando}>{guardando ? "Guardando…" : "Crear proyecto"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfiguracionEspacioDialog abierto={dialogoConfiguracion} alCambiar={setDialogoConfiguracion} espacioId={espacioId} />
    </div>
  );
}
