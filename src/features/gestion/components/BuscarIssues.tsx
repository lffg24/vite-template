import { useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import { AlarmClock, CircleCheckBig, Download, ListFilter, UserX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { Casilla } from "@/shared/ui/Casilla";
import { DatePicker } from "@/shared/ui/DatePicker";
import { Desplegable } from "@/shared/ui/Desplegable";
import { SinResultados } from "@/shared/ui/EstadoVacio";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { Pill } from "@/shared/ui/Pill";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import { BarrasClasificadas } from "@/shared/ui/reporte/BarrasClasificadas";
import { ComposicionBarra } from "@/shared/ui/reporte/ComposicionBarra";
import type { TonoDato } from "@/shared/ui/reporte/formato";
import { buscarIssuesGestion, exportarIssuesGestion, type AmbitoGestion } from "@/features/gestion/api";
import { CambioMasivoDialog } from "@/features/gestion/components/CambioMasivoDialog";
import type {
  DefinicionGestion, FilaBusqueda, FiltrosBusqueda, MiembroGestion, OrdenBusqueda, ResultadoBusqueda,
} from "@/features/gestion/types";

export const FILTROS_VACIOS: FiltrosBusqueda = {
  texto: "", tipos: "", categorias: "", prioridades: "", responsables: "", vence_hasta: "", solo_vencidos: false,
};
const MAX_LOTE = 200;
const CATEGORIAS: Record<string, { nombre: string; tono: TonoDato }> = {
  POR_HACER: { nombre: "Por hacer", tono: "neutro" },
  EN_CURSO: { nombre: "En curso", tono: "info" },
  HECHO: { nombre: "Terminado", tono: "exito" },
};
const PRIORIDADES: Record<string, string> = { CRITICA: "Crítica", ALTA: "Alta", MEDIA: "Media", BAJA: "Baja" };

/** Buscar, resumir, exportar y cambiar en lote los issues de un proyecto. */
export function BuscarIssues({ espacioId, proyectoId, ambito, definicion, miembros, soloLectura, alAbrir, alCambiar, recarga }: {
  espacioId: string;
  proyectoId: string;
  ambito: AmbitoGestion;
  definicion: DefinicionGestion;
  miembros: MiembroGestion[];
  soloLectura: boolean;
  alAbrir: (issueId: string) => void;
  /** Se cambió algo en lote: el tablero debe volver a leer. */
  alCambiar: () => void;
  /** Cambia cuando el proyecto se modifica por fuera de la búsqueda. */
  recarga?: unknown;
}) {
  const [filtros, setFiltros] = useState<FiltrosBusqueda>(FILTROS_VACIOS);
  const [orden, setOrden] = useState<OrdenBusqueda>("actualizado");
  const [pagina, setPagina] = useState(1);
  const [tamano, setTamano] = useState(25);
  const [datos, setDatos] = useState<ResultadoBusqueda | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [marcados, setMarcados] = useState<string[]>([]);
  const [lote, setLote] = useState(false);
  const [exportando, setExportando] = useState(false);

  function filtrar(cambio: Partial<FiltrosBusqueda>) {
    setFiltros((actual) => ({ ...actual, ...cambio }));
    setPagina(1);
    // La selección es de lo que se ve con estos filtros.
    setMarcados([]);
  }

  useEffect(() => {
    const controller = new AbortController();
    setCargando(true);
    setError(null);
    // Se espera a que la persona deje de escribir antes de preguntar.
    const espera = window.setTimeout(() => {
      buscarIssuesGestion(espacioId, proyectoId, filtros, orden, (pagina - 1) * tamano, tamano, ambito, controller.signal)
        .then((respuesta) => setDatos(respuesta))
        .catch((e: unknown) => {
          if (controller.signal.aborted) return;
          setDatos(null);
          setError(isAxiosError(e) && typeof e.response?.data?.detail === "string" ? e.response.data.detail : "No pudimos hacer la búsqueda.");
        })
        .finally(() => { if (!controller.signal.aborted) setCargando(false); });
    }, filtros.texto ? 300 : 0);
    return () => { window.clearTimeout(espera); controller.abort(); };
  }, [espacioId, proyectoId, ambito, filtros, orden, pagina, tamano, revision, recarga]);

  const estados = useMemo(() => {
    const vistos = new Map<string, string>();
    definicion.flujos.forEach((f) => f.estados.filter((e) => !e.archivado).forEach((e) => vistos.set(e.codigo, e.nombre)));
    return [...vistos].map(([codigo, nombre]) => ({ codigo, nombre }));
  }, [definicion]);

  async function exportar() {
    setExportando(true);
    setError(null);
    try {
      const blob = await exportarIssuesGestion(espacioId, proyectoId, filtros, orden, ambito);
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = "issues.csv";
      enlace.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("No pudimos exportar. Si hay demasiados resultados, ajusta los filtros.");
    } finally {
      setExportando(false);
    }
  }

  const filas = datos?.items ?? [];
  const idsPagina = filas.map((f) => f.id);
  const paginaMarcada = idsPagina.length > 0 && idsPagina.every((id) => marcados.includes(id));
  const marcar = (ids: string[], si: boolean) => setMarcados((actual) =>
    si ? [...new Set([...actual, ...ids])].slice(0, MAX_LOTE) : actual.filter((id) => !ids.includes(id)));
  const hayFiltros = JSON.stringify(filtros) !== JSON.stringify(FILTROS_VACIOS);

  const columnas: ColumnaTabla<FilaBusqueda>[] = [
    ...(soloLectura ? [] : [{
      clave: "sel", titulo: "Elegir", soloAcciones: true,
      celda: (f: FilaBusqueda) => <Casilla etiqueta={<span className="sr-only">Elegir {f.clave}</span>} marcada={marcados.includes(f.id)} alCambiar={(si) => marcar([f.id], si)} />,
    } satisfies ColumnaTabla<FilaBusqueda>]),
    {
      clave: "issue", titulo: "Issue",
      celda: (f) => (
        <Button type="button" variant="relGhost" className="h-auto min-h-11 flex-col items-start whitespace-normal px-2 py-1 text-left" onClick={() => alAbrir(f.id)}>
          <span className="font-mono text-xs font-semibold text-rel-accent-ink">{f.clave}</span>
          <span className="block font-semibold text-rel-dark">{f.titulo}</span>
          <span className="block text-xs text-rel-muted">{f.tipo_nombre}</span>
        </Button>
      ),
    },
    { clave: "estado", titulo: "Estado", celda: (f) => <Pill tono={f.estado_categoria === "HECHO" ? "exito" : f.estado_categoria === "EN_CURSO" ? "info" : "neutro"}>{f.estado_nombre}</Pill> },
    { clave: "prioridad", titulo: "Prioridad", celda: (f) => PRIORIDADES[f.prioridad] ?? f.prioridad },
    { clave: "asignado", titulo: "Persona asignada", celda: (f) => f.asignado_nombre ?? "Sin asignar" },
    { clave: "vence", titulo: "Vence", celda: (f) => f.fecha_vencimiento ?? "Sin fecha" },
  ];

  const resumen = datos?.resumen;

  return (
    <div className="space-y-4">
      <Caja tono="hundida" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="buscar-texto">Buscar</Label>
          <Input id="buscar-texto" type="search" maxLength={100} placeholder="Texto o clave" value={filtros.texto} onChange={(e) => filtrar({ texto: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="buscar-categoria">Estado</Label>
          <Desplegable id="buscar-categoria" value={filtros.categorias} onChange={(e) => filtrar({ categorias: e.target.value })}>
            <option value="">Todos</option>
            {Object.entries(CATEGORIAS).map(([valor, c]) => <option key={valor} value={valor}>{c.nombre}</option>)}
          </Desplegable>
        </div>
        <div className="space-y-2">
          <Label htmlFor="buscar-responsable">Persona asignada</Label>
          <Desplegable id="buscar-responsable" value={filtros.responsables} onChange={(e) => filtrar({ responsables: e.target.value })}>
            <option value="">Cualquiera</option>
            <option value="0">Sin asignar</option>
            {miembros.map((m) => <option key={m.usuario_id} value={m.usuario_id}>{m.nombre}</option>)}
          </Desplegable>
        </div>
        <div className="space-y-2">
          <Label htmlFor="buscar-prioridad">Prioridad</Label>
          <Desplegable id="buscar-prioridad" value={filtros.prioridades} onChange={(e) => filtrar({ prioridades: e.target.value })}>
            <option value="">Todas</option>
            {Object.entries(PRIORIDADES).map(([valor, nombre]) => <option key={valor} value={valor}>{nombre}</option>)}
          </Desplegable>
        </div>
        <div className="space-y-2">
          <Label htmlFor="buscar-tipo">Tipo</Label>
          <Desplegable id="buscar-tipo" value={filtros.tipos} onChange={(e) => filtrar({ tipos: e.target.value })}>
            <option value="">Todos</option>
            {definicion.tipos.filter((t) => !t.archivado).map((t) => <option key={t.codigo} value={t.codigo}>{t.nombre}</option>)}
          </Desplegable>
        </div>
        <DatePicker id="buscar-vence" label="Vence hasta" value={filtros.vence_hasta} onChange={(valor) => filtrar({ vence_hasta: valor })} />
        <div className="space-y-2">
          <Label htmlFor="buscar-orden">Ordenar por</Label>
          <Desplegable id="buscar-orden" value={orden} onChange={(e) => { setOrden(e.target.value as OrdenBusqueda); setPagina(1); }}>
            <option value="actualizado">Actualizado recientemente</option>
            <option value="vencimiento">Vencimiento</option>
            <option value="prioridad">Prioridad</option>
            <option value="clave">Clave</option>
          </Desplegable>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <Button type="button" variant="relOutline" disabled={!hayFiltros} onClick={() => filtrar(FILTROS_VACIOS)}>Quitar filtros</Button>
          <Button type="button" variant="relOutline" disabled={exportando || !datos?.total} onClick={() => void exportar()}><Download aria-hidden="true" />{exportando ? "Exportando…" : "Exportar CSV"}</Button>
        </div>
      </Caja>

      {error ? <Aviso titulo="No se pudo completar la búsqueda" acciones={<Button type="button" size="sm" variant="relOutline" onClick={() => setRevision((r) => r + 1)}>Reintentar</Button>}>{error}</Aviso> : null}

      {/* Las cifras de un filtro anterior no se muestran junto a los filtros nuevos. */}
      <div className={cargando ? "space-y-4 opacity-50" : "space-y-4"} aria-busy={cargando}>
        {datos && resumen && datos.total > 0 ? <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <IndicadorKpi etiqueta="Resultados" valor={datos.total} icono={ListFilter} />
            <IndicadorKpi etiqueta="Vencidos" valor={resumen.vencidos} contexto="abiertos con fecha pasada" icono={AlarmClock} tono={resumen.vencidos ? "atencion" : "marca"}
              accion={resumen.vencidos ? { etiqueta: "Ver vencidos", alActivar: () => filtrar({ solo_vencidos: true }) } : undefined} />
            <IndicadorKpi etiqueta="Sin asignar" valor={resumen.sin_responsable} icono={UserX}
              accion={resumen.sin_responsable ? { etiqueta: "Ver sin asignar", alActivar: () => filtrar({ responsables: "0" }) } : undefined} />
            <IndicadorKpi etiqueta="Terminados" valor={resumen.terminados} contexto={`de ${datos.total}`} icono={CircleCheckBig} />
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <Caja>
              <ComposicionBarra etiqueta="Por estado" segmentos={resumen.por_estado.map((g) => ({ clave: g.clave, etiqueta: CATEGORIAS[g.clave]?.nombre ?? g.clave, valor: g.cantidad, tono: CATEGORIAS[g.clave]?.tono ?? "neutro" }))}
                elegido={filtros.categorias || undefined} alElegir={(clave) => filtrar({ categorias: filtros.categorias === clave ? "" : clave })} />
            </Caja>
            <Caja>
              <BarrasClasificadas etiqueta="Por persona asignada" compacta dominio={[0, datos.total]} formatear={(v) => String(v)}
                filas={resumen.por_responsable.slice(0, 5).map((g) => ({ clave: g.clave, nombre: g.nombre ?? "Sin asignar", valor: g.cantidad, detalle: `${g.cantidad} de ${datos.total}` }))}
                alElegir={(clave) => filtrar({ responsables: clave })} />
            </Caja>
          </div>
        </> : null}

        {filtros.solo_vencidos ? <Pill tono="atencion">Solo vencidos</Pill> : null}

        {!soloLectura && filas.length ? (
          <div className="flex flex-wrap items-center gap-3">
            <Casilla etiqueta="Elegir esta página" marcada={paginaMarcada} alCambiar={(si) => marcar(idsPagina, si)} />
            {marcados.length ? <>
              <span role="status" className="text-sm font-semibold text-rel-dark">{marcados.length} elegidos{marcados.length === MAX_LOTE ? " (máximo)" : ""}</span>
              <Button type="button" variant="rel" onClick={() => setLote(true)}>Cambiar en lote</Button>
              <Button type="button" variant="relGhost" onClick={() => setMarcados([])}>Quitar selección</Button>
            </> : null}
          </div>
        ) : null}

        {datos && datos.total === 0 && hayFiltros ? (
          <SinResultados elemento="issue" escena="ninguna" limpiar={() => filtrar(FILTROS_VACIOS)} />
        ) : (
          <TablaDatos
            filas={filas}
            columnas={columnas}
            claveFila={(f) => f.id}
            etiquetaTabla="Resultados de la búsqueda"
            etiquetaElemento="issues"
            cargando={cargando && !datos}
            vacio="Este proyecto todavía no tiene issues."
            control={{ pagina, tamano, total: datos?.total ?? 0, onPagina: setPagina, onTamano: (t) => { setTamano(Math.min(t, 50)); setPagina(1); } }}
            opcionesTamano={[10, 25, 50]}
          />
        )}
      </div>

      <CambioMasivoDialog
        abierto={lote} ids={marcados} espacioId={espacioId} proyectoId={proyectoId} ambito={ambito}
        estados={estados} miembros={miembros}
        alCerrar={() => setLote(false)}
        alAplicar={() => { setLote(false); setMarcados([]); setRevision((r) => r + 1); alCambiar(); }}
      />
    </div>
  );
}
