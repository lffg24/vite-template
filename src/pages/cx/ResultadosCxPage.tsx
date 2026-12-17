// Resultados CX: vistas sobre los mismos filtros. El estado vive en la
// URL y las piezas de reporte salen de `shared/ui/reporte`.
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BarChart3, Info, LayoutDashboard, ListTree, RefreshCw, SlidersHorizontal, Table2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MetodoResultados } from "@/features/cx/resultados/MetodoResultados";
import { VistaComparativos } from "@/features/cx/resultados/VistaComparativos";
import { VistaDatos } from "@/features/cx/resultados/VistaDatos";
import { VistaFactores } from "@/features/cx/resultados/VistaFactores";
import { VistaComentarios } from "@/features/cx/resultados/VistaComentarios";
import { VistaRespuestas } from "@/features/cx/resultados/VistaRespuestas";
import { VistaResumen } from "@/features/cx/resultados/VistaResumen";
import {
  CLAVES_DE_FILTRO, FILTROS_ID, filtrosDesdeUrl, N_MINIMO_POR_OMISION, PERIODOS, type ClaveFiltroId,
} from "@/features/cx/resultados/filtros";
import {
  DIMENSIONES, escribirFecha, NOMBRE_DIMENSION, NOMBRE_INDICADOR,
} from "@/features/cx/resultados/indicadores";
import { obtenerResultadosCx } from "@/services/cxResultadosService";
import { Aviso } from "@/shared/ui/Aviso";
import { DatePicker } from "@/shared/ui/DatePicker";
import { Desplegable } from "@/shared/ui/Desplegable";
import { Esqueleto, EsqueletoTarjetas, ZonaCargando } from "@/shared/ui/Esqueleto";
import { EstadoVacio, SinResultados } from "@/shared/ui/EstadoVacio";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pestanas } from "@/shared/ui/Pestanas";
import { BarraFiltros, FiltrosActivos, type FichaFiltro } from "@/shared/ui/reporte";
import type { DimensionCx, GrupoNpsCx, ResumenResultadosCx, TipoIndicadorCx } from "@/types/cxResultados";

const VISTAS = [
  { id: "resumen", nombre: "Resumen", icono: LayoutDashboard },
  { id: "factores", nombre: "Factores", icono: SlidersHorizontal },
  { id: "comparativos", nombre: "Comparativos", icono: ListTree },
  { id: "comentarios", nombre: "Voz del cliente", icono: Table2 },
  { id: "respuestas", nombre: "Respuestas", icono: Table2 },
  { id: "datos", nombre: "Datos y trazabilidad", icono: Table2 },
] as const;
type Vista = (typeof VISTAS)[number]["id"];

type Carga = {
  /** Consulta a la que pertenecen `datos`. */
  clave?: string;
  datos?: ResumenResultadosCx;
  error?: { mensaje: string; estado?: number; clave: string };
};

export default function ResultadosCxPage() {
  const [url, setUrl] = useSearchParams();
  const filtros = filtrosDesdeUrl(url);
  const clave = JSON.stringify(filtros);
  const [carga, setCarga] = useState<Carga>({});
  const [cargando, setCargando] = useState(true);
  const [intento, setIntento] = useState(0);
  const [metodo, setMetodo] = useState(false);
  /** Las opciones se conservan: un error no debe vaciar los selectores. */
  const opciones = useRef<ResumenResultadosCx["opciones"] | undefined>(undefined);
  const indicadores = useRef<TipoIndicadorCx[]>([]);

  useEffect(() => {
    const control = new AbortController();
    setCargando(true);
    obtenerResultadosCx(JSON.parse(clave), control.signal).then(
      (datos) => {
        if (control.signal.aborted) return;
        opciones.current = datos.opciones;
        indicadores.current = datos.indicadores.map((i) => i.tipo);
        setCarga({ clave, datos });
        setCargando(false);
      },
      (fallo: Error & { estado?: number }) => {
        if (control.signal.aborted) return;
        setCarga((previa) => ({ ...previa, error: { mensaje: fallo.message, estado: fallo.estado, clave } }));
        setCargando(false);
      },
    );
    return () => control.abort();
  }, [clave, intento]);

  const cambiar = useCallback(
    (cambios: Record<string, string | undefined>) => {
      setUrl(
        (previa) => {
          const siguiente = new URLSearchParams(previa);
          for (const [nombre, valor] of Object.entries(cambios)) {
            if (valor) siguiente.set(nombre, valor);
            else siguiente.delete(nombre);
          }
          return siguiente;
        },
        { replace: true },
      );
    },
    [setUrl],
  );

  const vista = (VISTAS.find((v) => v.id === url.get("vista"))?.id ?? "resumen") as Vista;
  const periodo = url.get("periodo") ?? "todo";
  const dim = (DIMENSIONES.find((d) => d === url.get("dim")) ?? "sede") as DimensionCx;
  const limpiar = () => cambiar(Object.fromEntries(CLAVES_DE_FILTRO.map((c) => [c, undefined])));

  // Un error solo cuenta si es de la consulta que está en pantalla.
  const error = carga.error?.clave === clave && !cargando ? carga.error : undefined;
  const sinPermiso = error?.estado === 403;
  // Datos de otra consulta no se muestran junto a un error: parecerían vigentes.
  const datos = sinPermiso || (error && carga.clave !== clave) ? undefined : carga.datos;
  const hayFiltros = CLAVES_DE_FILTRO.some((c) => c !== "n" && url.has(c));

  const nombreDe = (dimension: DimensionCx, id: string) =>
    opciones.current?.[dimension].find(([valor]) => valor === id)?.[1] ?? "seleccionado";

  const fichas: FichaFiltro[] = [];
  if (periodo !== "todo") {
    fichas.push({
      clave: "periodo",
      etiqueta:
        periodo === "rango"
          ? `Período: ${escribirFecha(filtros.desde)} a ${escribirFecha(filtros.hasta)}`
          : (PERIODOS.find((p) => p.valor === periodo)?.etiqueta ?? "Período"),
      alQuitar: () => cambiar({ periodo: undefined, desde: undefined, hasta: undefined }),
    });
  }
  if (filtros.tipo_indicador) {
    fichas.push({
      clave: "indicador",
      etiqueta: `Indicador: ${NOMBRE_INDICADOR[filtros.tipo_indicador] ?? filtros.tipo_indicador}`,
      alQuitar: () => cambiar({ indicador: undefined }),
    });
  }
  for (const claveId of FILTROS_ID) {
    const id = filtros[claveId];
    if (!id) continue;
    const dimension = claveId.replace("_id", "") as DimensionCx;
    fichas.push({
      clave: claveId,
      etiqueta: `${NOMBRE_DIMENSION[dimension]}: ${nombreDe(dimension, id)}`,
      alQuitar: () => cambiar({ [claveId]: undefined }),
    });
  }
  if (filtros.n_minimo !== N_MINIMO_POR_OMISION) {
    fichas.push({ clave: "n", etiqueta: `Muestra mínima: ${filtros.n_minimo}`, alQuitar: () => cambiar({ n: undefined }) });
  }

  const selectorDimension = (claveId: ClaveFiltroId) => {
    const dimension = claveId.replace("_id", "") as DimensionCx;
    return (
      <label className="grid min-w-0 gap-1 text-xs font-semibold text-rel-muted" htmlFor={`f-${claveId}`}>
        {NOMBRE_DIMENSION[dimension]}
        <Desplegable id={`f-${claveId}`} value={filtros[claveId] ?? ""} onChange={(e) => cambiar({ [claveId]: e.target.value })}>
          <option value="">Sin filtrar</option>
          {(opciones.current?.[dimension] ?? []).map(([id, nombre]) => (
            <option key={id} value={id}>{nombre}</option>
          ))}
        </Desplegable>
      </label>
    );
  };

  const avanzados = ["encuesta_id", "sede_id", "servicio_id", "punto_id"].filter((c) => url.has(c)).length + (url.has("n") ? 1 : 0);

  return (
    <div className="mx-auto grid w-full max-w-screen-2xl min-w-0 grid-cols-1 gap-5">
      <PageHeader ambiente="puntos"
        antetitulo="Experiencia del cliente"
        titulo={vista === "comentarios" ? "Voz del cliente" : "Resultados CX"}
        icono={BarChart3}
        descripcion="Indicadores calculados desde las respuestas recibidas."
        accion={
          <>
            <Button type="button" variant="relGhost" className="min-h-11" onClick={() => setMetodo(true)}>
              <Info aria-hidden="true" className="h-4 w-4" />
              Método
            </Button>
            <Button type="button" variant="relOutline" className="min-h-11" disabled={cargando} onClick={() => setIntento((n) => n + 1)}>
              <RefreshCw aria-hidden="true" className="h-4 w-4" />
              Actualizar
            </Button>
          </>
        }
      />

      <BarraFiltros
        activosAvanzados={avanzados}
        descripcionAvanzados="Se aplican al momento y quedan en la dirección de la página."
        avanzados={
          <>
            {selectorDimension("encuesta_id")}
            {selectorDimension("sede_id")}
            {selectorDimension("servicio_id")}
            {selectorDimension("punto_id")}
            <label htmlFor="f-n" className="grid gap-1 text-xs font-semibold text-rel-muted">
              Muestra mínima para publicar una cifra
              <Input
                id="f-n"
                type="number"
                min={1}
                max={1000}
                value={filtros.n_minimo ?? N_MINIMO_POR_OMISION}
                onChange={(e) => cambiar({ n: e.target.value })}
              />
            </label>
          </>
        }
      >
        <label className="grid min-w-0 gap-1 text-xs font-semibold text-rel-muted" htmlFor="f-periodo">
          Período
          <Desplegable
            id="f-periodo"
            value={periodo}
            onChange={(e) => cambiar({ periodo: e.target.value === "todo" ? undefined : e.target.value, desde: undefined, hasta: undefined })}
          >
            {PERIODOS.map((p) => (
              <option key={p.valor} value={p.valor}>{p.etiqueta}</option>
            ))}
          </Desplegable>
        </label>
        <label className="grid min-w-0 gap-1 text-xs font-semibold text-rel-muted" htmlFor="f-indicador">
          Indicador
          <Desplegable id="f-indicador" value={filtros.tipo_indicador ?? ""} onChange={(e) => cambiar({ indicador: e.target.value })}>
            <option value="">Automático</option>
            {indicadores.current.map((tipo) => (
              <option key={tipo} value={tipo}>{NOMBRE_INDICADOR[tipo]}</option>
            ))}
          </Desplegable>
        </label>
        {selectorDimension("campana_id")}
        {periodo === "rango" ? (
          <>
            <DatePicker label="Desde" value={filtros.desde} max={filtros.hasta} onChange={(v) => cambiar({ desde: v })} />
            <DatePicker label="Hasta" value={filtros.hasta} min={filtros.desde} onChange={(v) => cambiar({ hasta: v })} />
          </>
        ) : null}
      </BarraFiltros>

      <FiltrosActivos fichas={fichas} alLimpiar={limpiar} />

      {error ? (
        <Aviso
          tono={sinPermiso ? "atencion" : "peligro"}
          titulo={sinPermiso ? "Sin permiso para ver resultados" : datos ? "No pudimos actualizar" : "No se pudieron cargar los resultados"}
          acciones={
            sinPermiso ? undefined : (
              <>
                <Button type="button" variant="relOutline" onClick={() => setIntento((n) => n + 1)}>Reintentar</Button>
                {hayFiltros ? <Button type="button" variant="relGhost" onClick={limpiar}>Quitar los filtros</Button> : null}
              </>
            )
          }
        >
          {error.mensaje}
          {datos ? " Se muestran las cifras de la última consulta correcta." : ""}
        </Aviso>
      ) : null}

      <ZonaCargando
        cargando={cargando && !carga.datos}
        etiqueta="Cargando resultados CX"
        esqueleto={
          <div className="grid gap-5">
            <EsqueletoTarjetas tarjetas={4} alto="h-28" />
            <Esqueleto className="h-72 w-full" />
          </div>
        }
      >
        {datos && datos.total_envios === 0 ? (
          hayFiltros ? (
            <SinResultados elemento="respuesta" escena="ninguna" limpiar={limpiar} />
          ) : (
            <EstadoVacio escena="feedbackRating" titulo="Aún no hay respuestas" descripcion="Cuando una campaña reciba respuestas, sus resultados aparecerán aquí." />
          )
        ) : datos ? (
          <div
            aria-busy={cargando || undefined}
            className={`min-w-0 transition-opacity duration-context motion-reduce:transition-none ${cargando ? "opacity-60" : ""}`}
          >
            <Pestanas
              etiqueta="Vistas del reporte"
              /* En fila también en móvil: apiladas, cuatro vistas empujan las
                 cifras fuera de la primera pantalla. */
              claseLista="flex-row flex-wrap"
              pestanas={VISTAS}
              valor={vista}
              alCambiar={(id) => cambiar({ vista: id === "resumen" ? undefined : id })}
            >
              <div className="min-w-0 pt-5">
                {vista === "resumen" ? (
                  <VistaResumen
                    datos={datos}
                    alVerMetodo={() => setMetodo(true)}
                    alElegirGrupo={(grupo: GrupoNpsCx) => cambiar({ vista: "factores", grupo })}
                    alIr={(destino) => cambiar({ vista: destino.vista, dim: destino.dim, a: undefined, b: undefined })}
                  />
                ) : vista === "factores" ? (
                  <VistaFactores datos={datos} grupo={(url.get("grupo") as GrupoNpsCx) || undefined} alCambiarGrupo={(grupo) => cambiar({ grupo })} />
                ) : vista === "comparativos" ? (
                  <VistaComparativos
                    datos={datos}
                    filtros={filtros}
                    dim={dim}
                    a={url.get("a") ?? undefined}
                    b={url.get("b") ?? undefined}
                    alCambiar={cambiar}
                    alFiltrar={(dimension, id) => cambiar({ [`${dimension}_id`]: id, vista: undefined })}
                  />
                ) : vista === "respuestas" ? (
                  <VistaRespuestas key={`${clave}:${intento}`} filtros={filtros} />
                ) : vista === "comentarios" ? (
                  <VistaComentarios key={`${clave}:${intento}`} filtros={filtros} temaId={url.get("tema_comentario") ?? undefined}
                    vistaAnalisis={url.get("analisis") ?? undefined} alCambiarVistaAnalisis={analisis => cambiar({ analisis })}
                    temaNombre={url.get("nombre_tema") ?? undefined}
                    alCambiarTema={(id, nombre) => cambiar({ tema_comentario: id, nombre_tema: nombre })} />
                ) : (
                  <VistaDatos datos={datos} />
                )}
              </div>
            </Pestanas>
          </div>
        ) : null}
      </ZonaCargando>

      <p aria-live="polite" className="sr-only">{cargando && carga.datos ? "Actualizando resultados" : ""}</p>
      <MetodoResultados abierto={metodo} alCerrar={() => setMetodo(false)} minimo={filtros.n_minimo ?? N_MINIMO_POR_OMISION} />
    </div>
  );
}
