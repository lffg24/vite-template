import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronLeft, ChevronRight, Copy, Eye, History, KeyRound, LockKeyhole, Plus, Search, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Casilla } from "@/shared/ui/Casilla";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { Pestanas } from "@/shared/ui/Pestanas";
import { EsqueletoLista, ZonaCargando } from "@/shared/ui/Esqueleto";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { accesoService as api, type CambioAsignacion, type CambioAsignacionPlataforma, type CambioRol, type Capacidad, type Empresa, type Evento, type Explicacion, type ExplicacionPlataforma, type Persona, type Rol, type VistaAsignacion, type VistaAsignacionPlataforma, type VistaRol } from "@/services/accesoService";
import SuperAdminPageHeader from "./SuperAdminPageHeader";
import { Caja } from "@/shared/ui/Caja";

// `campo` era una copia mas del aspecto del control, puesta encima de la
// pieza: con `focus-visible:ring-2` le quitaba a los tres desplegables el
// anillo de 4 px de la casa, y los dos campos de fecha eran `<input>`
// crudos sin estado deshabilitado, sin realce al pasar el puntero y sin
// aspecto de invalido. Lo unico que hacia falta de aqui era el aire de
// arriba.
const aireCampo = "mt-2";
const panel = "rounded-rel-card border border-rel-border bg-rel-surface p-5 sm:p-6";
const motivos: Record<string, string> = { AUTORIZADO: "Las condiciones de acceso se cumplen.", CONTRATO_NO_VIGENTE: "La empresa necesita un contrato vigente del módulo.", FUNCIONALIDAD_DESHABILITADA: "La funcionalidad está apagada o aún no está declarada.", SIN_PERMISO_EN_ALCANCE: "Ningún rol vigente concede este permiso en el alcance requerido." };
const nombresEvento: Record<string, string> = {
  IAM_ROL_CAMBIADO: "Rol actualizado", IAM_ASIGNACION_CAMBIADA: "Asignación actualizada",
  IAM_USUARIO_INVITADO: "Usuario invitado", IAM_INVITACION_REENVIADA: "Invitación reenviada",
  IAM_MEMBRESIA_CREADA: "Empresa vinculada", IAM_ASIGNACION_PLATAFORMA_CAMBIADA: "Acceso de plataforma actualizado", IAM_USUARIO_ACTIVADO: "Cuenta activada",
};
const fecha = (valor: string | null) => valor ? new Date(valor).toLocaleString("es-CO") : "Sin límite";
const fechaLocal = (v: string | null) => v ? new Date(new Date(v).getTime() - new Date(v).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";
const fechaISO = (v: string) => v ? new Date(v).toISOString() : null;

/**
 * Agrupa el catálogo por módulo y, dentro, por superficie.
 *
 * La superficie es la distinción que de verdad se confunde: «Editar catálogo»
 * es de PLATAFORMA —contenido global de REL, sin contrato de por medio— y
 * «Gestionar asignaciones» es de EMPRESA. Leídas en una sola lista parecen lo
 * mismo, y conceder la primera creyendo que afecta solo a una empresa es
 * exactamente el error que esta pantalla tiene que impedir.
 *
 * El módulo va por fuera porque hoy hay uno registrado y mañana habrá varios:
 * `crear_router_acceso` recibe el catálogo que le pase cada módulo. Agrupar ya
 * evita que el día que entre el segundo la pantalla quede mezclándolos.
 */
export function agrupar(capacidades: Capacidad[]) {
  const modulos = new Map<string, Map<string, Capacidad[]>>();
  for (const c of capacidades) {
    if (!modulos.has(c.modulo)) modulos.set(c.modulo, new Map());
    const superficies = modulos.get(c.modulo)!;
    if (!superficies.has(c.superficie)) superficies.set(c.superficie, []);
    superficies.get(c.superficie)!.push(c);
  }
  // PLATAFORMA primero: es la que más alcance tiene y la que conviene leer
  // antes de conceder nada.
  const orden = ["PLATAFORMA", "EMPRESA", "SISTEMA"];
  return [...modulos.entries()].map(([modulo, superficies]) => ({
    modulo,
    superficies: [...superficies.entries()]
      .sort((a, b) => orden.indexOf(a[0]) - orden.indexOf(b[0]))
      .map(([superficie, items]) => ({ superficie, items })),
  }));
}

const TITULO_SUPERFICIE: Record<string, string> = {
  PLATAFORMA: "Plataforma · afecta a todas las empresas",
  EMPRESA: "Empresa · exige contrato vigente y funcionalidad encendida",
  SISTEMA: "Sistema · permisos vigentes del rol global",
};

function tituloSuperficie(s: string) {
  return TITULO_SUPERFICIE[s] ?? "Superficie no registrada";
}

export default function SuperAdminRolesPermisosPage() {
  const { toast } = useToast();
  const [seccion, setSeccion] = useState<"roles" | "personas" | "historial">("roles");
  const [capacidades, setCapacidades] = useState<Capacidad[]>([]);
  const [roles, setRoles] = useState<Rol[]>([]);
  const [seleccion, setSeleccion] = useState<Rol | null>(null);
  const [pagina, setPagina] = useState(1);
  const [mas, setMas] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [consulta, setConsulta] = useState("");
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [persona, setPersona] = useState(0);
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [empresa, setEmpresa] = useState("");
  const [explicacion, setExplicacion] = useState<Explicacion | null>(null);
  const [explicacionPlataforma, setExplicacionPlataforma] = useState<ExplicacionPlataforma | null>(null);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [editor, setEditor] = useState<CambioRol | null>(null);
  const [vistaRol, setVistaRol] = useState<VistaRol | null>(null);
  const [asignacion, setAsignacion] = useState<CambioAsignacion | null>(null);
  const [vistaAsignacion, setVistaAsignacion] = useState<VistaAsignacion | null>(null);
  const [asignacionPlataforma, setAsignacionPlataforma] = useState<CambioAsignacionPlataforma | null>(null);
  const [vistaAsignacionPlataforma, setVistaAsignacionPlataforma] = useState<VistaAsignacionPlataforma | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [revision, setRevision] = useState(0);
  const [moduloActivo, setModuloActivo] = useState("");
  const [rolPreferidoId, setRolPreferidoId] = useState<number | null>(null);

  useEffect(() => {
    let vigente = true;
    setCargando(true); setError(null);
    const cargar = async () => {
      const catalogo = await api.catalogo();
      if (!vigente) return;
      setCapacidades(catalogo.capacidades);
      if (seccion === "roles") {
        const d = await api.roles(consulta, pagina);
        if (vigente) {
          setRoles(d.items);
          setMas(d.hay_mas);
          setSeleccion(d.items.find(rol => rol.version !== null) ?? d.items[0] ?? null);
        }
      } else if (seccion === "personas") {
        const [d, r] = await Promise.all([api.usuarios(consulta, pagina), api.roles("IAM_", 1)]);
        if (vigente) { setPersonas(d.items); setRoles(r.items); setMas(d.hay_mas); }
      } else {
        const d = await api.historial(pagina);
        if (vigente) { setEventos(d.items); setMas(d.hay_mas); }
      }
    };
    cargar().catch(e => vigente && setError(e.message)).finally(() => vigente && setCargando(false));
    return () => { vigente = false; };
  }, [seccion, consulta, pagina, revision]);
  useEffect(() => {
    let vigente = true;
    setEmpresa(""); setEmpresas([]); setExplicacion(null);
    if (persona) api.empresas(persona).then(d => { if (vigente) { setEmpresas(d.items); setEmpresa(d.items[0]?.id ?? ""); } }).catch(e => vigente && setError(e.message));
    return () => { vigente = false; };
  }, [persona]);
  useEffect(() => {
    let vigente = true;
    setExplicacion(null);
    if (persona && empresa) api.explicacion(persona, empresa).then(d => vigente && setExplicacion(d)).catch(e => vigente && setError(e.message));
    return () => { vigente = false; };
  }, [persona, empresa, revision]);
  useEffect(() => {
    let vigente = true;
    setExplicacionPlataforma(null);
    if (persona) api.explicacionPlataforma(persona).then(d => vigente && setExplicacionPlataforma(d)).catch(e => vigente && setError(e.message));
    return () => { vigente = false; };
  }, [persona, revision]);

  const ejecutar = async (accion: () => Promise<void>) => {
    setOcupado(true); setError(null);
    try { await accion(); } catch (e) { setError(e instanceof Error ? e.message : "No se pudo completar la operación."); }
    finally { setOcupado(false); }
  };
  const abrirRol = (rol?: Rol, clonar = false) => {
    setVistaRol(null); setError(null);
    setEditor({ rol_id: rol && !clonar ? rol.id : null, version: rol && !clonar ? rol.version ?? 0 : 0,
      nombre: rol ? `${rol.nombre}${clonar ? " · copia" : ""}` : "",
      permisos: rol?.permisos.filter(p => capacidades.some(c => c.clave === p && c.configurable)) ?? [] });
  };
  const cambiarSeccion = (s: typeof seccion) => { setSeccion(s); setPagina(1); setBusqueda(""); setConsulta(""); setError(null); };
  const guardarRol = () => ejecutar(async () => {
    if (!editor || !vistaRol) return;
    const eraNuevo = editor.rol_id === null;
    const guardado = await api.guardarRol({ ...editor, huella: vistaRol.huella });
    setEditor(null); setVistaRol(null); setRevision(r => r + 1);
    if (eraNuevo) {
      setRolPreferidoId(guardado.id);
      cambiarSeccion("personas");
      toast({ variant: "success", title: "Rol creado", description: "Ahora elige la persona y la empresa para completar la asignación." });
    } else {
      toast({ variant: "success", title: "Rol guardado", description: "Los permisos quedaron actualizados y el cambio se registró en el historial." });
    }
  });
  const guardarAsignacion = () => ejecutar(async () => {
    if (!asignacion || !vistaAsignacion) return;
    await api.guardarAsignacion({ ...asignacion, huella: vistaAsignacion.huella });
    setAsignacion(null); setVistaAsignacion(null); setRevision(r => r + 1);
    setRolPreferidoId(null);
    toast({ variant: "success", title: "Rol asignado", description: "La persona verá el cambio cuando vuelva a iniciar sesión." });
  });
  const guardarAsignacionPlataforma = () => ejecutar(async () => {
    if (!asignacionPlataforma || !vistaAsignacionPlataforma) return;
    await api.guardarAsignacionPlataforma({ ...asignacionPlataforma, huella: vistaAsignacionPlataforma.huella });
    setAsignacionPlataforma(null); setVistaAsignacionPlataforma(null); setRevision(r => r + 1);
    toast({ variant: "success", title: "Acceso personal actualizado", description: "La persona verá Gestión personal cuando renueve su sesión." });
  });
  const nombrePermiso = (p: string) => capacidades.find(c => c.clave === p)?.nombre ?? p;
  const gruposCatalogo = agrupar(capacidades);
  const moduloSeleccionado = gruposCatalogo.some(g => g.modulo === moduloActivo)
    ? moduloActivo : gruposCatalogo[0]?.modulo;
  const rolesConfigurables = roles.filter(r => r.version !== null);
  const rolesProtegidos = roles.filter(r => r.version === null);
  const rolPreferido = roles.find(r => r.id === rolPreferidoId);

  return <div className="rel-scope mx-auto min-w-0 max-w-7xl font-rel-body text-rel-dark">
    <SuperAdminPageHeader
      title="Roles y permisos"
      subtitle="Define qué puede hacer cada persona y comprueba por qué tiene acceso."
      icon={ShieldCheck}
      action={seccion === "personas" ? (
        <Button variant="rel" asChild className="w-full sm:w-auto">
          <Link viewTransition to="/superadmin/usuarios"><Plus className="mr-2 h-4 w-4" aria-hidden="true" />Invitar usuario</Link>
        </Button>
      ) : seccion === "roles" ? (
        <Button variant="rel" onClick={() => abrirRol()} disabled={cargando} className="w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" aria-hidden="true" />Crear rol
        </Button>
      ) : undefined}
    />
    <div className={`${panel} mb-6 flex flex-wrap items-center gap-3 text-sm`}><span className="grid h-10 w-10 place-items-center rounded-rel-control bg-rel-canvas text-rel-primary"><ShieldCheck className="h-5 w-5" aria-hidden="true" /></span><div className="min-w-0 flex-1"><p className="font-semibold">Permisos por módulo</p><p className="text-rel-muted">Consulta Psicosocial, Capacitación y Evaluaciones. Solo se editan capacidades registradas como configurables.</p></div><Badge variant="outline" className="hidden sm:inline-flex">Capacidades registradas</Badge></div>
    <Pestanas
      etiqueta="Administración de acceso"
      valor={seccion}
      alCambiar={cambiarSeccion}
      pestanas={[
        { id: "roles", nombre: "Roles y capacidades", icono: KeyRound },
        { id: "personas", nombre: "Personas y acceso", icono: Users },
        { id: "historial", nombre: "Historial", icono: History },
      ] as const}
    >
    {error && !editor && !asignacion && <div role="alert" className="mb-5 rounded-rel-control bg-rel-danger-subtle p-4 text-sm text-rel-danger">{error}<Button className="ml-3" variant="outline" size="sm" onClick={() => setRevision(r => r + 1)}>Reintentar</Button></div>}
    {seccion !== "historial" && <form className="mb-5 flex min-w-0 max-w-xl flex-col gap-2 sm:flex-row" onSubmit={e => { e.preventDefault(); setPagina(1); setConsulta(busqueda); }}><label className="relative min-w-0 flex-1"><span className="sr-only">Buscar {seccion === "roles" ? "rol" : "persona"}</span><Search className="absolute left-3 top-3 h-4 w-4 text-rel-muted" aria-hidden="true" /><Input className="min-w-0 bg-rel-surface pl-9" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder={seccion === "roles" ? "Buscar por nombre o código" : "Buscar por nombre o correo"} /></label><Button variant="outline" type="submit">Buscar</Button></form>}
    {cargando ? <div className={panel}><ZonaCargando cargando etiqueta="Cargando configuración de acceso" esqueleto={<EsqueletoLista fichas={4} />}><span /></ZonaCargando></div> : <>
      {seccion === "roles" && <div className="grid items-start gap-5 lg:grid-cols-[280px_1fr]"><aside aria-label="Roles disponibles" className="space-y-2">{roles.length === 0 && <p className="p-4 text-sm text-rel-muted">No hay roles que coincidan con la búsqueda.</p>}{rolesConfigurables.map(r => <button key={r.id} onClick={() => setSeleccion(r)} aria-pressed={seleccion?.id === r.id} className={`w-full rounded-rel-card border p-4 text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rel-primary ${seleccion?.id === r.id ? "border-rel-primary bg-rel-canvas" : "border-rel-border bg-rel-surface"}`}><span className="flex items-center justify-between gap-2 font-semibold">{r.nombre}<KeyRound className="h-4 w-4 shrink-0 text-rel-primary" aria-hidden="true" /></span><span className="mt-2 block text-xs text-rel-muted">Configurable · versión {r.version}</span></button>)}{rolesProtegidos.length > 0 && <Caja como="details" aire="ninguno"><summary className="cursor-pointer px-4 py-3 text-sm font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rel-primary">Roles protegidos del sistema ({rolesProtegidos.length})</summary><div className="space-y-2 border-t border-rel-border p-2">{rolesProtegidos.map(r => <button key={r.id} onClick={() => setSeleccion(r)} aria-pressed={seleccion?.id === r.id} className={`w-full rounded-rel-control border p-3 text-left text-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rel-primary ${seleccion?.id === r.id ? "border-rel-primary bg-rel-canvas" : "border-transparent hover:bg-rel-surface-subtle"}`}><span className="flex items-center justify-between gap-2 font-semibold">{r.nombre}<LockKeyhole className="h-4 w-4 shrink-0 text-rel-muted" aria-hidden="true" /></span><span className="mt-1 block text-xs text-rel-muted">Sistema · protegido</span></button>)}</div></Caja>}</aside>
        {seleccion && <Caja aria-label="Matriz de capacidades" como="section" aire="ninguno" className="overflow-hidden"><div className="flex flex-wrap items-start justify-between gap-3 border-b border-rel-border p-6"><div><h2 className="font-rel-heading text-xl font-bold">{seleccion.nombre}</h2><p className="mt-1 text-sm text-rel-muted">{agrupar(capacidades).map(g => g.modulo).join(" · ") || "Sin módulos registrados"}</p></div><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => abrirRol(seleccion, true)}><Copy className="mr-2 h-4 w-4" aria-hidden="true" />Clonar</Button>{seleccion.version && <Button variant="rel" size="sm" onClick={() => abrirRol(seleccion)}>Editar</Button>}</div></div><Pestanas etiqueta="Módulos de permisos" aspecto="pildora" className="px-6 pt-5" valor={moduloSeleccionado ?? ""} alCambiar={setModuloActivo} pestanas={gruposCatalogo.map(g => ({ id: g.modulo, nombre: g.modulo }))}><div className="-mx-6 divide-y divide-rel-border border-t border-rel-border">{gruposCatalogo.filter(g => g.modulo === moduloSeleccionado).map(g => <div key={g.modulo}>{g.superficies.map(sup => <div key={sup.superficie}><p className="border-t border-rel-border px-6 pt-4 text-xs font-semibold text-rel-muted">{tituloSuperficie(sup.superficie)}</p>{sup.items.map(c => <div key={c.clave} className="grid gap-3 px-6 py-4 sm:grid-cols-[1fr_auto]"><div><h4 className="font-semibold">{c.nombre}</h4><p className="mt-1 text-sm text-rel-muted">{c.descripcion}</p>{!c.configurable && <p className="mt-2 text-xs text-warning-ink">No se concede desde aquí: depende de un rol global.</p>}</div><span className={`flex h-fit items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${seleccion.permisos.includes(c.clave) ? "bg-rel-success-subtle text-rel-success" : "bg-rel-neutral-subtle text-rel-muted"}`}>{seleccion.permisos.includes(c.clave) && <Check className="h-3.5 w-3.5" aria-hidden="true" />}{seleccion.permisos.includes(c.clave) ? "Concedido al rol" : "Sin acceso"}</span></div>)}</div>)}</div>)}</div></Pestanas><p className="border-t border-rel-border bg-rel-surface-subtle px-6 py-4 text-xs leading-5 text-rel-muted">Los permisos globales dependen de roles protegidos. Los configurables de empresa también requieren membresía, contrato, funcionalidad y vigencia.</p></Caja>}
      </div>}
      {seccion === "personas" && <div className="space-y-5">{rolPreferidoId && <section role="status" className="rounded-rel-card border border-rel-primary/30 bg-rel-accent-subtle p-5"><p className="font-semibold text-rel-dark">Completa la asignación de {rolPreferido?.nombre ?? "este rol"}</p><p className="mt-1 text-sm text-rel-muted">El rol ya se creó. Elige una persona y una empresa; después confirma la asignación.</p></section>}<section className={`${panel} grid gap-4 sm:grid-cols-2`}><div className="min-w-0"><label id="persona-label" className="text-sm font-semibold">Persona</label><Select value={persona ? String(persona) : ""} onValueChange={value => setPersona(Number(value))}><SelectTrigger aria-labelledby="persona-label" className={aireCampo}><SelectValue placeholder="Selecciona una persona" /></SelectTrigger><SelectContent>{personas.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.nombre} · {p.email || `#${p.id}`}</SelectItem>)}</SelectContent></Select></div><div className="min-w-0"><label id="empresa-label" className="text-sm font-semibold">Empresa</label><Select disabled={!persona} value={empresa} onValueChange={setEmpresa}><SelectTrigger aria-labelledby="empresa-label" className={aireCampo}><SelectValue placeholder="Selecciona una empresa" /></SelectTrigger><SelectContent>{empresas.map(e => <SelectItem key={e.id} value={e.id}>{e.nombre}</SelectItem>)}</SelectContent></Select></div></section>
        {!persona && <div className={`${panel} text-center`}><Eye className="mx-auto mb-3 h-8 w-8 text-rel-muted" aria-hidden="true" /><h2 className="font-semibold">Comprueba un acceso antes de cambiarlo</h2><p className="mt-2 text-sm text-rel-muted">Selecciona una persona y su empresa. La simulación no cambia su sesión.</p></div>}
        {persona > 0 && empresa && !explicacion && !error && <p role="status">Comprobando capacidades…</p>}
        {explicacion && <><section className={`${panel} min-w-0 overflow-hidden`}><div className="mb-5 flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><h2 className="text-lg font-bold">Qué puede hacer esta persona</h2><p className="wrap-break-word text-xs text-rel-muted">Resultado actual en la empresa elegida · actualizado {fecha(explicacion.evaluado_en)}</p></div><Button className="max-w-full" variant="outline" size="sm" onClick={() => setRevision(r => r + 1)}>Volver a comprobar</Button></div><div className="grid min-w-0 gap-3 xl:grid-cols-3">{explicacion.decisiones.map(d => <article key={d.clave} className="min-w-0 rounded-rel-control border border-rel-border p-4"><Badge variant="outline" className={d.permitido ? "text-rel-success" : "text-rel-muted"}>{d.permitido ? "Disponible" : "Falta habilitar"}</Badge><h3 className="mt-3 wrap-break-word font-semibold">{d.nombre}</h3><p className="mt-2 wrap-break-word text-sm leading-6 text-rel-muted">{motivos[d.motivo] ?? "La capacidad no está registrada para este alcance."}</p><p className="mt-3 wrap-break-word text-xs text-rel-muted">{d.superficie === "PLATAFORMA" ? "Alcance de plataforma" : d.superficie === "SISTEMA" ? "Rol global protegido" : "Alcance de empresa"}</p></article>)}</div><p className="mt-4 wrap-break-word text-sm text-rel-muted">Roles globales activos: {explicacion.roles_globales.map(r => r.nombre).join(", ") || "Ninguno"}.</p></section>
          <section className={`${panel} min-w-0 overflow-hidden`}><div className="mb-4 flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between"><h2 className="wrap-break-word text-lg font-bold">Asignaciones en esta empresa</h2><Button className="max-w-full" variant="rel" size="sm" disabled={!roles.some(r => r.version && r.permisos.length)} onClick={() => { setError(null); setVistaAsignacion(null); setAsignacion({ rol_id: rolPreferidoId ?? roles.find(r => r.version && r.permisos.length)?.id ?? 0, usuario_id: persona, empresa_id: empresa, activo: true, valido_desde: null, valido_hasta: null }); }}><Plus className="mr-2 h-4 w-4" aria-hidden="true" />Asignar rol</Button></div>{explicacion.asignaciones.length === 0 && <EstadoVacio escena="ninguna" className="mt-4" titulo="No hay asignaciones en esta empresa" descripcion="Un rol configurable con capacidades es lo que concede acceso; sin asignarlo, la persona entra sin permisos de empresa." />}{explicacion.asignaciones.map(a => <div key={a.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-rel-border py-4"><div className="min-w-0"><p className="wrap-break-word font-semibold">{a.nombre}</p><p className="mt-1 wrap-break-word text-xs text-rel-muted">{a.modulo} · {a.vigente ? "Vigente" : a.activo ? "Fuera de vigencia" : "Revocada"}</p><p className="mt-1 wrap-break-word text-xs text-rel-muted">Desde {fecha(a.valido_desde)} · hasta {fecha(a.valido_hasta)}</p></div>{roles.some(r => r.id === a.role_id && r.version) && <Button variant="outline" size="sm" onClick={() => { setError(null); setVistaAsignacion(null); setAsignacion({ rol_id: a.role_id, usuario_id: persona, empresa_id: empresa, activo: a.activo, valido_desde: a.valido_desde, valido_hasta: a.valido_hasta }); }}>Administrar</Button>}</div>)}</section></>}
      </div>}
      {seccion === "personas" && persona > 0 && <section className={`${panel} mt-5 min-w-0 overflow-hidden`} aria-labelledby="accesos-plataforma-titulo">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 id="accesos-plataforma-titulo" className="text-lg font-bold">Acceso personal a Gestión</h2><p className="mt-1 text-sm text-rel-muted">Este rol da acceso solo a espacios propios; no concede acceso a ninguna empresa.</p></div>
          <Button variant="rel" size="sm" disabled={!roles.some(r => r.version && r.permisos.includes("gestion.personal.access")) || !explicacionPlataforma} onClick={() => { setVistaAsignacionPlataforma(null); setAsignacionPlataforma({ rol_id: roles.find(r => r.version && r.permisos.includes("gestion.personal.access"))?.id ?? 0, usuario_id: persona, activo: true, valido_desde: null, valido_hasta: null }); }}><Plus className="mr-2 h-4 w-4" aria-hidden="true" />Asignar rol de plataforma</Button>
        </div>
        {!explicacionPlataforma ? <p role="status" className="text-sm text-rel-muted">Consultando acceso de plataforma…</p> : <>
          {explicacionPlataforma.decisiones.map(d => <div key={d.clave} className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-rel-control border border-rel-border p-3"><div><p className="font-semibold">{d.nombre}</p><p className="text-sm text-rel-muted">Estado del acceso evaluado por el servidor.</p></div><Badge variant="outline" className={d.permitido ? "text-rel-success" : "text-rel-muted"}>{d.permitido ? "Disponible" : d.motivo === "FUNCIONALIDAD_DESHABILITADA" ? "En espera de habilitación global" : "Sin rol de plataforma"}</Badge></div>)}
          {explicacionPlataforma.asignaciones.length === 0 ? <EstadoVacio escena="ninguna" titulo="Sin acceso personal asignado" descripcion="Crea un rol con la capacidad ‘Usar Gestión personal’ y asígnalo aquí." /> : explicacionPlataforma.asignaciones.map(a => <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-rel-border py-4"><div><p className="font-semibold">{a.nombre}</p><p className="text-sm text-rel-muted">{a.vigente ? "Vigente" : a.activo ? "Fuera de vigencia" : "Revocada"} · Desde {fecha(a.valido_desde)} · hasta {fecha(a.valido_hasta)}</p></div><Button variant="outline" size="sm" onClick={() => { setVistaAsignacionPlataforma(null); setAsignacionPlataforma({ rol_id: a.role_id, usuario_id: persona, activo: a.activo, valido_desde: a.valido_desde, valido_hasta: a.valido_hasta }); }}>{a.activo ? "Revocar / editar" : "Reactivar"}</Button></div>)}
        </>}
      </section>}
      {seccion === "historial" && <section className={panel}><h2 className="mb-4 text-lg font-bold">Cambios de acceso</h2>{eventos.length === 0 && <EstadoVacio escena="ninguna" titulo="Todavía no hay cambios registrados" descripcion="Aquí se anota cada concesión y cada revocación de acceso, con quién la hizo y cuándo." />}{eventos.map(e => <details key={e.id} className="border-t border-rel-border py-4"><summary className="cursor-pointer text-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rel-primary"><span className="font-semibold">{nombresEvento[e.evento] ?? e.evento}</span><span className="ml-3 text-rel-muted">{fecha(e.creado_en)} · {e.actor_ref}</span></summary><p className="mt-3 break-all text-xs text-rel-muted">Correlación: {e.correlation_id}</p><pre className="mt-3 overflow-auto rounded-rel-control bg-rel-surface-subtle p-3 text-xs">{JSON.stringify(e.payload, null, 2)}</pre></details>)}</section>}
      <div className="mt-4 flex items-center justify-end gap-3 text-sm text-rel-muted"><Button variant="outline" size="sm" disabled={pagina === 1} onClick={() => setPagina(p => p - 1)} aria-label="Página anterior"><ChevronLeft className="h-4 w-4" aria-hidden="true" /></Button><span>Página {pagina}</span><Button variant="outline" size="sm" disabled={!mas} onClick={() => setPagina(p => p + 1)} aria-label="Página siguiente"><ChevronRight className="h-4 w-4" aria-hidden="true" /></Button></div>
    </>}
    </Pestanas>
    <Dialog open={!!editor} onOpenChange={v => { if (!v && !ocupado) { setEditor(null); setVistaRol(null); } }}>
      <DialogContent className="rel-scope grid max-h-[92vh] w-[calc(100%-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden p-0 sm:max-w-5xl">
        <DialogHeader className="border-b border-rel-border px-4 py-5 pr-12 text-left sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-rel-accent-ink">Identidad y acceso</p>
          <DialogTitle className="font-rel-heading text-2xl text-rel-dark">
            {vistaRol ? "Revisa el impacto" : editor?.rol_id ? "Editar rol" : "Crear rol"}
          </DialogTitle>
          <DialogDescription>
            {vistaRol ? "El servidor volverá a comprobar el impacto al guardar." : "Define un nombre y revisa las capacidades de cada módulo antes de conceder acceso."}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 overflow-y-auto px-4 py-5 sm:px-6" style={{ scrollbarGutter: "stable" }}>
          {error ? <p role="alert" className="mb-4 rounded-rel-control bg-rel-danger-subtle p-3 text-sm text-rel-danger">{error}</p> : null}
          {editor && !vistaRol ? (
            <form id="form-rol" className="grid gap-6 lg:grid-cols-[minmax(15rem,0.7fr)_minmax(0,1.6fr)]" onSubmit={e => { e.preventDefault(); ejecutar(async () => setVistaRol(await api.previewRol(editor))); }}>
              <aside className="space-y-4">
                <label className="block text-sm font-semibold">
                  Nombre del rol
                  <Input className="mt-2" autoFocus required minLength={3} maxLength={100} value={editor.nombre} onChange={e => setEditor({ ...editor, nombre: e.target.value })} placeholder="Ej. Encargado de capacitaciones" />
                </label>
                <div className="rounded-rel-card border border-rel-border bg-rel-canvas p-4 text-sm">
                  <p className="font-semibold text-rel-dark">Cómo se conceden</p>
                  <p className="mt-2 leading-6 text-rel-muted">Las capacidades delegables se asignan por empresa. Las protegidas se muestran para dar contexto, pero se administran mediante los roles globales existentes.</p>
                </div>
                <p className="text-xs leading-5 text-rel-muted">Un rol vacío no concede acceso. El contrato y las funcionalidades de la empresa se administran por separado.</p>
              </aside>

              <fieldset className="min-w-0">
                <legend className="sr-only">Permisos del rol</legend>
                <Pestanas
                  etiqueta="Módulos disponibles"
                  aspecto="pildora"
                  valor={moduloSeleccionado ?? ""}
                  alCambiar={setModuloActivo}
                  pestanas={gruposCatalogo.map(g => ({ id: g.modulo, nombre: g.modulo }))}
                >
                <div className="space-y-4">
                  {gruposCatalogo.filter(g => g.modulo === moduloSeleccionado).flatMap(g => g.superficies.map(sup => (
                    <Caja key={`${g.modulo}:${sup.superficie}`} como="section" aire="ninguno" className="overflow-hidden">
                      <div className="border-b border-rel-border bg-rel-surface-subtle px-4 py-3">
                        <h3 className="text-xs font-bold uppercase tracking-wide text-rel-muted">{tituloSuperficie(sup.superficie)}</h3>
                      </div>
                      <div className="divide-y divide-rel-border">
                        {sup.items.map(c => {
                          const seleccionado = editor.permisos.includes(c.clave);
                          return (
                            <div key={c.clave} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                              <div className="min-w-0">
                                <p className="font-semibold text-rel-dark">{c.nombre}</p>
                                <p className="mt-1 text-sm leading-5 text-rel-muted">{c.descripcion}</p>
                                {!c.configurable ? <p className="mt-2 text-xs font-semibold text-warning-ink">Protegido por el motor actual · consulta informativa</p> : null}
                              </div>
                              <div className="flex items-center gap-2">
                                <Switch
                                  checked={seleccionado}
                                  disabled={!c.configurable}
                                  aria-label={`${seleccionado ? "Retirar" : "Conceder"} ${c.nombre}`}
                                  onCheckedChange={(checked) => setEditor({ ...editor, permisos: checked ? [...editor.permisos, c.clave] : editor.permisos.filter(x => x !== c.clave) })}
                                />
                                <span className="w-20 text-xs font-semibold text-rel-muted">{c.configurable ? seleccionado ? "Concedido" : "Sin acceso" : "Protegido"}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </Caja>
                  )))}
                </div>
                </Pestanas>
              </fieldset>
            </form>
          ) : null}
          {vistaRol ? <div className="mx-auto max-w-2xl space-y-4 text-sm"><p className="text-lg font-semibold">{vistaRol.despues.nombre}</p><div className="rounded-rel-control bg-rel-canvas p-4"><p><strong>{vistaRol.afectados.length}</strong> personas con sesiones que se invalidarán</p><p className="mt-2 text-rel-muted">Versión {vistaRol.antes?.version ?? 0} → {vistaRol.despues.version}</p></div><p>Se conceden: {vistaRol.agregados.map(nombrePermiso).join(", ") || "Ninguna capacidad adicional"}.</p><p>Se retiran: {vistaRol.retirados.map(nombrePermiso).join(", ") || "Ninguna capacidad"}.</p><p className="text-rel-muted">El nombre anterior era «{vistaRol.antes?.nombre ?? "Rol nuevo"}». Guardar no activa contratos ni funcionalidades.</p></div> : null}
        </div>

        <DialogFooter className="border-t border-rel-border bg-rel-surface-subtle px-4 py-4 sm:px-6">
          {vistaRol ? <><Button type="button" variant="outline" disabled={ocupado} onClick={e => { e.preventDefault(); setVistaRol(null); setError(null); }}>Volver a editar</Button><Button variant="rel" disabled={ocupado} onClick={guardarRol}>{ocupado ? "Guardando…" : "Confirmar y guardar"}</Button></> : <Button variant="rel" form="form-rol" type="submit" disabled={ocupado}><Eye className="mr-2 h-4 w-4" aria-hidden="true" />Vista previa</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <Dialog open={!!asignacion} onOpenChange={v => { if (!v && !ocupado) { setAsignacion(null); setVistaAsignacion(null); } }}><DialogContent className="rel-scope max-h-[90vh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle>{vistaAsignacion ? "Confirmar asignación" : "Administrar asignación"}</DialogTitle><DialogDescription>Solo afecta a la empresa seleccionada. La persona tendrá que volver a iniciar sesión.</DialogDescription></DialogHeader>{error && <p role="alert" className="text-sm text-rel-danger">{error}</p>}
      {asignacion && !vistaAsignacion && <form id="form-asignacion" className="space-y-4" onSubmit={e => { e.preventDefault(); ejecutar(async () => setVistaAsignacion(await api.previewAsignacion(asignacion))); }}><div><label id="rol-asignacion-label" className="text-sm font-semibold">Rol</label><Select value={asignacion.rol_id ? String(asignacion.rol_id) : undefined} onValueChange={value => setAsignacion({ ...asignacion, rol_id: Number(value) })}><SelectTrigger aria-labelledby="rol-asignacion-label" className={aireCampo}><SelectValue placeholder="Selecciona un rol" /></SelectTrigger><SelectContent>{roles.filter(r => r.version).map(r => <SelectItem key={r.id} value={String(r.id)}>{r.nombre}</SelectItem>)}</SelectContent></Select></div><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Vigente desde<Input className={aireCampo} type="datetime-local" value={fechaLocal(asignacion.valido_desde)} onChange={e => setAsignacion({ ...asignacion, valido_desde: fechaISO(e.target.value) })} /></label><label className="text-sm font-semibold">Vigente hasta<Input className={aireCampo} type="datetime-local" value={fechaLocal(asignacion.valido_hasta)} onChange={e => setAsignacion({ ...asignacion, valido_hasta: fechaISO(e.target.value) })} /></label></div><p className="text-xs text-rel-muted">Fechas en la zona horaria de tu dispositivo. Vacío significa sin límite en ese extremo.</p><Casilla marcada={asignacion.activo} alCambiar={activo => setAsignacion({ ...asignacion, activo })} etiqueta="Asignación activa" /></form>}
      {vistaAsignacion && <div className="space-y-3 rounded-rel-control bg-rel-canvas p-4 text-sm"><p className="font-semibold">{roles.find(r => r.id === vistaAsignacion.despues.rol_id)?.nombre}</p><p>Estado anterior: {vistaAsignacion.antes ? vistaAsignacion.antes.activo ? "Activa" : "Revocada" : "Sin asignación"}</p><p>Nuevo estado: <strong>{vistaAsignacion.despues.activo ? "Activa" : "Revocada"}</strong></p><p>Desde {fecha(vistaAsignacion.despues.valido_desde)} · hasta {fecha(vistaAsignacion.despues.valido_hasta)}</p><p className="text-rel-muted">El permiso requiere contrato vigente y funcionalidad habilitada.</p></div>}
      <DialogFooter>{vistaAsignacion ? <><Button type="button" variant="outline" disabled={ocupado} onClick={e => { e.preventDefault(); setVistaAsignacion(null); setError(null); }}>Volver a editar</Button><Button variant="rel" disabled={ocupado} onClick={guardarAsignacion}>{ocupado ? "Guardando…" : "Confirmar y guardar"}</Button></> : <Button variant="rel" form="form-asignacion" type="submit" disabled={ocupado || !asignacion?.rol_id}>Vista previa</Button>}</DialogFooter></DialogContent></Dialog>
    <Dialog open={!!asignacionPlataforma} onOpenChange={v => { if (!v && !ocupado) { setAsignacionPlataforma(null); setVistaAsignacionPlataforma(null); } }}><DialogContent className="rel-scope max-h-[90vh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle>{vistaAsignacionPlataforma ? "Confirmar acceso personal" : "Asignar rol de plataforma"}</DialogTitle><DialogDescription>Solo concede capacidades de Gestión personal, fuera de cualquier empresa. El cambio requiere renovar la sesión.</DialogDescription></DialogHeader>
      {error && <p role="alert" className="text-sm text-rel-danger">{error}</p>}
      {asignacionPlataforma && !vistaAsignacionPlataforma && <form id="form-asignacion-plataforma" className="space-y-4" onSubmit={e => { e.preventDefault(); ejecutar(async () => setVistaAsignacionPlataforma(await api.previewAsignacionPlataforma(asignacionPlataforma))); }}><div><label id="rol-plataforma-label" className="text-sm font-semibold">Rol de plataforma</label><Select value={asignacionPlataforma.rol_id ? String(asignacionPlataforma.rol_id) : undefined} onValueChange={value => setAsignacionPlataforma({ ...asignacionPlataforma, rol_id: Number(value) })}><SelectTrigger aria-labelledby="rol-plataforma-label" className={aireCampo}><SelectValue placeholder="Selecciona un rol" /></SelectTrigger><SelectContent>{roles.filter(r => r.version && r.permisos.length > 0 && r.permisos.every(p => capacidades.some(c => c.clave === p && c.superficie === "PLATAFORMA" && c.modulo === "GESTION"))).map(r => <SelectItem key={r.id} value={String(r.id)}>{r.nombre}</SelectItem>)}</SelectContent></Select></div><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Vigente desde<Input className={aireCampo} type="datetime-local" value={fechaLocal(asignacionPlataforma.valido_desde)} onChange={e => setAsignacionPlataforma({ ...asignacionPlataforma, valido_desde: fechaISO(e.target.value) })} /></label><label className="text-sm font-semibold">Vigente hasta<Input className={aireCampo} type="datetime-local" value={fechaLocal(asignacionPlataforma.valido_hasta)} onChange={e => setAsignacionPlataforma({ ...asignacionPlataforma, valido_hasta: fechaISO(e.target.value) })} /></label></div><Casilla marcada={asignacionPlataforma.activo} alCambiar={activo => setAsignacionPlataforma({ ...asignacionPlataforma, activo })} etiqueta="Asignación activa" /></form>}
      {vistaAsignacionPlataforma && <div className="space-y-3 rounded-rel-control bg-rel-canvas p-4 text-sm"><p className="font-semibold">{roles.find(r => r.id === vistaAsignacionPlataforma.despues.rol_id)?.nombre}</p><p>Estado anterior: {vistaAsignacionPlataforma.antes ? vistaAsignacionPlataforma.antes.activo ? "Activo" : "Revocado" : "Sin asignación"}</p><p>Nuevo estado: <strong>{vistaAsignacionPlataforma.despues.activo ? "Activo" : "Revocado"}</strong></p><p>Desde {fecha(vistaAsignacionPlataforma.despues.valido_desde)} · hasta {fecha(vistaAsignacionPlataforma.despues.valido_hasta)}</p><p className="text-rel-muted">No afecta las asignaciones ni los contratos de empresa.</p></div>}
      <DialogFooter>{vistaAsignacionPlataforma ? <><Button type="button" variant="outline" disabled={ocupado} onClick={() => setVistaAsignacionPlataforma(null)}>Volver a editar</Button><Button variant="rel" disabled={ocupado} onClick={guardarAsignacionPlataforma}>{ocupado ? "Guardando…" : "Confirmar cambio"}</Button></> : <Button variant="rel" form="form-asignacion-plataforma" type="submit" disabled={ocupado || !asignacionPlataforma?.rol_id}>Vista previa</Button>}</DialogFooter></DialogContent></Dialog>
    <p className="mt-8 text-xs leading-5 text-rel-muted">ABRIL360 · Cada cambio conserva actor, impacto y correlación. Las funcionalidades nuevas requieren implementación; este espacio configura capacidades existentes.</p>
  </div>;
}
