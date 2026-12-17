/** Responsabilidad CX reutilizada en el formulario del servicio y su panel.
 * Las altas usan el catálogo existente; ninguna etiqueta se convierte en un ID.
 */
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Aviso } from "@/shared/ui/Aviso";
import { Casilla } from "@/shared/ui/Casilla";
import { Seleccion } from "@/shared/ui/Seleccion";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { crearAreaCx, listarAreasCx } from "@/services/cxAreasService";
import type { AreaCx, ServicioAreasCx } from "@/types/cxAreas";

export type AsignacionAreasCx = Pick<ServicioAreasCx, "principal_area_id" | "colaboradora_area_ids">;

export default function CamposAreasServicioCx({ valor, alCambiar, iniciales = [], deshabilitado = false, alOcuparse, id = "area-principal" }: {
  valor: AsignacionAreasCx;
  alCambiar: (valor: AsignacionAreasCx) => void;
  iniciales?: AreaCx[];
  deshabilitado?: boolean;
  alOcuparse?: (ocupado: boolean) => void;
  id?: string;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [conocidas, setConocidas] = useState<AreaCx[]>(iniciales);
  const [resultados, setResultados] = useState<number[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [nuevo, setNuevo] = useState<string | null>(null);
  const [creando, setCreando] = useState(false);
  const [errorAlta, setErrorAlta] = useState("");
  const [errorAsignacion, setErrorAsignacion] = useState("");
  const actual = useRef(valor);
  actual.current = valor;
  const semilla = useRef(iniciales);
  const montado = useRef(true);
  const altaAnterior = useRef(false);
  useEffect(() => { montado.current = true; return () => { montado.current = false; }; }, []);
  useEffect(() => { alOcuparse?.(nuevo !== null || creando); }, [nuevo, creando, alOcuparse]);
  const altaActiva = nuevo !== null;
  useEffect(() => {
    if (altaActiva) document.getElementById(`${id}-nueva`)?.focus();
    else if (altaAnterior.current) document.getElementById(id)?.focus();
    altaAnterior.current = altaActiva;
  }, [altaActiva, id]);

  function buscar(texto: string) {
    if (texto !== busqueda) { setCargando(true); setBusqueda(texto); }
  }

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    const timer = setTimeout(() => {
      listarAreasCx({ buscar: busqueda.trim(), activo: true, limite: 50 }).then((pagina) => {
        if (!vigente) return;
        setConocidas((antes) => {
          const elegidas = new Set([actual.current.principal_area_id, ...actual.current.colaboradora_area_ids]);
          // No acumulamos todas las búsquedas de la sesión: solo las 50 opciones
          // de la página y las áreas ya asignadas (máximo 50 en el servidor).
          const mapa = new Map([...semilla.current, ...antes].filter(a => elegidas.has(a.id)).map(a => [a.id, a]));
          pagina.items.forEach(a => mapa.set(a.id, a));
          return [...mapa.values()];
        });
        setResultados(pagina.items.map(a => a.id)); setError("");
      }).catch((e: Error) => { if (vigente) setError(e.message); })
        .finally(() => { if (vigente) setCargando(false); });
    }, busqueda ? 300 : 0);
    return () => { vigente = false; clearTimeout(timer); };
  }, [busqueda, revision]);

  function elegirPrincipal(idArea: number | null) {
    const colaboradoras = valor.colaboradora_area_ids.filter(id => id !== idArea);
    if (colaboradoras.length + Number(idArea !== null) > 50) {
      setErrorAsignacion("Puedes asignar hasta 50 áreas. Retira una colaboradora antes de elegir otra responsable.");
      return;
    }
    setErrorAsignacion("");
    alCambiar({ principal_area_id: idArea, colaboradora_area_ids: colaboradoras });
  }
  function cancelarAlta() {
    setNuevo(null); setErrorAlta("");
  }
  async function crear() {
    if (creando || deshabilitado || nuevo === null) return;
    if (!nuevo.trim()) { setErrorAlta("Escribe el nombre del área."); return; }
    setCreando(true); setErrorAlta("");
    try {
      const area = await crearAreaCx({ nombre: nuevo.trim(), descripcion: null });
      if (!montado.current) return;
      setConocidas(a => [...a.filter(x => x.id !== area.id), area]);
      elegirPrincipal(area.id); setNuevo(null);
    } catch (e) { if (montado.current) setErrorAlta((e as Error).message); }
    finally { if (montado.current) setCreando(false); }
  }
  const ocupada = deshabilitado || creando || nuevo !== null;
  const seleccionadas = conocidas.filter(a => valor.colaboradora_area_ids.includes(a.id));
  const disponibles = conocidas.filter(a => resultados.includes(a.id) && a.activo && a.id !== valor.principal_area_id && !valor.colaboradora_area_ids.includes(a.id));
  return <div className="space-y-4">
    <div>
      <Label htmlFor={id}>Área responsable</Label>
      <Seleccion id={id} valor={valor.principal_area_id === null ? "" : String(valor.principal_area_id)}
        opciones={cargando || error ? [] : [...(!busqueda.trim() ? [{ valor: "", etiqueta: "Sin asignar" }] : []), ...conocidas.filter(a => a.activo && resultados.includes(a.id)).map(a => ({ valor: String(a.id), etiqueta: a.nombre }))]}
        etiquetaSeleccionada={conocidas.find(a => a.id === valor.principal_area_id)?.nombre}
        alCambiar={v => elegirPrincipal(v ? Number(v) : null)} buscable alBuscar={buscar} longitudMaximaBusqueda={80}
        textoBusqueda="Buscar área por nombre…" textoVacio={cargando ? "Buscando áreas…" : "No hay áreas para esta búsqueda"}
        placeholder="Selecciona un área" deshabilitada={ocupada || Boolean(error)} aria-describedby={`${id}-ayuda`}
        registrarNuevo={!error && !cargando ? { etiqueta: "Crear nueva área", alElegir: nombre => { setNuevo(nombre); setErrorAlta(""); } } : undefined} />
      <p id={`${id}-ayuda`} className="mt-2 text-sm text-rel-muted">El área principal de tu empresa encargada de este servicio. Puedes dejarla sin asignar.</p>
    </div>
    {cargando ? <p role="status" className="text-sm text-rel-muted">Buscando áreas…</p> : null}
    {errorAsignacion ? <p role="alert" className="text-sm text-rel-danger">{errorAsignacion}</p> : null}
    {error ? <Aviso titulo="No pudimos cargar las áreas" acciones={<Button type="button" variant="relOutline" size="sm" onClick={() => setRevision(n => n + 1)}>Reintentar</Button>}>{error}</Aviso> : null}
    {nuevo !== null ? <fieldset className="space-y-3 rounded-rel-card border border-rel-border p-4" disabled={creando || deshabilitado}>
      <legend className="px-1 font-semibold text-rel-dark">Nueva área de la empresa</legend>
      <Label htmlFor={`${id}-nueva`}>Nombre del área *</Label>
      <Input id={`${id}-nueva`} autoFocus maxLength={160} value={nuevo} aria-invalid={Boolean(errorAlta)} aria-describedby={errorAlta ? `${id}-error-alta` : undefined}
        onChange={e => setNuevo(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); void crear(); } if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancelarAlta(); } }} />
      <p className="text-sm text-rel-muted">Se añadirá al catálogo de áreas. La asignación se confirma al guardar el servicio.</p>
      {errorAlta ? <p id={`${id}-error-alta`} role="alert" className="text-sm text-rel-danger">{errorAlta}</p> : null}
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="relOutline" disabled={creando} onClick={cancelarAlta}>Cancelar creación</Button>
        <Button type="button" variant="rel" disabled={creando} onClick={() => void crear()}>{creando ? "Creando…" : "Crear área"}</Button>
      </div>
    </fieldset> : null}
    <div className="space-y-3">
      <h3 className="font-semibold text-rel-dark">Áreas colaboradoras <span className="font-normal text-rel-muted">(opcional)</span></h3>
      <Label htmlFor={`${id}-buscar`}>Buscar otras áreas</Label>
      <Input id={`${id}-buscar`} type="search" value={busqueda} maxLength={80} disabled={ocupada || Boolean(error)} onChange={e => buscar(e.target.value)} />
      {seleccionadas.map(a => <Casilla key={a.id} marcada deshabilitada={ocupada} etiqueta={a.nombre} claseEtiqueta="rounded-rel-card border border-rel-border p-3"
        alCambiar={() => alCambiar({ ...valor, colaboradora_area_ids: valor.colaboradora_area_ids.filter(id => id !== a.id) })} />)}
      {!cargando && !error && disponibles.length === 0 ? <EstadoVacio escena="ninguna" className="px-4 py-4"
        titulo={busqueda ? "No hay otras áreas para esta búsqueda" : "No hay otras áreas disponibles"}
        descripcion="Puedes buscar por nombre o crear un área desde la lista de área responsable."
        accion={busqueda ? <Button type="button" variant="relGhost" size="sm" disabled={ocupada} onClick={() => buscar("")}>Limpiar búsqueda</Button> : undefined} /> : null}
      {disponibles.map(a => <Casilla key={a.id} marcada={false} deshabilitada={ocupada || Boolean(error) || cargando || valor.colaboradora_area_ids.length + Number(valor.principal_area_id !== null) >= 50}
        etiqueta={a.nombre} claseEtiqueta="rounded-rel-card border border-rel-border p-3"
        alCambiar={() => alCambiar({ ...valor, colaboradora_area_ids: [...valor.colaboradora_area_ids, a.id] })} />)}
    </div>
  </div>;
}
