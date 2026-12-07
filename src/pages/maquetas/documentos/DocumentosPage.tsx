// MAQUETA · Listado maestro: no se digita, es una vista siempre al día.
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FilePlus2, FileText, Settings2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Caja } from "@/shared/ui/Caja";
import { Campo } from "@/shared/ui/Campo";
import { Desplegable } from "@/shared/ui/Desplegable";
import { ESTADO_DOCUMENTO, type EstadoDocumento } from "@/shared/ui/EncabezadoDocumento";
import { SinResultados } from "@/shared/ui/EstadoVacio";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { PageHeader } from "@/shared/ui/PageHeader";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { Pill } from "@/shared/ui/Pill";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";

import { DOCUMENTOS, SISTEMAS, TIPOS, nombreSistema, nombreTipo, siguienteCodigo, type DocumentoEjemplo } from "./datos";

type Filtro = "todos" | EstadoDocumento;

const RUTA = "/maquetas/sgsst/documentos";

export default function DocumentosPage() {
  const navegar = useNavigate();
  const [params, setParams] = useSearchParams();
  const estado = (params.get("estado") ?? "todos") as Filtro;
  const sistema = params.get("sistema") ?? "";
  const tipo = params.get("tipo") ?? "";
  const q = params.get("q") ?? "";
  const [creando, setCreando] = useState(false);
  const [nuevo, setNuevo] = useState({ sistema: "SST", tipo: "PR", titulo: "" });

  const poner = (clave: string, valor: string) => {
    const copia = new URLSearchParams(params);
    if (valor && valor !== "todos") copia.set(clave, valor);
    else copia.delete(clave);
    setParams(copia, { replace: true });
  };

  const base = DOCUMENTOS.filter(
    (d) =>
      (!sistema || d.sistema === sistema) &&
      (!tipo || d.tipo === tipo) &&
      `${d.codigo} ${d.titulo}`.toLowerCase().includes(q.toLowerCase()),
  );
  const filas = base.filter((d) => estado === "todos" || d.estado === estado);

  const columnas: ColumnaTabla<DocumentoEjemplo>[] = [
    {
      clave: "codigo",
      titulo: "Código",
      ordenable: true,
      valor: (d) => d.codigo,
      celda: (d) => <span className="whitespace-nowrap font-semibold tabular-nums text-rel-dark">{d.codigo}</span>,
    },
    {
      clave: "titulo",
      titulo: "Documento",
      ordenable: true,
      valor: (d) => d.titulo,
      movil: "titular",
      celda: (d) => (
        <Link
          viewTransition
          to={`${RUTA}/${d.codigo}`}
          className="flex min-h-11 flex-col justify-center rounded-rel-control text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="text-sm font-semibold text-rel-dark">{d.titulo}</span>
          <span className="text-xs text-rel-muted">
            {nombreTipo(d.tipo)} · {nombreSistema(d.sistema)}
          </span>
        </Link>
      ),
    },
    { clave: "version", titulo: "Versión", alineacion: "derecha", celda: (d) => <span className="tabular-nums">{d.version}</span> },
    {
      clave: "estado",
      titulo: "Estado",
      valor: (d) => d.estado,
      celda: (d) => <Pill tono={ESTADO_DOCUMENTO[d.estado].tono}>{ESTADO_DOCUMENTO[d.estado].texto}</Pill>,
    },
    { clave: "vigencia", titulo: "Vigencia", celda: (d) => <span className="whitespace-nowrap text-sm text-rel-muted">{d.vigencia ?? "Sin aprobar"}</span> },
    { clave: "revision", titulo: "Revisar antes de", celda: (d) => <span className="whitespace-nowrap text-sm text-rel-muted">{d.revision ?? "No aplica"}</span> },
  ];

  const codigoNuevo = siguienteCodigo(nuevo.sistema, nuevo.tipo);
  const plantilla = TIPOS.find((t) => t.sigla === nuevo.tipo)!;

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo="Control documental"
        titulo="Documentos"
        descripcion="Listado maestro siempre al día: código, versión, estado y próxima revisión."
        icono={FileText}
        accion={
          <Button type="button" variant="rel" onClick={() => setCreando(true)}>
            <FilePlus2 aria-hidden="true" />
            Nuevo documento
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Input
          aria-label="Buscar documentos"
          placeholder="Buscar por código o título"
          value={q}
          onChange={(e) => poner("q", e.target.value)}
          className="sm:max-w-xs"
        />
        <Desplegable aria-label="Sistema" className="sm:w-60" value={sistema} onChange={(e) => poner("sistema", e.target.value)}>
          <option value="">Todos los sistemas</option>
          {SISTEMAS.map((s) => (
            <option key={s.sigla} value={s.sigla}>
              {s.nombre}
            </option>
          ))}
        </Desplegable>
        <Desplegable aria-label="Tipo de documento" className="sm:w-56" value={tipo} onChange={(e) => poner("tipo", e.target.value)}>
          <option value="">Todos los tipos</option>
          {TIPOS.map((t) => (
            <option key={t.sigla} value={t.sigla}>
              {t.nombre}
            </option>
          ))}
        </Desplegable>
        <Button type="button" variant="relGhost" className="sm:ml-auto" onClick={() => navegar(`${RUTA}/configuracion`)}>
          <Settings2 aria-hidden="true" />
          Codificación
        </Button>
      </div>

      <FiltroChips<Filtro>
        etiqueta="Estado del documento"
        valor={estado}
        alCambiar={(v) => poner("estado", v)}
        opciones={[
          { valor: "todos", etiqueta: "Todos", cuenta: base.length },
          ...(Object.keys(ESTADO_DOCUMENTO) as EstadoDocumento[]).map((e) => ({
            valor: e,
            etiqueta: ESTADO_DOCUMENTO[e].texto,
            cuenta: base.filter((d) => d.estado === e).length,
          })),
        ]}
      />

      {filas.length ? (
        <TablaDatos
          filas={filas}
          columnas={columnas}
          claveFila={(d) => d.codigo}
          etiquetaTabla="Listado maestro de documentos"
          etiquetaElemento="documentos"
          pieSoloSiExcede
        />
      ) : (
        <SinResultados elemento="documento" limpiar={() => setParams({}, { replace: true })} />
      )}

      <PanelLateral
        abierto={creando}
        alCerrar={() => setCreando(false)}
        antetitulo="Nuevo documento"
        titulo="¿Qué vas a escribir?"
        alEnviar={(e) => {
          e.preventDefault();
          if (!nuevo.titulo.trim()) return;
          navegar(`${RUTA}/${codigoNuevo}?titulo=${encodeURIComponent(nuevo.titulo.trim())}`);
        }}
        acciones={
          <>
            <Button type="button" variant="relGhost" onClick={() => setCreando(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="rel" disabled={!nuevo.titulo.trim()}>
              Crear borrador
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Campo id="nuevo-sistema" etiqueta="Sistema" obligatorio>
            <Desplegable id="nuevo-sistema" value={nuevo.sistema} onChange={(e) => setNuevo({ ...nuevo, sistema: e.target.value })}>
              {SISTEMAS.map((s) => (
                <option key={s.sigla} value={s.sigla}>
                  {s.nombre}
                </option>
              ))}
            </Desplegable>
          </Campo>
          <Campo id="nuevo-tipo" etiqueta="Tipo de documento" obligatorio>
            <Desplegable id="nuevo-tipo" value={nuevo.tipo} onChange={(e) => setNuevo({ ...nuevo, tipo: e.target.value })}>
              {TIPOS.map((t) => (
                <option key={t.sigla} value={t.sigla}>
                  {t.nombre}
                </option>
              ))}
            </Desplegable>
          </Campo>
          <Campo id="nuevo-titulo" etiqueta="Título" obligatorio>
            <Input id="nuevo-titulo" value={nuevo.titulo} maxLength={160} onChange={(e) => setNuevo({ ...nuevo, titulo: e.target.value })} />
          </Campo>
          <Caja tono="hundida" aire="ajustado">
            <p className="text-xs text-rel-muted">Código que recibirá</p>
            <p className="text-xl font-black tabular-nums text-rel-dark">{codigoNuevo}</p>
            <p className="mt-2 text-xs text-rel-muted">
              Plantilla con {plantilla.secciones.length} secciones: {plantilla.secciones.join(", ")}.
            </p>
          </Caja>
        </div>
      </PanelLateral>
    </div>
  );
}
