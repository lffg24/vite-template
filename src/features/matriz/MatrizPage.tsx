// Matriz valorada: filas, mapa de cruces, versiones y seguimiento.
//
// Es del CORE: cada módulo la monta con su ruta del API; las columnas, el método
// y los controles llegan en la definición.
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { History, LayoutDashboard, Plus, Rows3, Settings2, ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  cambiarEstado,
  crearMatriz,
  obtenerMatriz,
  obtenerPortada,
  obtenerRevision,
  type DetalleMatriz,
  type EstadoVersion,
  type FilaMatriz,
  type PortadaMatriz,
  type Revision,
  type VersionMatriz,
} from "@/services/matrizService";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { Desplegable } from "@/shared/ui/Desplegable";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { EsqueletoPaginaLista } from "@/shared/ui/EsqueletoPantalla";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { MapaCalor } from "@/shared/ui/MapaCalor";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pestanas } from "@/shared/ui/Pestanas";
import { Pill, type TonoPill } from "@/shared/ui/Pill";
import { CeldaPrincipal, TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";

import { tonoDelNivel } from "./niveles";
import { PanelFilaConsulta, PanelFilaEditable } from "./PanelFila";
import { VistaAgrupada } from "./VistaAgrupada";
import { DialogoPublicar, nombreDelMotivo, PanelComunicacion, PanelConfiguracion, PanelNuevaVersion, PanelParticipantes } from "./PanelesVersion";
import { ejesDelMapa, nivelesDelCruce } from "./valoracion";

const ESTADOS: Record<EstadoVersion, { nombre: string; tono: TonoPill }> = {
  borrador: { nombre: "Borrador", tono: "atencion" },
  en_aprobacion: { nombre: "En aprobación", tono: "info" },
  vigente: { nombre: "Vigente", tono: "exito" },
  reemplazada: { nombre: "Reemplazada", tono: "neutro" },
};

const fecha = (iso: string) => new Intl.DateTimeFormat("es-CO", { dateStyle: "long" }).format(new Date(iso.length === 10 ? `${iso}T00:00:00` : iso));

type Vista = "resumen" | "matriz" | "versiones";
const VISTAS: readonly Vista[] = ["resumen", "matriz", "versiones"];

type Panel = "" | "configuracion" | "version" | "participantes" | "comunicacion" | "nueva";

export default function MatrizPage({ base, antetitulo, rutaCentros, accionesEn }: { base: string; antetitulo: string; /** Dónde se registran los centros de trabajo, si la matriz los necesita. */ rutaCentros?: string; accionesEn?: string }) {
  const navegar = useNavigate();
  const [params, setParams] = useSearchParams();
  const [portada, setPortada] = useState<PortadaMatriz | null>(null);
  const [detalle, setDetalle] = useState<DetalleMatriz | null>(null);
  const [error, setError] = useState("");
  const [errorAccion, setErrorAccion] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [panel, setPanel] = useState<Panel>("");
  const [abierta, setAbierta] = useState("");
  const [revision, setRevision] = useState<Revision | null>(null);
  const [centro, setCentro] = useState("");
  const [proceso, setProceso] = useState("");
  const [nivel, setNivel] = useState("");
  const [celda, setCelda] = useState("");
  const [lectura, setLectura] = useState<"agrupada" | "lista">("agrupada");
  const [centroNuevo, setCentroNuevo] = useState("");
  // Una respuesta que llegue tarde no puede pisar la que ya se pidió después.
  const turno = useRef(0);

  const matrizId = portada?.matrices.find((m) => m.id === params.get("matriz"))?.id ?? portada?.matrices[0]?.id ?? "";
  const numero = Number(params.get("version")) || undefined;
  const vista: Vista = VISTAS.find((v) => v === params.get("vista")) ?? "resumen";

  const poner = (cambios: Record<string, string>) => {
    const copia = new URLSearchParams(params);
    Object.entries(cambios).forEach(([k, v]) => (v ? copia.set(k, v) : copia.delete(k)));
    setParams(copia, { replace: true });
  };

  const cargarPortada = useCallback(async () => {
    setError("");
    try {
      setPortada(await obtenerPortada(base));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [base]);

  const cargarDetalle = useCallback(async () => {
    const mio = ++turno.current;
    if (!matrizId) return;
    try {
      const datos = await obtenerMatriz(base, matrizId, numero);
      if (mio === turno.current) setDetalle(datos);
    } catch (e) {
      if (mio === turno.current) {
        setDetalle(null);
        setError((e as Error).message);
      }
    }
  }, [base, matrizId, numero]);

  useEffect(() => void cargarPortada(), [cargarPortada]);
  useEffect(() => {
    setDetalle(null);
    setAbierta("");
    setCelda("");
    void cargarDetalle();
  }, [cargarDetalle]);

  const recargar = async () => {
    await cargarPortada();
    await cargarDetalle();
  };

  const accion = async (hacer: () => Promise<unknown>) => {
    setOcupado(true);
    setErrorAccion("");
    try {
      await hacer();
      setRevision(null);
      await recargar();
    } catch (e) {
      setRevision(null);
      setErrorAccion((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  const cabecera = (
    <PageHeader
      antetitulo={antetitulo}
      titulo={portada?.definicion.nombre ?? "Matriz"}
      descripcion="Qué puede hacer daño, qué tan grave es y qué se está haciendo."
      icono={ShieldAlert}
      illustration="sgsstMatrizPeligros"
      accion={
        portada?.permisos.configurar ? (
          <Button type="button" variant="relOutline" onClick={() => setPanel("configuracion")}>
            <Settings2 aria-hidden="true" />
            Organización
          </Button>
        ) : undefined
      }
    />
  );

  if (!portada || (matrizId && !detalle)) {
    return (
      <div className="space-y-5">
        {cabecera}
        {error ? <ErrorDeCarga mensaje={error} reintentar={() => void recargar()} /> : <EsqueletoPaginaLista />}
      </div>
    );
  }

  const { permisos, referencias, configuracion, definicion } = portada;
  const porCentro = configuracion.alcance === "centro";
  const sinMatriz = porCentro ? referencias.centros.filter((c) => !portada.matrices.some((m) => m.centro_trabajo_id === c.id)) : [];
  const elegido = centroNuevo || sinMatriz[0]?.id || "";
  const crear = () =>
    accion(async () => {
      const { id } = await crearMatriz(base, porCentro ? elegido : null);
      poner({ matriz: id, version: "" });
    });

  const alta = (
    <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center">
      {porCentro ? (
        <Desplegable aria-label="Centro de la matriz nueva" className="sm:w-64" value={elegido} onChange={(e) => setCentroNuevo(e.target.value)}>
          {sinMatriz.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </Desplegable>
      ) : null}
      <Button type="button" variant="rel" disabled={ocupado || (porCentro && !elegido)} onClick={() => void crear()}>
        <Plus aria-hidden="true" />
        Crear matriz
      </Button>
    </div>
  );

  const panelDeConfiguracion =
    panel === "configuracion" ? <PanelConfiguracion base={base} actual={configuracion} alCerrar={() => setPanel("")} alCambiar={recargar} /> : null;

  if (!detalle) {
    return (
      <div className="space-y-5">
        {cabecera}
        {errorAccion ? <Aviso titulo="No se pudo">{errorAccion}</Aviso> : null}
        <EstadoVacio
          escena="sgsstMatrizPeligros"
          titulo="Todavía no hay matriz"
          descripcion={
            referencias.centros.length
              ? "Créala para empezar a identificar los peligros."
              : "Primero registra al menos un centro de trabajo en Estructura; la matriz se crea por centro."
          }
          accion={
            permisos.elaborar && referencias.centros.length ? (
              alta
            ) : !referencias.centros.length && rutaCentros ? (
              <Button type="button" variant="rel" onClick={() => navegar(rutaCentros)}>
                Ir a Centros de trabajo
              </Button>
            ) : undefined
          }
        />
        {panelDeConfiguracion}
      </div>
    );
  }

  const { version, metodo } = detalle;
  const editable = permisos.elaborar && version.estado === "borrador";
  const vigente = version.estado === "vigente";
  const hayAbierta = detalle.versiones.some((v) => v.estado === "borrador" || v.estado === "en_aprobacion");
  const nombreDe = (lista: { id: string | number; nombre: string }[], id: string | number | null) => lista.find((x) => x.id === id)?.nombre ?? "";

  const delAlcance = detalle.filas.filter((f) => (!centro || f.centro_trabajo_id === centro) && (!proceso || f.proceso_id === proceso));
  const ejes = ejesDelMapa(metodo);
  const enCelda = (f: FilaMatriz, fila: number, columna: number) =>
    Boolean(ejes) && f.resultado?.pasos[ejes!.paso.codigo]?.banda === ejes!.bandas[fila].nombre && f.valoracion[ejes!.escala.codigo] === ejes!.escala.opciones[columna].valor;
  const visibles = delAlcance.filter((f) => {
    if (nivel && (f.resultado?.nivel ?? "sin") !== nivel) return false;
    if (!celda) return true;
    const [fila, columna] = celda.split("-").map(Number);
    return enCelda(f, fila, columna);
  });
  // La escala se muestra de menor a mayor, como se lee un eje.
  const columnasDelMapa = ejes ? [...ejes.escala.opciones].sort((a, b) => a.valor - b.valor) : [];
  const indiceOpcion = (i: number) => ejes!.escala.opciones.indexOf(columnasDelMapa[i]);
  const sinValorar = delAlcance.filter((f) => !f.resultado).length;
  const porSuspender = delAlcance.filter((f) => f.resultado?.suspender).length;
  const sinControl = delAlcance.filter((f) => !f.controles.length).length;
  const pendientes = delAlcance.flatMap((f) => f.controles).filter((c) => !c.ejecucion?.ejecutado).length;
  const enEdicion = detalle.filas.find((f) => f.id === abierta);
  // El contexto de una fila: lo elegido en el primer bloque del formato (zona, actividad, tarea).
  const primerBloque = definicion.campos[0]?.grupo ?? null;
  const contextoCampos = definicion.campos.filter((c) => c.clase === "catalogo" && (c.grupo ?? null) === primerBloque).map((c) => c.codigo);

  // Los cargos elegidos de la maestra; si no hay, queda el grupo escrito a mano.
  const nombresDeCargos = (f: FilaMatriz) => {
    const nombres = f.cargos.map((id) => referencias.cargos.find((c) => c.id === id)?.nombre).filter(Boolean) as string[];
    return nombres.length > 2 ? `${nombres.slice(0, 2).join(", ")} y ${nombres.length - 2} más` : nombres.join(", ");
  };

  const columnas: ColumnaTabla<FilaMatriz>[] = [
    {
      clave: "peligro",
      titulo: "Peligro",
      movil: "titular",
      valor: (f) => String(f.datos.descripcion ?? ""),
      celda: (f) => (
        <CeldaPrincipal
          alAbrir={() => setAbierta(f.id)}
          titulo={String(f.datos.descripcion ?? "Sin descripción")}
          apoyo={[f.datos.clase, f.datos.tipo_peligro, f.datos.cancerigeno ? "Prioritario: cancerígeno" : ""].filter(Boolean).join(" · ")}
        />
      ),
    },
    {
      clave: "lugar",
      titulo: "Dónde",
      valor: (f) => nombreDe(referencias.procesos, f.proceso_id) || nombreDe(referencias.areas, f.area_id),
      celda: (f) => (
        <span className="text-sm">
          {[nombreDe(referencias.procesos, f.proceso_id), nombreDe(referencias.areas, f.area_id)].filter(Boolean).join(" · ")}
          <span className="block text-xs text-rel-muted">{[nombreDe(referencias.centros, f.centro_trabajo_id), f.datos.actividad].filter(Boolean).join(" · ")}</span>
        </span>
      ),
    },
    {
      clave: "expuestos",
      titulo: "Cargos expuestos",
      valor: (f) => nombresDeCargos(f),
      celda: (f) => {
        const nombres = nombresDeCargos(f);
        return <span className="text-sm">{nombres || <span className="text-rel-muted">Sin indicar</span>}</span>;
      },
    },
    {
      clave: "nivel",
      titulo: "Nivel de riesgo",
      valor: (f) => f.resultado?.valor ?? 0,
      celda: (f) =>
        f.resultado ? (
          <div className="flex flex-col items-start gap-0.5">
            <Pill tono={tonoDelNivel(metodo, f.resultado.nivel).pill}>{`Nivel ${f.resultado.nivel}`}</Pill>
            <span className="text-xs tabular-nums text-rel-muted">{f.resultado.valor === null ? "No puntúa" : `Valor ${f.resultado.valor}`}</span>
            {f.resultado_residual ? <span className="text-xs text-rel-muted">{`Residual: nivel ${f.resultado_residual.nivel}`}</span> : null}
          </div>
        ) : (
          <Pill tono="atencion">Sin valorar</Pill>
        ),
    },
    {
      clave: "controles",
      titulo: "Controles",
      celda: (f) =>
        f.controles.length ? (
          <span className="text-sm tabular-nums">{f.controles.filter((c) => c.ejecucion?.ejecutado).length} de {f.controles.length} hechos</span>
        ) : (
          <Pill tono="atencion">Sin control</Pill>
        ),
    },
  ];

  const columnasVersiones: ColumnaTabla<VersionMatriz>[] = [
    {
      clave: "version",
      titulo: "Versión",
      movil: "titular",
      celda: (v) => (
        <CeldaPrincipal
          alAbrir={() => poner({ version: String(v.numero), vista: "matriz" })}
          titulo={`Versión ${v.numero}`}
          apoyo={nombreDelMotivo(definicion.motivos_revision, v.motivo)}
        />
      ),
    },
    { clave: "estado", titulo: "Estado", celda: (v) => <Pill tono={ESTADOS[v.estado].tono}>{ESTADOS[v.estado].nombre}</Pill> },
    { clave: "publicada", titulo: "Publicada", celda: (v) => <span className="text-sm">{v.publicado_en ? fecha(v.publicado_en) : "Sin publicar"}</span> },
    { clave: "revisar", titulo: "Revisar antes del", celda: (v) => <span className="text-sm">{v.revisar_antes ? fecha(v.revisar_antes) : "—"}</span> },
    { clave: "participan", titulo: "Participan", celda: (v) => <span className="text-sm">{v.participantes ?? "Sin registrar"}</span> },
  ];

  const revisar = async () => {
    setErrorAccion("");
    try {
      setRevision(await obtenerRevision(base, detalle.id));
    } catch (e) {
      setErrorAccion((e as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      {cabecera}
      {error ? <ErrorDeCarga mensaje={error} reintentar={() => void recargar()} /> : null}
      {errorAccion ? <Aviso titulo="No se pudo">{errorAccion}</Aviso> : null}

      {porCentro ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Desplegable aria-label="Matriz del centro" className="sm:w-72" value={detalle.id} onChange={(e) => poner({ matriz: e.target.value, version: "" })}>
            {portada.matrices.map((m) => <option key={m.id} value={m.id}>{m.centro}</option>)}
          </Desplegable>
          {permisos.elaborar && sinMatriz.length ? alta : null}
        </div>
      ) : null}

      <Caja papel="panel" className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-rel-dark">
          <Pill tono={ESTADOS[version.estado].tono}>{`${ESTADOS[version.estado].nombre}, versión ${version.numero}`}</Pill>
          <span>{nombreDelMotivo(definicion.motivos_revision, version.motivo)}. Método: {metodo.nombre}.</span>
          {detalle.versiones.length > 1 ? (
            <Desplegable aria-label="Versión" className="sm:w-56" value={String(version.numero)} onChange={(e) => poner({ version: e.target.value })}>
              {detalle.versiones.map((v) => <option key={v.numero} value={v.numero}>{`Versión ${v.numero}: ${ESTADOS[v.estado].nombre.toLowerCase()}`}</option>)}
            </Desplegable>
          ) : null}
        </div>
        <p className="text-xs text-rel-muted">
          Participan: {version.participantes ?? "sin registrar"}.
          {version.publicado_en ? ` Publicada el ${fecha(version.publicado_en)}.` : ""}
          {version.revisar_antes && vigente ? ` Revisar antes del ${fecha(version.revisar_antes)}.` : ""}
          {vigente || version.estado === "reemplazada"
            ? detalle.comunicaciones.length
              ? ` Informada al COPASST o vigía el ${fecha(detalle.comunicaciones[detalle.comunicaciones.length - 1].fecha)}.`
              : " Sin registro de haberla informado al COPASST o vigía."
            : ""}
        </p>
        <div className="flex flex-wrap gap-2">
          {editable ? (
            <>
              <Button type="button" variant="rel" onClick={() => setPanel("nueva")}>
                <Plus aria-hidden="true" />
                Nueva fila
              </Button>
              <Button type="button" variant="relOutline" onClick={() => void revisar()}>
                {configuracion.requiere_aprobacion ? "Enviar a aprobación" : "Publicar"}
              </Button>
              <Button type="button" variant="relGhost" onClick={() => setPanel("participantes")}>Participantes</Button>
            </>
          ) : null}
          {version.estado === "en_aprobacion" && permisos.aprobar ? (
            <>
              <Button type="button" variant="rel" onClick={() => void revisar()}>Aprobar y publicar</Button>
              <Button type="button" variant="relOutline" disabled={ocupado} onClick={() => void accion(() => cambiarEstado(base, detalle.id, "devolver"))}>
                Devolver
              </Button>
            </>
          ) : null}
          {vigente && permisos.elaborar ? (
            <>
              {hayAbierta ? null : (
                <Button type="button" variant="rel" onClick={() => setPanel("version")}>Nueva versión</Button>
              )}
              <Button type="button" variant="relOutline" onClick={() => setPanel("comunicacion")}>Informar al COPASST</Button>
            </>
          ) : null}
        </div>
      </Caja>

      {version.revision_vencida ? <Aviso tono="atencion" titulo="La revisión anual está vencida">La matriz no cambia sola: abre una versión nueva.</Aviso> : null}

      {detalle.filas.length ? (
        <>
          {/* Los filtros acotan el resumen y la tabla; las versiones son de toda la matriz. */}
          {vista === "versiones" ? null : (
          <div className="flex flex-col gap-3 sm:flex-row">
            {porCentro ? null : (
              <Desplegable aria-label="Centro de trabajo" className="sm:w-64" value={centro} onChange={(e) => { setCentro(e.target.value); setCelda(""); }}>
                <option value="">Todos los centros</option>
                {referencias.centros.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
              </Desplegable>
            )}
            {configuracion.agrupacion === "area" ? null : (
              <Desplegable aria-label="Proceso" className="sm:w-64" value={proceso} onChange={(e) => { setProceso(e.target.value); setCelda(""); }}>
                <option value="">Todos los procesos</option>
                {referencias.procesos.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
              </Desplegable>
            )}
          </div>
          )}


          <Pestanas<Vista>
            etiqueta="Vistas de la matriz"
            valor={vista}
            alCambiar={(v) => poner({ vista: v })}
            pestanas={[
              { id: "resumen", nombre: "Resumen", icono: LayoutDashboard },
              { id: "matriz", nombre: "Matriz de riesgos", icono: Rows3, cuenta: visibles.length },
              { id: "versiones", nombre: "Versiones", icono: History, cuenta: detalle.versiones.length },
            ]}
          >
            <div className="space-y-4 pt-4">
              {vista === "resumen" ? (
          <div className="grid gap-4 xl:grid-cols-12">
            {ejes ? (
              <Caja papel="panel" className="xl:col-span-7">
                <h2 className="mb-2 text-sm font-bold text-rel-dark">Dónde están los riesgos</h2>
                <MapaCalor
                  ejeFilas={ejes.paso.nombre}
                  ejeColumnas={ejes.escala.nombre}
                  filas={ejes.bandas.map((b) => b.nombre)}
                  columnas={columnasDelMapa.map((o) => o.nombre)}
                  elegida={celda ? `${celda.split("-")[0]}-${columnasDelMapa.indexOf(ejes.escala.opciones[Number(celda.split("-")[1])])}` : ""}
                  alElegir={(clave) => {
                    if (!clave) return setCelda("");
                    const [fila, columna] = clave.split("-").map(Number);
                    setCelda(`${fila}-${indiceOpcion(columna)}`);
                    // Elegir un cruce lleva a la tabla con ese filtro puesto.
                    poner({ vista: "matriz" });
                  }}
                  celda={(fila, columna) => {
                    const aqui = delAlcance.filter((f) => enCelda(f, fila, indiceOpcion(columna)));
                    const posibles = nivelesDelCruce(metodo, ejes.bandas[fila].nombre, columnasDelMapa[columna].valor);
                    // El color es el peor nivel presente; si no hay nada, el peor posible.
                    const peor = metodo.niveles.map((n) => n.codigo).find((n) => aqui.some((f) => f.resultado?.nivel === n)) ?? posibles[0];
                    return { cuenta: aqui.length, tono: tonoDelNivel(metodo, peor).tono, nivel: aqui.length ? peor : posibles.join(" o ") };
                  }}
                  leyenda={metodo.niveles.map((n) => ({ nivel: `Nivel ${n.codigo}`, tono: tonoDelNivel(metodo, n.codigo).tono }))}
                />
              </Caja>
            ) : null}
            <Caja papel="panel" className="space-y-3 xl:col-span-5">
              <h2 className="text-sm font-bold text-rel-dark">Qué atender primero</h2>
              {(
                [
                  [porSuspender, "con actividades por suspender"],
                  [sinControl, `de ${delAlcance.length} sin ningún control`],
                  [pendientes, "controles por ejecutar"],
                  [sinValorar, "sin valorar"],
                ] as const
              ).map(([cuenta, texto]) => (
                <p key={texto} className="text-2xl font-black tabular-nums text-rel-dark">
                  {cuenta}
                  <span className="text-sm font-semibold text-rel-muted"> {texto}</span>
                </p>
              ))}
              <ul className="space-y-1 text-sm text-rel-dark">
                {metodo.niveles.map((n) => (
                  <li key={n.codigo}>
                    <span className="font-semibold">Nivel {n.codigo}, {n.aceptabilidad.toLowerCase()}:</span> {n.exige}
                  </li>
                ))}
              </ul>
            </Caja>
          </div>

              ) : null}
              {vista === "matriz" ? (
                <>
          <FiltroChips
            etiqueta="Nivel de riesgo"
            valor={nivel || "todos"}
            alCambiar={(v) => setNivel(v === "todos" ? "" : v)}
            opciones={[
              { valor: "todos", etiqueta: "Todos" },
              ...metodo.niveles.map((n) => ({ valor: n.codigo, etiqueta: `Nivel ${n.codigo}` })),
              ...(sinValorar ? [{ valor: "sin", etiqueta: "Sin valorar" }] : []),
            ]}
          />
          {celda ? (
            <Aviso tono="info" titulo="Viendo solo el cruce elegido en el mapa" acciones={<Button type="button" variant="relOutline" size="sm" onClick={() => setCelda("")}>Quitar el filtro</Button>}>
              {visibles.length} en este cruce.
            </Aviso>
          ) : null}

          <FiltroChips
            etiqueta="Cómo ver las filas"
            valor={lectura}
            alCambiar={(v) => setLectura(v as "agrupada" | "lista")}
            opciones={[
              { valor: "agrupada", etiqueta: "Agrupada por proceso y tarea" },
              { valor: "lista", etiqueta: "Lista" },
            ]}
          />
          {lectura === "agrupada" && visibles.length ? (
            <VistaAgrupada
              filas={visibles}
              grupoDe={(f) => nombreDe(referencias.procesos, f.proceso_id) || nombreDe(referencias.areas, f.area_id)}
              contextoDe={(f) => contextoCampos.map((c) => f.datos[c]).filter(Boolean).join(" › ")}
              columnas={columnas.filter((c) => c.clave !== "lugar")}
              claveFila={(f) => f.id}
              etiquetaTabla={definicion.nombre}
            />
          ) : (
            <TablaDatos
              filas={visibles}
              columnas={columnas}
              claveFila={(f) => f.id}
              etiquetaTabla={definicion.nombre}
              etiquetaElemento="peligros"
              vacio="Ningún peligro coincide con los filtros."
            />
          )}
                </>
              ) : null}
              {vista === "versiones" ? (
                <>
          <Caja papel="panel" className="space-y-3">
            <h2 className="text-sm font-bold text-rel-dark">Versiones</h2>
            <TablaDatos
              filas={detalle.versiones}
              columnas={columnasVersiones}
              claveFila={(v) => String(v.numero)}
              etiquetaTabla="Versiones de la matriz"
              etiquetaElemento="versiones"
              vacio="Todavía no hay versiones."
            />
          </Caja>
          <Caja papel="panel" className="space-y-3">
            <h2 className="text-sm font-bold text-rel-dark">Informada al COPASST o vigía</h2>
            {detalle.comunicaciones.length ? (
              <ul className="space-y-2 text-sm text-rel-dark">
                {detalle.comunicaciones.map((c) => (
                  <li key={`${c.fecha}-${c.soporte_url}`}>
                    <span className="font-semibold">{fecha(c.fecha)}</span>
                    {c.nota ? `. ${c.nota}` : ""}
                    {c.autor ? <span className="text-rel-muted">{` Registró ${c.autor}.`}</span> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-rel-muted">Sin registro de haberla informado.</p>
            )}
          </Caja>
                </>
              ) : null}
            </div>
          </Pestanas>
        </>
      ) : (
        <EstadoVacio escena="sgsstMatrizPeligros" titulo="La matriz no tiene filas" descripcion={editable ? "Agrega el primer peligro con «Nueva fila»." : "No hay nada que consultar en esta versión."} />
      )}

      {editable && (panel === "nueva" || enEdicion) ? (
        <PanelFilaEditable
          key={enEdicion?.id ?? "nueva"}
          base={base}
          matrizId={detalle.id}
          portada={portada}
          metodo={metodo}
          centroDeLaMatriz={detalle.centro_trabajo_id}
          fila={enEdicion ?? null}
          alCerrar={() => { setPanel(""); setAbierta(""); }}
          alCambiar={cargarDetalle}
          alReferencias={cargarPortada}
        />
      ) : enEdicion ? (
        <PanelFilaConsulta
          base={base}
          matrizId={detalle.id}
          definicion={definicion}
          metodo={metodo}
          fila={enEdicion}
          puedeSeguir={permisos.elaborar && vigente}
          accionesEn={accionesEn}
          alCerrar={() => setAbierta("")}
          alCambiar={cargarDetalle}
        />
      ) : null}

      {panelDeConfiguracion}
      {panel === "version" ? (
        <PanelNuevaVersion base={base} matrizId={detalle.id} motivos={definicion.motivos_revision} alCerrar={() => setPanel("")} alCambiar={async () => { poner({ version: "" }); await recargar(); }} />
      ) : null}
      {panel === "participantes" ? (
        <PanelParticipantes base={base} matrizId={detalle.id} actual={version.participantes ?? ""} alCerrar={() => setPanel("")} alCambiar={cargarDetalle} />
      ) : null}
      {panel === "comunicacion" ? <PanelComunicacion base={base} matrizId={detalle.id} alCerrar={() => setPanel("")} alCambiar={cargarDetalle} /> : null}
      {revision ? (
        <DialogoPublicar
          revision={revision}
          enviar={configuracion.requiere_aprobacion && version.estado === "borrador"}
          ocupado={ocupado}
          alCerrar={() => setRevision(null)}
          alConfirmar={() =>
            void accion(() => cambiarEstado(base, detalle.id, configuracion.requiere_aprobacion && version.estado === "borrador" ? "enviar" : "publicar"))
          }
        />
      ) : null}
    </div>
  );
}
