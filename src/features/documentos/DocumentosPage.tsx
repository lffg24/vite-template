// Listado maestro: no se digita, es una vista siempre al día de lo que hay.
//
// El control documental es del CORE: cada módulo monta estas pantallas bajo su
// propia ruta (`base`).
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FilePlus2, FileText, Settings2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useListadoCursor } from "@/hooks/useListadoCursor";
import { listarDocumentos, listarSiglas, obtenerPermisosDocumentos, type DocumentoFila, type Sigla } from "@/services/documentosService";
import { BuscadorListado } from "@/shared/ui/BuscadorListado";
import { Desplegable } from "@/shared/ui/Desplegable";
import { ESTADO_DOCUMENTO, type EstadoDocumento } from "@/shared/ui/EncabezadoDocumento";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pill } from "@/shared/ui/Pill";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";

import { NuevoDocumentoPanel } from "./NuevoDocumentoPanel";

type Filtro = "todos" | EstadoDocumento;

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" });

export default function DocumentosPage({ base, sistemaSugerido }: { base: string; sistemaSugerido?: string }) {
  const navegar = useNavigate();
  const [params, setParams] = useSearchParams();
  const estado = (params.get("estado") ?? "todos") as Filtro;
  const sistema = params.get("sistema") ?? "";
  const tipo = params.get("tipo") ?? "";
  const q = params.get("q") ?? "";
  const [creando, setCreando] = useState(false);
  const [siglas, setSiglas] = useState<Sigla[]>([]);
  const [errorSiglas, setErrorSiglas] = useState("");
  const [intento, setIntento] = useState(0);
  // Sin respuesta se ofrece: el servidor es quien decide.
  const [puedeElaborar, setPuedeElaborar] = useState(true);
  useEffect(() => {
    void obtenerPermisosDocumentos().then((p) => setPuedeElaborar(p.elaborar)).catch(() => undefined);
  }, []);

  useEffect(() => {
    let vigente = true;
    setErrorSiglas("");
    listarSiglas()
      .then((s) => vigente && setSiglas(s))
      .catch((e: Error) => vigente && setErrorSiglas(e.message));
    return () => {
      vigente = false;
    };
  }, [intento]);

  const lista = useListadoCursor<DocumentoFila>(
    (cursor) =>
      listarDocumentos({
        buscar: q,
        sistema_valor_id: sistema,
        tipo_valor_id: tipo,
        estado: estado === "todos" ? undefined : estado,
        cursor,
      }),
    JSON.stringify([q, sistema, tipo, estado]),
  );

  const poner = (clave: string, valor: string) => {
    const copia = new URLSearchParams(params);
    if (valor && valor !== "todos") copia.set(clave, valor);
    else copia.delete(clave);
    setParams(copia, { replace: true });
  };

  const columnas: ColumnaTabla<DocumentoFila>[] = [
    {
      clave: "codigo",
      titulo: "Código",
      celda: (d) => <span className="whitespace-nowrap font-semibold tabular-nums text-rel-dark">{d.codigo}</span>,
    },
    {
      clave: "titulo",
      titulo: "Documento",
      movil: "titular",
      celda: (d) => (
        <Link
          viewTransition
          to={`${base}/${d.id}`}
          className="flex min-h-11 flex-col justify-center rounded-rel-control text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="text-sm font-semibold text-rel-dark">{d.titulo}</span>
          <span className="text-xs text-rel-muted">
            {d.tipo_etiqueta} · {d.sistema_etiqueta}
          </span>
        </Link>
      ),
    },
    { clave: "version", titulo: "Versión", alineacion: "derecha", celda: (d) => <span className="tabular-nums">{d.version}</span> },
    {
      clave: "estado",
      titulo: "Estado",
      celda: (d) => <Pill tono={ESTADO_DOCUMENTO[d.estado].tono}>{ESTADO_DOCUMENTO[d.estado].texto}</Pill>,
    },
    { clave: "actualizado", titulo: "Actualizado", celda: (d) => <span className="whitespace-nowrap text-sm text-rel-muted">{fecha(d.actualizado_en)}</span> },
  ];

  const hayFiltros = Boolean(q || sistema || tipo || estado !== "todos");
  const opciones = (clase: Sigla["clase"]) =>
    siglas.filter((s) => s.clase === clase).map((s) => <option key={s.valor_id} value={s.valor_id}>{s.etiqueta}</option>);

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo="Control documental"
        titulo="Documentos"
        descripcion="Listado maestro siempre al día: código, versión y estado."
        icono={FileText}
        illustration="sgsstDocumentoPdf"
        accion={
          puedeElaborar ? (
            <Button type="button" variant="rel" disabled={!siglas.length} onClick={() => setCreando(true)}>
              <FilePlus2 aria-hidden="true" />
              Nuevo documento
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FiltroChips<Filtro>
          etiqueta="Estado del documento"
          valor={estado}
          alCambiar={(v) => poner("estado", v)}
          opciones={[
            { valor: "todos", etiqueta: "Todos" },
            ...(Object.keys(ESTADO_DOCUMENTO) as EstadoDocumento[]).map((e) => ({ valor: e, etiqueta: ESTADO_DOCUMENTO[e].texto })),
          ]}
        />
        <Button type="button" variant="relGhost" onClick={() => navegar(`${base}/codificacion`)}>
          <Settings2 aria-hidden="true" />
          Codificación y plantillas
        </Button>
      </div>

      <ErrorDeCarga mensaje={errorSiglas || lista.error} reintentar={() => { setIntento((n) => n + 1); lista.recargar(); }} />

      <TablaDatos
        filas={lista.filas}
        columnas={columnas}
        claveFila={(d) => d.id}
        alActivarFila={(d) => navegar(`${base}/${d.id}`)}
        etiquetaTabla="Listado maestro de documentos"
        etiquetaElemento="documentos"
        control={lista.control}
        cargando={lista.cargando}
        escenaVacio={hayFiltros ? "buscar" : "sgsstDocumentoPdf"}
        vacio={hayFiltros ? "Ningún documento coincide con los filtros." : "Todavía no hay documentos. Crea el primero."}
        cabecera={
          <div className="space-y-3">
            <BuscadorListado etiqueta="Buscar por código o título" alBuscar={(v) => poner("q", v)} />
            <div className="flex flex-col gap-3 sm:flex-row">
              <Desplegable aria-label="Sistema" className="sm:w-64" value={sistema} onChange={(e) => poner("sistema", e.target.value)}>
                <option value="">Todos los sistemas</option>
                {opciones("sistema")}
              </Desplegable>
              <Desplegable aria-label="Tipo de documento" className="sm:w-64" value={tipo} onChange={(e) => poner("tipo", e.target.value)}>
                <option value="">Todos los tipos</option>
                {opciones("tipo")}
              </Desplegable>
            </div>
          </div>
        }
      />

      {creando ? <NuevoDocumentoPanel siglas={siglas} sistemaSugerido={sistemaSugerido} alCerrar={() => setCreando(false)} alCreado={(id) => navegar(`${base}/${id}`)} /> : null}
    </div>
  );
}
