import { useEffect, useRef, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { Plus, Trash2, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { Desplegable } from "@/shared/ui/Desplegable";
import { DialogoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { Pill } from "@/shared/ui/Pill";
import { OpcionesExcluyentes } from "@/shared/ui/OpcionesExcluyentes";
import { asignarMiembroGestion, buscarCandidatosMiembroGestion, listarMiembrosGestion, quitarMiembroGestion } from "@/features/gestion/api";
import type { CandidatoMiembroGestion, MiembroGestion } from "@/features/gestion/types";

const ROLES = ["ADMIN_PROYECTO", "MIEMBRO", "OBSERVADOR"] as const;
const nombreRol: Record<(typeof ROLES)[number], string> = {
  ADMIN_PROYECTO: "Administrador",
  MIEMBRO: "Miembro",
  OBSERVADOR: "Observador",
};

function mensajeError(error: unknown) {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (error.response?.status === 403) return "Tu rol no puede administrar los miembros de este proyecto.";
  }
  return error instanceof Error ? error.message : "No pudimos actualizar el equipo.";
}

export function MiembrosProyectoDialog({
  abierto,
  alCambiar,
  espacioId,
  proyectoId,
}: {
  abierto: boolean;
  alCambiar: (abierto: boolean) => void;
  espacioId: string;
  proyectoId: string;
}) {
  const [miembros, setMiembros] = useState<MiembroGestion[]>([]);
  const [siguiente, setSiguiente] = useState<number | null>(null);
  const [rolesBorrador, setRolesBorrador] = useState<Record<number, string>>({});
  const [consultaCandidatos, setConsultaCandidatos] = useState("");
  const consultaActual = useRef("");
  const [candidatos, setCandidatos] = useState<CandidatoMiembroGestion[]>([]);
  const [candidatoSeleccionado, setCandidatoSeleccionado] = useState("");
  const [siguienteCandidato, setSiguienteCandidato] = useState<number | null>(null);
  const [buscandoCandidatos, setBuscandoCandidatos] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState<string | null>(null);
  const [rolNuevo, setRolNuevo] = useState<MiembroGestion["rol"]>("MIEMBRO");
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [miembroPorRetirar, setMiembroPorRetirar] = useState<MiembroGestion | null>(null);

  useEffect(() => {
    if (!abierto) return;
    const controller = new AbortController();
    setCargando(true);
    setError(null);
    void listarMiembrosGestion(espacioId, proyectoId, controller.signal)
      .then((pagina) => {
        if (controller.signal.aborted) return;
        setMiembros(pagina.items);
        setSiguiente(pagina.siguiente);
        setRolesBorrador(Object.fromEntries(pagina.items.map((miembro) => [miembro.usuario_id, miembro.rol])));
      })
      .catch((e: unknown) => { if (!controller.signal.aborted) setError(mensajeError(e)); })
      .finally(() => { if (!controller.signal.aborted) setCargando(false); });
    return () => controller.abort();
  }, [abierto, espacioId, proyectoId]);

  useEffect(() => {
    const consulta = consultaCandidatos.trim();
    if (!abierto || consulta.length < 2) {
      setCandidatos([]);
      setSiguienteCandidato(null);
      setBuscandoCandidatos(false);
      setErrorBusqueda(null);
      return;
    }
    const controller = new AbortController();
    const temporizador = window.setTimeout(() => {
      setBuscandoCandidatos(true);
      setErrorBusqueda(null);
      void buscarCandidatosMiembroGestion(espacioId, proyectoId, consulta, controller.signal)
        .then((pagina) => {
          if (controller.signal.aborted || consultaActual.current !== consulta) return;
          setCandidatos(pagina.items);
          setSiguienteCandidato(pagina.siguiente);
          setCandidatoSeleccionado("");
        })
        .catch((e: unknown) => { if (!controller.signal.aborted) setErrorBusqueda(mensajeError(e)); })
        .finally(() => { if (!controller.signal.aborted) setBuscandoCandidatos(false); });
    }, 300);
    return () => {
      window.clearTimeout(temporizador);
      controller.abort();
    };
  }, [abierto, espacioId, proyectoId, consultaCandidatos]);

  async function cargarMas() {
    if (siguiente === null) return;
    setCargando(true);
    setError(null);
    try {
      const pagina = await listarMiembrosGestion(espacioId, proyectoId, undefined, siguiente);
      setMiembros((actuales) => [...actuales, ...pagina.items]);
      setRolesBorrador((actuales) => ({ ...actuales, ...Object.fromEntries(pagina.items.map((miembro) => [miembro.usuario_id, miembro.rol])) }));
      setSiguiente(pagina.siguiente);
    } catch (e) { setError(mensajeError(e)); }
    finally { setCargando(false); }
  }

  async function guardarMiembro(evento: FormEvent<HTMLElement>) {
    evento.preventDefault();
    const id = Number(candidatoSeleccionado);
    if (!Number.isSafeInteger(id) || id < 1) return;
    setGuardando(true);
    setError(null);
    try {
      const miembro = await asignarMiembroGestion(espacioId, proyectoId, id, rolNuevo);
      setMiembros((actuales) => [miembro, ...actuales.filter((actual) => actual.usuario_id !== miembro.usuario_id)]);
      setRolesBorrador((actuales) => ({ ...actuales, [miembro.usuario_id]: miembro.rol }));
      setCandidatoSeleccionado("");
      consultaActual.current = "";
      setConsultaCandidatos("");
    } catch (e) { setError(mensajeError(e)); }
    finally { setGuardando(false); }
  }

  async function cargarMasCandidatos() {
    const desde = siguienteCandidato;
    const consulta = consultaCandidatos.trim();
    if (desde === null || consulta.length < 2 || buscandoCandidatos) return;
    setBuscandoCandidatos(true);
    setErrorBusqueda(null);
    try {
      const pagina = await buscarCandidatosMiembroGestion(espacioId, proyectoId, consulta, undefined, desde);
      if (consultaActual.current !== consulta) return;
      setCandidatos((actuales) => [...actuales, ...pagina.items]);
      setSiguienteCandidato(pagina.siguiente);
    } catch (e) { setErrorBusqueda(mensajeError(e)); }
    finally { setBuscandoCandidatos(false); }
  }

  async function guardarRol(miembro: MiembroGestion) {
    const rol = rolesBorrador[miembro.usuario_id] as MiembroGestion["rol"];
    if (!ROLES.includes(rol) || rol === miembro.rol) return;
    setGuardando(true);
    setError(null);
    try {
      const actualizado = await asignarMiembroGestion(espacioId, proyectoId, miembro.usuario_id, rol);
      setMiembros((actuales) => actuales.map((actual) => actual.usuario_id === actualizado.usuario_id ? actualizado : actual));
      setRolesBorrador((actuales) => ({ ...actuales, [actualizado.usuario_id]: actualizado.rol }));
    } catch (e) { setError(mensajeError(e)); }
    finally { setGuardando(false); }
  }

  async function retirarMiembro() {
    if (!miembroPorRetirar) return;
    setGuardando(true);
    setError(null);
    try {
      await quitarMiembroGestion(espacioId, proyectoId, miembroPorRetirar.usuario_id);
      setMiembros((actuales) => actuales.filter((actual) => actual.usuario_id !== miembroPorRetirar.usuario_id));
      setMiembroPorRetirar(null);
    } catch (e) { setError(mensajeError(e)); }
    finally { setGuardando(false); }
  }

  const candidatosDisponibles = candidatos.filter(
    (candidato) => !miembros.some((miembro) => miembro.usuario_id === candidato.usuario_id),
  );

  return <>
    <Dialog open={abierto} onOpenChange={alCambiar}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Users aria-hidden="true" className="size-5 text-rel-primary" />Equipo del proyecto</DialogTitle>
          <DialogDescription>Administra quién participa y el alcance de su rol. El servidor valida que cada persona pertenezca a tu empresa.</DialogDescription>
        </DialogHeader>

        {error ? <Aviso titulo="No se pudo actualizar el equipo">{error}</Aviso> : null}

        <Caja como="form" tono="hundida" className="space-y-4" onSubmit={guardarMiembro}>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem_auto] sm:items-end">
            <div className="space-y-2">
              <Label htmlFor="gestion-miembro-busqueda">Buscar persona por nombre o correo</Label>
              <Input id="gestion-miembro-busqueda" type="search" autoComplete="off" maxLength={100} value={consultaCandidatos} onChange={(evento) => {
                const consulta = evento.target.value;
                consultaActual.current = consulta.trim();
                setConsultaCandidatos(consulta);
                setCandidatos([]);
                setSiguienteCandidato(null);
                setCandidatoSeleccionado("");
                setBuscandoCandidatos(false);
                setErrorBusqueda(null);
              }} placeholder="Ej. Ana Pérez o ana@empresa.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="gestion-miembro-rol-nuevo">Rol en el proyecto</Label>
              <Desplegable id="gestion-miembro-rol-nuevo" value={rolNuevo} onChange={(evento) => setRolNuevo(evento.target.value as MiembroGestion["rol"])}>
                {ROLES.map((rol) => <option key={rol} value={rol}>{nombreRol[rol]}</option>)}
              </Desplegable>
            </div>
            <Button type="submit" variant="rel" disabled={guardando || !candidatoSeleccionado}><Plus aria-hidden="true" />Agregar</Button>
          </div>
          {consultaCandidatos.trim().length < 2 ? <p className="text-xs text-rel-muted">Escribe al menos dos caracteres. Solo aparecerán personas vinculadas a la empresa de este espacio.</p> : null}
          {buscandoCandidatos ? <p role="status" className="text-sm text-rel-muted">Buscando personas…</p> : null}
          {errorBusqueda ? <Aviso titulo="No se pudieron buscar personas">{errorBusqueda}</Aviso> : null}
          {!buscandoCandidatos && !errorBusqueda && consultaCandidatos.trim().length >= 2 && candidatosDisponibles.length === 0 ? <p className="text-sm text-rel-muted">No encontramos personas disponibles para esta búsqueda.</p> : null}
          {candidatosDisponibles.length ? <OpcionesExcluyentes
            nombre="gestion-candidato-miembro"
            leyenda="Selecciona una persona"
            valor={candidatoSeleccionado}
            alCambiar={setCandidatoSeleccionado}
            disposicion="rejilla"
            opciones={candidatosDisponibles.map((candidato) => ({
              valor: String(candidato.usuario_id),
              titulo: candidato.nombre,
              descripcion: candidato.email ?? `Usuario ${candidato.usuario_id}`,
            }))}
          /> : null}
          {siguienteCandidato !== null ? <div className="flex justify-center"><Button type="button" variant="relOutline" disabled={buscandoCandidatos} onClick={() => void cargarMasCandidatos()}>{buscandoCandidatos ? "Buscando…" : "Cargar más personas"}</Button></div> : null}
        </Caja>

        <section aria-label="Miembros asignados" className="space-y-3">
          {cargando && miembros.length === 0 ? <p role="status" className="py-6 text-center text-sm text-rel-muted">Cargando equipo…</p> : null}
          {!cargando && miembros.length === 0 ? <EstadoVacio escena="ninguna" titulo="Aún no hay miembros asignados" descripcion="Agrega a las personas que trabajarán en este proyecto desde el formulario anterior." /> : null}
          {miembros.map((miembro) => {
            const rol = rolesBorrador[miembro.usuario_id] as MiembroGestion["rol"];
            return <Caja key={miembro.usuario_id} papel="fila" como="div" className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto_auto] sm:items-center">
              <div className="min-w-0">
                <p className="truncate font-semibold text-rel-dark">{miembro.nombre}</p>
                <p className="text-xs text-rel-muted">Usuario {miembro.usuario_id}</p>
              </div>
              <div className="flex items-center gap-2 sm:contents">
                <Pill tono={miembro.rol === "ADMIN_PROYECTO" ? "info" : "neutro"}>{nombreRol[miembro.rol as (typeof ROLES)[number]] ?? miembro.rol}</Pill>
                <Desplegable aria-label={`Cambiar rol de ${miembro.nombre}`} value={rol} onChange={(evento) => setRolesBorrador((actuales) => ({ ...actuales, [miembro.usuario_id]: evento.target.value }))}>
                  {ROLES.map((opcion) => <option key={opcion} value={opcion}>{nombreRol[opcion]}</option>)}
                </Desplegable>
              </div>
              <Button type="button" variant="relOutline" size="sm" disabled={guardando || rol === miembro.rol} onClick={() => void guardarRol(miembro)}>Guardar rol</Button>
              <Button type="button" variant="relGhost" size="icon" aria-label={`Retirar a ${miembro.nombre}`} disabled={guardando} onClick={() => setMiembroPorRetirar(miembro)}><Trash2 aria-hidden="true" /></Button>
            </Caja>;
          })}
          {siguiente !== null ? <div className="flex justify-center"><Button type="button" variant="relOutline" disabled={cargando} onClick={() => void cargarMas()}>{cargando ? "Cargando…" : "Cargar más miembros"}</Button></div> : null}
        </section>
        <DialogFooter><Button type="button" variant="relOutline" onClick={() => alCambiar(false)}>Cerrar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    <DialogoConfirmacion abierto={Boolean(miembroPorRetirar)} alCerrar={() => setMiembroPorRetirar(null)} titulo={`Retirar a ${miembroPorRetirar?.nombre ?? "este miembro"}`} descripcion="La persona perderá acceso a este proyecto. Su actividad e historial se conservarán." tono="peligro" etiquetaConfirmar="Retirar miembro" etiquetaOcupado="Retirando…" ocupado={guardando} alConfirmar={() => void retirarMiembro()} />
  </>;
}
