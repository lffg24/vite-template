import { useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import { Plus, RefreshCw, Save, Settings2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { Desplegable } from "@/shared/ui/Desplegable";
import { Pill } from "@/shared/ui/Pill";
import { Panel } from "@/shared/ui/Panel";
import { OpcionesExcluyentes } from "@/shared/ui/OpcionesExcluyentes";
import { actualizarConfiguracionGestion, obtenerConfiguracionGestion } from "@/features/gestion/api";
import type { CampoConfiguradoGestion, ConfiguracionGestion, DefinicionGestion } from "@/features/gestion/types";

const CATEGORIAS = ["POR_HACER", "EN_CURSO", "HECHO"] as const;
const TIPOS_CAMPO: Array<CampoConfiguradoGestion["tipo"]> = [
  "texto", "texto_largo", "numero", "fecha", "booleano", "seleccion", "seleccion_multiple", "evidencia",
];
const CONDICIONES = [
  ["campo_requerido", "Campo requerido"],
  ["comentario_requerido", "Comentario requerido"],
  ["responsable_asignado", "Responsable asignado"],
] as const;

function mensajeError(error: unknown) {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (error.response?.status === 403) return "No tienes permiso para configurar este espacio.";
    if (error.response?.status === 409) return "Otra persona guardó cambios primero. Recarga la configuración antes de volver a editar.";
  }
  return error instanceof Error ? error.message : "No pudimos guardar la configuración.";
}

function listaOpciones(valor: string) {
  return valor.split(/[,\n]/).map((opcion) => opcion.trim()).filter(Boolean);
}

function clonar(definicion: DefinicionGestion): DefinicionGestion {
  return structuredClone(definicion);
}

export function ConfiguracionEspacioDialog({
  abierto,
  alCambiar,
  alGuardar,
  espacioId,
}: {
  abierto: boolean;
  alCambiar: (abierto: boolean) => void;
  alGuardar?: (configuracion: ConfiguracionGestion) => void;
  espacioId: string;
}) {
  const [configuracion, setConfiguracion] = useState<ConfiguracionGestion | null>(null);
  const [borrador, setBorrador] = useState<DefinicionGestion | null>(null);
  const [tipoFlujo, setTipoFlujo] = useState("");
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recargaNecesaria, setRecargaNecesaria] = useState(false);
  const [revision, setRevision] = useState(0);
  const [nuevoTipoCodigo, setNuevoTipoCodigo] = useState("");
  const [nuevoTipoNombre, setNuevoTipoNombre] = useState("");
  const [padreNuevo, setPadreNuevo] = useState("");
  const [hijoNuevo, setHijoNuevo] = useState("");
  const [nuevoCampo, setNuevoCampo] = useState({ codigo: "", etiqueta: "", tipo: "texto" as CampoConfiguradoGestion["tipo"], opciones: "" });
  const [tipoCampoNuevo, setTipoCampoNuevo] = useState("");
  const [nuevoEstado, setNuevoEstado] = useState({ codigo: "", nombre: "", categoria: "EN_CURSO" as typeof CATEGORIAS[number] });
  const [nuevaTransicion, setNuevaTransicion] = useState({ desde: "", hacia: "" });

  useEffect(() => {
    if (!abierto || !espacioId) return;
    const controller = new AbortController();
    setCargando(true);
    setError(null);
    setRecargaNecesaria(false);
    setConfiguracion(null);
    setBorrador(null);
    obtenerConfiguracionGestion(espacioId, controller.signal)
      .then((respuesta) => {
        if (controller.signal.aborted) return;
        const definicion = clonar(respuesta.definicion);
        setConfiguracion(respuesta);
        setBorrador(definicion);
        setTipoFlujo((actual) => definicion.flujos.some((flujo) => flujo.tipo === actual) ? actual : definicion.tipos[0]?.codigo ?? "");
        setTipoCampoNuevo(definicion.tipos.find((tipo) => !tipo.archivado)?.codigo ?? "");
      })
      .catch((e: unknown) => { if (!controller.signal.aborted) setError(mensajeError(e)); })
      .finally(() => { if (!controller.signal.aborted) setCargando(false); });
    return () => controller.abort();
  }, [abierto, espacioId, revision]);

  const tiposActivos = useMemo(() => borrador?.tipos.filter((tipo) => !tipo.archivado) ?? [], [borrador]);
  const flujoActual = borrador?.flujos.find((flujo) => flujo.tipo === tipoFlujo);

  function cambiarDefinicion(actualizar: (actual: DefinicionGestion) => DefinicionGestion) {
    setError(null);
    setRecargaNecesaria(false);
    setBorrador((actual) => actual ? actualizar(actual) : actual);
  }

  async function guardar() {
    if (!configuracion || !borrador) return;
    setGuardando(true);
    setError(null);
    try {
      const respuesta = await actualizarConfiguracionGestion(espacioId, configuracion.version, borrador);
      setConfiguracion(respuesta);
      setBorrador(clonar(respuesta.definicion));
      alGuardar?.(respuesta);
    } catch (e) {
      setError(mensajeError(e));
      setRecargaNecesaria(isAxiosError(e) && e.response?.status === 409);
    }
    finally { setGuardando(false); }
  }

  function agregarTipo() {
    if (!borrador) return;
    const codigo = nuevoTipoCodigo.trim().toUpperCase().replaceAll(" ", "_");
    if (!/^[A-Z][A-Z0-9_]{0,63}$/.test(codigo) || !nuevoTipoNombre.trim() || borrador.tipos.some((tipo) => tipo.codigo === codigo)) {
      setError("Usa un código único en mayúsculas, que empiece por letra, y un nombre para el tipo.");
      return;
    }
    const orden = Math.max(-1, ...borrador.tipos.map((tipo) => tipo.orden)) + 1;
    const tipo = { codigo, nombre: nuevoTipoNombre.trim(), es_subtarea: false, archivado: false, orden };
    const flujo = {
      tipo: codigo,
      permite_cerrar_con_hijos: false,
      estados: [{ codigo: "POR_HACER", nombre: "Por hacer", categoria: "POR_HACER" as const, inicial: true, archivado: false, orden: 0 }],
      transiciones: [],
    };
    cambiarDefinicion((actual) => ({ ...actual, tipos: [...actual.tipos, tipo], flujos: [...actual.flujos, flujo] }));
    setTipoFlujo(codigo);
    setNuevoTipoCodigo(""); setNuevoTipoNombre(""); setError(null);
  }

  function agregarJerarquia() {
    if (!borrador || !padreNuevo || !hijoNuevo || padreNuevo === hijoNuevo) return;
    if (borrador.jerarquia.some((relacion) => relacion.padre === padreNuevo && relacion.hijo === hijoNuevo)) return;
    cambiarDefinicion((actual) => ({ ...actual, jerarquia: [...actual.jerarquia, { padre: padreNuevo, hijo: hijoNuevo }] }));
    setPadreNuevo(""); setHijoNuevo("");
  }

  function agregarCampo() {
    if (!borrador) return;
    const codigo = nuevoCampo.codigo.trim().toLowerCase().replaceAll(" ", "_");
    if (!/^[a-z][a-z0-9_]{0,63}$/.test(codigo) || !nuevoCampo.etiqueta.trim() || borrador.campos.some((campo) => campo.codigo === codigo)) {
      setError("Usa un código único en minúsculas, que empiece por letra, y una etiqueta para el campo.");
      return;
    }
    if (["seleccion", "seleccion_multiple"].includes(nuevoCampo.tipo) && !listaOpciones(nuevoCampo.opciones).length) {
      setError("Agrega al menos una opción para este tipo de campo.");
      return;
    }
    const campo: CampoConfiguradoGestion = {
      codigo, etiqueta: nuevoCampo.etiqueta.trim(), tipo: nuevoCampo.tipo,
      opciones: ["seleccion", "seleccion_multiple"].includes(nuevoCampo.tipo) ? listaOpciones(nuevoCampo.opciones) : null,
      archivado: false,
      orden: Math.max(-1, ...borrador.campos.map((item) => item.orden)) + 1,
      asignaciones: tipoCampoNuevo ? [{ tipo: tipoCampoNuevo, requerido: false, orden: 0 }] : [],
    };
    cambiarDefinicion((actual) => ({ ...actual, campos: [...actual.campos, campo] }));
    setNuevoCampo({ codigo: "", etiqueta: "", tipo: "texto", opciones: "" }); setError(null);
  }

  function agregarEstado() {
    if (!borrador || !flujoActual) return;
    const codigo = nuevoEstado.codigo.trim().toUpperCase().replaceAll(" ", "_");
    if (!/^[A-Z][A-Z0-9_]{0,63}$/.test(codigo) || !nuevoEstado.nombre.trim() || flujoActual.estados.some((estado) => estado.codigo === codigo)) {
      setError("Usa un código único en mayúsculas, que empiece por letra, y un nombre para el estado.");
      return;
    }
    const orden = Math.max(-1, ...flujoActual.estados.map((estado) => estado.orden)) + 1;
    cambiarDefinicion((actual) => ({ ...actual, flujos: actual.flujos.map((flujo) => flujo.tipo === tipoFlujo ? {
      ...flujo,
      estados: [...flujo.estados, { ...nuevoEstado, codigo, nombre: nuevoEstado.nombre.trim(), inicial: false, archivado: false, orden }],
    } : flujo) }));
    setNuevoEstado({ codigo: "", nombre: "", categoria: "EN_CURSO" }); setError(null);
  }

  function agregarTransicion() {
    if (!flujoActual || !nuevaTransicion.desde || !nuevaTransicion.hacia || nuevaTransicion.desde === nuevaTransicion.hacia) return;
    if (flujoActual.transiciones.some((transicion) => transicion.desde === nuevaTransicion.desde && transicion.hacia === nuevaTransicion.hacia)) return;
    cambiarDefinicion((actual) => ({ ...actual, flujos: actual.flujos.map((flujo) => flujo.tipo === tipoFlujo ? {
      ...flujo,
      transiciones: [...flujo.transiciones, { ...nuevaTransicion, condiciones: {} }],
    } : flujo) }));
    setNuevaTransicion({ desde: "", hacia: "" });
  }

  return <Dialog open={abierto} onOpenChange={alCambiar}>
    <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-5xl">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2"><Settings2 aria-hidden="true" className="size-5 text-rel-primary" />Configuración del espacio</DialogTitle>
        <DialogDescription>Define tipos, subtareas, campos y flujos. Cada guardado envía la definición completa con su versión actual.</DialogDescription>
      </DialogHeader>

      {error && borrador ? <Aviso titulo="No se pudo guardar la configuración" acciones={recargaNecesaria ? <Button type="button" size="sm" variant="relOutline" onClick={() => setRevision((valor) => valor + 1)}><RefreshCw aria-hidden="true" />Recargar</Button> : undefined}>{error}</Aviso> : null}
      {cargando ? <p role="status" className="py-10 text-center text-sm text-rel-muted">Cargando configuración…</p> : null}
      {!cargando && !borrador ? <div className="space-y-3"><EstadoError error={error} reintentar={() => setRevision((valor) => valor + 1)} /></div> : null}

      {borrador ? <div className="space-y-5">
        {configuracion ? <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-rel-muted">Versión de configuración <strong className="text-rel-dark">{configuracion.version}</strong></p><Pill tono="info">Se guarda como una operación atómica</Pill></div> : null}

        <Panel titulo="Tipos y subtareas" descripcion="Los códigos son permanentes. Si un tipo ya no se usa, archívalo; conserva su historial." icono={Settings2}>
          <div className="mb-4 grid gap-3 sm:grid-cols-[8rem_1fr_auto] sm:items-end">
            <div className="space-y-2"><Label htmlFor="gt-profundidad">Profundidad máxima</Label><Desplegable id="gt-profundidad" value={String(borrador.profundidad_maxima)} onChange={(evento) => cambiarDefinicion((actual) => ({ ...actual, profundidad_maxima: Number(evento.target.value) }))}>{[1, 2, 3, 4].map((nivel) => <option key={nivel} value={nivel}>{nivel} niveles</option>)}</Desplegable></div>
            <p className="text-sm text-rel-muted sm:pb-2">Una subtarea requiere al menos un tipo padre permitido. La validación final ocurre también en el servidor.</p>
          </div>
          <div className="space-y-3">
            {borrador.tipos.map((tipo) => <Caja key={tipo.codigo} papel="fila" className="grid gap-3 sm:grid-cols-[8rem_minmax(10rem,1fr)_auto_auto] sm:items-end">
              <div><p className="font-mono text-xs text-rel-muted">{tipo.codigo}</p><p className="text-xs text-rel-muted">Orden {tipo.orden + 1}</p></div>
              <div className="space-y-1"><Label htmlFor={`gt-tipo-${tipo.codigo}`}>Nombre</Label><Input id={`gt-tipo-${tipo.codigo}`} value={tipo.nombre} maxLength={120} onChange={(evento) => cambiarDefinicion((actual) => ({ ...actual, tipos: actual.tipos.map((item) => item.codigo === tipo.codigo ? { ...item, nombre: evento.target.value } : item) }))} /></div>
              <label className="flex min-h-11 items-center gap-2 text-sm"><Checkbox checked={tipo.es_subtarea} onCheckedChange={(marcado) => cambiarDefinicion((actual) => ({ ...actual, tipos: actual.tipos.map((item) => item.codigo === tipo.codigo ? { ...item, es_subtarea: marcado === true } : item) }))} />Subtarea</label>
              <label className="flex min-h-11 items-center gap-2 text-sm"><Checkbox checked={tipo.archivado} onCheckedChange={(marcado) => cambiarDefinicion((actual) => ({ ...actual, tipos: actual.tipos.map((item) => item.codigo === tipo.codigo ? { ...item, archivado: marcado === true } : item) }))} />Archivado</label>
            </Caja>)}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-[10rem_1fr_auto] sm:items-end">
            <div className="space-y-2"><Label htmlFor="gt-nuevo-tipo-codigo">Código del tipo</Label><Input id="gt-nuevo-tipo-codigo" value={nuevoTipoCodigo} maxLength={64} onChange={(evento) => setNuevoTipoCodigo(evento.target.value)} placeholder="AUDITORIA" /></div>
            <div className="space-y-2"><Label htmlFor="gt-nuevo-tipo-nombre">Nombre del tipo</Label><Input id="gt-nuevo-tipo-nombre" value={nuevoTipoNombre} maxLength={120} onChange={(evento) => setNuevoTipoNombre(evento.target.value)} placeholder="Auditoría" /></div>
            <Button type="button" variant="relOutline" onClick={agregarTipo}><Plus aria-hidden="true" />Agregar tipo</Button>
          </div>
          <div className="mt-5 space-y-3">
            <h3 className="font-semibold text-rel-dark">Jerarquía permitida</h3>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <div className="space-y-2"><Label htmlFor="gt-padre">Tipo padre</Label><Desplegable id="gt-padre" value={padreNuevo} onChange={(evento) => setPadreNuevo(evento.target.value)}><option value="">Seleccionar tipo padre</option>{tiposActivos.map((tipo) => <option key={tipo.codigo} value={tipo.codigo}>{tipo.nombre}</option>)}</Desplegable></div>
              <div className="space-y-2"><Label htmlFor="gt-hijo">Tipo hijo</Label><Desplegable id="gt-hijo" value={hijoNuevo} onChange={(evento) => setHijoNuevo(evento.target.value)}><option value="">Seleccionar tipo hijo</option>{tiposActivos.map((tipo) => <option key={tipo.codigo} value={tipo.codigo}>{tipo.nombre}</option>)}</Desplegable></div>
              <Button type="button" variant="relOutline" onClick={agregarJerarquia} disabled={!padreNuevo || !hijoNuevo || padreNuevo === hijoNuevo}><Plus aria-hidden="true" />Permitir</Button>
            </div>
            <ul className="flex flex-wrap gap-2">{borrador.jerarquia.map((relacion) => <li key={`${relacion.padre}-${relacion.hijo}`} className="flex items-center gap-1"><Pill tono="neutro">{relacion.padre} → {relacion.hijo}</Pill><Button type="button" size="sm" variant="relGhost" aria-label={`Quitar relación ${relacion.padre} a ${relacion.hijo}`} onClick={() => cambiarDefinicion((actual) => ({ ...actual, jerarquia: actual.jerarquia.filter((item) => item.padre !== relacion.padre || item.hijo !== relacion.hijo) }))}><Trash2 aria-hidden="true" /></Button></li>)}</ul>
          </div>
        </Panel>

        <Panel titulo="Campos configurables" descripcion="Los códigos se mantienen y los campos se archivan para preservar los valores existentes." icono={Settings2}>
          <div className="space-y-3">
            {borrador.campos.map((campo) => <Caja key={campo.codigo} papel="caja" className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-[9rem_1fr_11rem_auto] sm:items-end">
                <div><p className="font-mono text-xs text-rel-muted">{campo.codigo}</p></div>
                <div className="space-y-1"><Label htmlFor={`gt-campo-etiqueta-${campo.codigo}`}>Etiqueta</Label><Input id={`gt-campo-etiqueta-${campo.codigo}`} value={campo.etiqueta} maxLength={160} onChange={(evento) => cambiarDefinicion((actual) => ({ ...actual, campos: actual.campos.map((item) => item.codigo === campo.codigo ? { ...item, etiqueta: evento.target.value } : item) }))} /></div>
                <div className="space-y-1"><Label htmlFor={`gt-campo-tipo-${campo.codigo}`}>Tipo de dato</Label><Desplegable id={`gt-campo-tipo-${campo.codigo}`} value={campo.tipo} onChange={(evento) => { const tipo = evento.target.value as CampoConfiguradoGestion["tipo"]; cambiarDefinicion((actual) => ({ ...actual, campos: actual.campos.map((item) => item.codigo === campo.codigo ? { ...item, tipo, opciones: ["seleccion", "seleccion_multiple"].includes(tipo) ? item.opciones ?? [] : null } : item) })); }}>{TIPOS_CAMPO.map((tipo) => <option key={tipo} value={tipo}>{tipo.replaceAll("_", " ")}</option>)}</Desplegable></div>
                <label className="flex min-h-11 items-center gap-2 text-sm"><Checkbox checked={campo.archivado} onCheckedChange={(marcado) => cambiarDefinicion((actual) => ({ ...actual, campos: actual.campos.map((item) => item.codigo === campo.codigo ? { ...item, archivado: marcado === true } : item) }))} />Archivado</label>
              </div>
              {["seleccion", "seleccion_multiple"].includes(campo.tipo) ? <div className="space-y-1"><Label htmlFor={`gt-campo-opciones-${campo.codigo}`}>Opciones (una por línea o separadas por coma)</Label><Textarea id={`gt-campo-opciones-${campo.codigo}`} value={(campo.opciones ?? []).join("\n")} onChange={(evento) => cambiarDefinicion((actual) => ({ ...actual, campos: actual.campos.map((item) => item.codigo === campo.codigo ? { ...item, opciones: listaOpciones(evento.target.value) } : item) }))} /></div> : null}
              <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-rel-border pt-3">
                {tiposActivos.map((tipo) => {
                  const asignacion = campo.asignaciones.find((item) => item.tipo === tipo.codigo);
                  return <div key={tipo.codigo} className="flex items-center gap-2 text-sm">
                    <Checkbox id={`gt-asigna-${campo.codigo}-${tipo.codigo}`} checked={Boolean(asignacion)} onCheckedChange={(marcado) => cambiarDefinicion((actual) => ({ ...actual, campos: actual.campos.map((item) => item.codigo !== campo.codigo ? item : { ...item, asignaciones: marcado === true ? [...item.asignaciones.filter((a) => a.tipo !== tipo.codigo), { tipo: tipo.codigo, requerido: false, orden: item.asignaciones.length }] : item.asignaciones.filter((a) => a.tipo !== tipo.codigo) }) }))} />
                    <Label htmlFor={`gt-asigna-${campo.codigo}-${tipo.codigo}`} className="font-normal">{tipo.nombre}</Label>
                    {asignacion ? <label className="flex items-center gap-1.5 text-xs text-rel-muted"><Checkbox checked={asignacion.requerido} onCheckedChange={(marcado) => cambiarDefinicion((actual) => ({ ...actual, campos: actual.campos.map((item) => item.codigo !== campo.codigo ? item : { ...item, asignaciones: item.asignaciones.map((a) => a.tipo === tipo.codigo ? { ...a, requerido: marcado === true } : a) }) }))} />Requerido</label> : null}
                  </div>;
                })}
              </div>
            </Caja>)}
          </div>
          <Caja tono="hundida" className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="space-y-1"><Label htmlFor="gt-campo-nuevo-codigo">Código del campo</Label><Input id="gt-campo-nuevo-codigo" value={nuevoCampo.codigo} maxLength={64} onChange={(evento) => setNuevoCampo((actual) => ({ ...actual, codigo: evento.target.value }))} placeholder="fecha_revision" /></div>
            <div className="space-y-1"><Label htmlFor="gt-campo-nuevo-etiqueta">Etiqueta</Label><Input id="gt-campo-nuevo-etiqueta" value={nuevoCampo.etiqueta} maxLength={160} onChange={(evento) => setNuevoCampo((actual) => ({ ...actual, etiqueta: evento.target.value }))} placeholder="Fecha de revisión" /></div>
            <div className="space-y-1"><Label htmlFor="gt-campo-nuevo-tipo">Tipo de dato</Label><Desplegable id="gt-campo-nuevo-tipo" value={nuevoCampo.tipo} onChange={(evento) => setNuevoCampo((actual) => ({ ...actual, tipo: evento.target.value as CampoConfiguradoGestion["tipo"] }))}>{TIPOS_CAMPO.map((tipo) => <option key={tipo} value={tipo}>{tipo.replaceAll("_", " ")}</option>)}</Desplegable></div>
            <div className="space-y-1"><Label htmlFor="gt-campo-asignar-tipo">Asignar a tipo de issue</Label><Desplegable id="gt-campo-asignar-tipo" value={tipoCampoNuevo} onChange={(evento) => setTipoCampoNuevo(evento.target.value)}><option value="">Sin asignar</option>{tiposActivos.map((tipo) => <option key={tipo.codigo} value={tipo.codigo}>{tipo.nombre}</option>)}</Desplegable></div>
            {["seleccion", "seleccion_multiple"].includes(nuevoCampo.tipo) ? <div className="space-y-1 sm:col-span-2"><Label htmlFor="gt-campo-nuevo-opciones">Opciones</Label><Textarea id="gt-campo-nuevo-opciones" value={nuevoCampo.opciones} onChange={(evento) => setNuevoCampo((actual) => ({ ...actual, opciones: evento.target.value }))} placeholder="Opción A\nOpción B" /></div> : null}
            <div className="sm:col-span-2"><Button type="button" variant="relOutline" onClick={agregarCampo}><Plus aria-hidden="true" />Agregar campo</Button></div>
          </Caja>
        </Panel>

        <Panel titulo="Flujos de trabajo" descripcion="Cada tipo mantiene su propio flujo. Los estados se archivan; sus referencias e historial no se borran." icono={Settings2}>
          <div className="max-w-md space-y-2"><Label htmlFor="gt-tipo-flujo">Tipo de issue</Label><Desplegable id="gt-tipo-flujo" value={tipoFlujo} onChange={(evento) => setTipoFlujo(evento.target.value)}>{borrador.tipos.map((tipo) => <option key={tipo.codigo} value={tipo.codigo}>{tipo.nombre}{tipo.archivado ? " (archivado)" : ""}</option>)}</Desplegable></div>
          {flujoActual ? <div className="mt-4 space-y-4">
            <label className="flex items-center gap-2 text-sm"><Checkbox checked={Boolean(flujoActual.permite_cerrar_con_hijos)} onCheckedChange={(marcado) => cambiarDefinicion((actual) => ({ ...actual, flujos: actual.flujos.map((flujo) => flujo.tipo === tipoFlujo ? { ...flujo, permite_cerrar_con_hijos: marcado === true } : flujo) }))} />Permitir cerrar issues padre con subtareas abiertas</label>
            <div className="max-w-md space-y-2"><Label htmlFor={`gt-estado-inicial-${tipoFlujo}`}>Estado inicial</Label><Desplegable id={`gt-estado-inicial-${tipoFlujo}`} value={flujoActual.estados.find((estado) => estado.inicial)?.codigo ?? ""} onChange={(evento) => cambiarDefinicion((actual) => ({ ...actual, flujos: actual.flujos.map((flujo) => flujo.tipo !== tipoFlujo ? flujo : { ...flujo, estados: flujo.estados.map((estado) => ({ ...estado, inicial: estado.codigo === evento.target.value })) }) }))}>{flujoActual.estados.filter((estado) => !estado.archivado).map((estado) => <option key={estado.codigo} value={estado.codigo}>{estado.nombre}</option>)}</Desplegable></div>
            <div className="space-y-3">{flujoActual.estados.map((estado) => <Caja key={estado.codigo} papel="fila" className="grid gap-3 sm:grid-cols-[8rem_minmax(9rem,1fr)_10rem_auto] sm:items-end">
              <div className="font-mono text-xs text-rel-muted">{estado.codigo}</div>
              <div className="space-y-1"><Label htmlFor={`gt-estado-nombre-${estado.codigo}`}>Nombre</Label><Input id={`gt-estado-nombre-${estado.codigo}`} value={estado.nombre} maxLength={120} onChange={(evento) => cambiarDefinicion((actual) => ({ ...actual, flujos: actual.flujos.map((flujo) => flujo.tipo !== tipoFlujo ? flujo : { ...flujo, estados: flujo.estados.map((item) => item.codigo === estado.codigo ? { ...item, nombre: evento.target.value } : item) }) }))} /></div>
              <div className="space-y-1"><Label htmlFor={`gt-estado-categoria-${estado.codigo}`}>Categoría</Label><Desplegable id={`gt-estado-categoria-${estado.codigo}`} value={estado.categoria} onChange={(evento) => cambiarDefinicion((actual) => ({ ...actual, flujos: actual.flujos.map((flujo) => flujo.tipo !== tipoFlujo ? flujo : { ...flujo, estados: flujo.estados.map((item) => item.codigo === estado.codigo ? { ...item, categoria: evento.target.value as typeof CATEGORIAS[number] } : item) }) }))}>{CATEGORIAS.map((categoria) => <option key={categoria} value={categoria}>{categoria.replaceAll("_", " ")}</option>)}</Desplegable></div>
              <label className="flex min-h-11 items-center gap-2 text-sm"><Checkbox checked={estado.archivado} disabled={estado.inicial} onCheckedChange={(marcado) => cambiarDefinicion((actual) => ({ ...actual, flujos: actual.flujos.map((flujo) => flujo.tipo !== tipoFlujo ? flujo : { ...flujo, estados: flujo.estados.map((item) => item.codigo === estado.codigo ? { ...item, archivado: marcado === true } : item) }) }))} />Archivado</label>
            </Caja>)}</div>
            <Caja tono="hundida" className="grid gap-3 sm:grid-cols-[9rem_1fr_10rem_auto] sm:items-end">
              <div className="space-y-1"><Label htmlFor="gt-estado-nuevo-codigo">Código</Label><Input id="gt-estado-nuevo-codigo" value={nuevoEstado.codigo} maxLength={64} onChange={(evento) => setNuevoEstado((actual) => ({ ...actual, codigo: evento.target.value }))} placeholder="EN_REVISION" /></div>
              <div className="space-y-1"><Label htmlFor="gt-estado-nuevo-nombre">Nombre</Label><Input id="gt-estado-nuevo-nombre" value={nuevoEstado.nombre} maxLength={120} onChange={(evento) => setNuevoEstado((actual) => ({ ...actual, nombre: evento.target.value }))} placeholder="En revisión" /></div>
              <div className="space-y-1"><Label htmlFor="gt-estado-nuevo-categoria">Categoría</Label><Desplegable id="gt-estado-nuevo-categoria" value={nuevoEstado.categoria} onChange={(evento) => setNuevoEstado((actual) => ({ ...actual, categoria: evento.target.value as typeof CATEGORIAS[number] }))}>{CATEGORIAS.map((categoria) => <option key={categoria} value={categoria}>{categoria.replaceAll("_", " ")}</option>)}</Desplegable></div>
              <Button type="button" variant="relOutline" onClick={agregarEstado}><Plus aria-hidden="true" />Agregar estado</Button>
            </Caja>
            <div className="space-y-3 border-t border-rel-border pt-4">
              <h3 className="font-semibold text-rel-dark">Transiciones permitidas</h3>
              {flujoActual.transiciones.map((transicion) => (
                <Caja key={`${transicion.desde}-${transicion.hacia}`} papel="fila" className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-rel-dark">
                      {flujoActual.estados.find((estado) => estado.codigo === transicion.desde)?.nombre ?? transicion.desde}
                      {" → "}
                      {flujoActual.estados.find((estado) => estado.codigo === transicion.hacia)?.nombre ?? transicion.hacia}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="relGhost"
                      aria-label={`Quitar transición ${transicion.desde} a ${transicion.hacia}`}
                      onClick={() => cambiarDefinicion((actual) => ({
                        ...actual,
                        flujos: actual.flujos.map((flujo) => flujo.tipo !== tipoFlujo ? flujo : {
                          ...flujo,
                          transiciones: flujo.transiciones.filter((item) => item.desde !== transicion.desde || item.hacia !== transicion.hacia),
                        }),
                      }))}
                    ><Trash2 aria-hidden="true" />Quitar</Button>
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    {CONDICIONES.map(([codigo, etiqueta]) => (
                      <label key={codigo} className="flex items-center gap-2 text-xs text-rel-muted">
                        <Checkbox
                          checked={Boolean(transicion.condiciones?.[codigo])}
                          onCheckedChange={(marcado) => cambiarDefinicion((actual) => ({
                            ...actual,
                            flujos: actual.flujos.map((flujo) => flujo.tipo !== tipoFlujo ? flujo : {
                              ...flujo,
                              transiciones: flujo.transiciones.map((item) => item.desde !== transicion.desde || item.hacia !== transicion.hacia
                                ? item
                                : { ...item, condiciones: { ...item.condiciones, [codigo]: marcado === true } }),
                            }),
                          }))}
                        />
                        {etiqueta}
                      </label>
                    ))}
                  </div>
                </Caja>
              ))}
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <div className="space-y-1"><Label htmlFor="gt-transicion-desde">Desde</Label><Desplegable id="gt-transicion-desde" value={nuevaTransicion.desde} onChange={(evento) => setNuevaTransicion((actual) => ({ ...actual, desde: evento.target.value }))}><option value="">Seleccionar estado</option>{flujoActual.estados.filter((estado) => !estado.archivado).map((estado) => <option key={estado.codigo} value={estado.codigo}>{estado.nombre}</option>)}</Desplegable></div>
                <div className="space-y-1"><Label htmlFor="gt-transicion-hacia">Hacia</Label><Desplegable id="gt-transicion-hacia" value={nuevaTransicion.hacia} onChange={(evento) => setNuevaTransicion((actual) => ({ ...actual, hacia: evento.target.value }))}><option value="">Seleccionar estado</option>{flujoActual.estados.filter((estado) => !estado.archivado).map((estado) => <option key={estado.codigo} value={estado.codigo}>{estado.nombre}</option>)}</Desplegable></div>
                <Button type="button" variant="relOutline" onClick={agregarTransicion} disabled={!nuevaTransicion.desde || !nuevaTransicion.hacia || nuevaTransicion.desde === nuevaTransicion.hacia}><Plus aria-hidden="true" />Agregar transición</Button>
              </div>
            </div>
          </div> : null}
        </Panel>
      </div> : null}

      <DialogFooter className="sticky bottom-0 -mx-6 border-t border-rel-border bg-rel-surface px-6 py-3 sm:-mx-6 sm:px-6">
        <Button type="button" variant="relOutline" onClick={() => alCambiar(false)} disabled={guardando}>Cerrar</Button>
        <Button type="button" variant="rel" onClick={() => void guardar()} disabled={guardando || cargando || !borrador || !configuracion}><Save aria-hidden="true" />{guardando ? "Guardando…" : "Guardar configuración"}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

function EstadoError({ error, reintentar }: { error: string | null; reintentar: () => void }) {
  return <div className="flex flex-col items-center gap-3 py-8 text-center">
    <p className="text-sm text-rel-muted">{error ?? "No se pudo cargar el esquema del espacio."}</p>
    <Button type="button" variant="relOutline" onClick={reintentar}><RefreshCw aria-hidden="true" />Volver a intentar</Button>
  </div>;
}
