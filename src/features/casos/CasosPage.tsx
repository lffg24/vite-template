// Casos con seguimiento: accidentes, autorreportes y lo que siga, cada uno por sus pasos.
//
// El CORE ofrece los casos; el SG-SST declara los tipos. Las cifras salen del servidor.
import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, FolderOpen, Plus, Stethoscope } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  listarCasos, listarTiposCaso, obtenerPermisosCasos, resumenCasos,
  type CasoDetalle, type PaginaCasos, type ResumenCasos, type TipoCaso,
} from "@/services/casosService";
import { BuscadorListado } from "@/shared/ui/BuscadorListado";
import { Desplegable } from "@/shared/ui/Desplegable";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pill } from "@/shared/ui/Pill";
import { CeldaPrincipal, TablaDatos } from "@/shared/ui/TablaDatos";

import { FormularioCaso } from "./FormularioCaso";
import { ESTADO_CASO, fechaCorta } from "./formato";
import { PanelCaso } from "./PanelCaso";

type Filtro = "todos" | "abierto" | "cerrado" | "anulado";

export default function CasosPage() {
  const hoy = new Date().getFullYear();
  const [anio, setAnio] = useState(hoy);
  const [estado, setEstado] = useState<Filtro>("todos");
  const [tipo, setTipo] = useState("");
  const [q, setQ] = useState("");
  const [pagina, setPagina] = useState(1);
  const [tamano, setTamano] = useState(25);
  const [tipos, setTipos] = useState<TipoCaso[]>([]);
  const [permisos, setPermisos] = useState({ gestionar: false, personas: false });
  const [resumen, setResumen] = useState<ResumenCasos | null>(null);
  const [datos, setDatos] = useState<PaginaCasos | null>(null);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [formulario, setFormulario] = useState<{ caso: CasoDetalle | null } | null>(null);

  useEffect(() => {
    void listarTiposCaso().then(setTipos).catch(() => undefined);
    void obtenerPermisosCasos().then(setPermisos).catch(() => undefined);
  }, []);

  useEffect(() => {
    let vigente = true;
    setError("");
    resumenCasos(anio).then((r) => vigente && setResumen(r)).catch((e: Error) => vigente && setError(e.message));
    listarCasos({ tipo, estado: estado === "todos" ? "" : estado, anio, q, pagina, tamano })
      .then((p) => vigente && setDatos(p))
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [anio, estado, tipo, q, pagina, tamano, intento]);

  const refrescar = useCallback(() => setIntento((n) => n + 1), []);
  const filtrar = <T,>(poner: (v: T) => void) => (v: T) => {
    poner(v);
    setPagina(1);
  };
  const tipoDe = useMemo(() => new Map(tipos.map((t) => [t.clave, t])), [tipos]);
  const anios = [hoy, hoy - 1, hoy - 2];
  const tipoAbierto = abierto ? tipoDe.get(datos?.items.find((c) => c.id === abierto)?.tipo ?? "") : undefined;
  const sinCasos = resumen !== null && resumen.total + resumen.anulados === 0 && !q && !tipo && estado === "todos";

  const registrar = permisos.gestionar ? (
    <Button type="button" variant="rel" onClick={() => setFormulario({ caso: null })}>
      <Plus aria-hidden="true" />
      Registrar caso
    </Button>
  ) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo="Seguridad y salud"
        titulo="Casos con seguimiento"
        descripcion="Accidentes, incidentes y reportes de condiciones inseguras: cada uno avanza por pasos y se cierra con sus soportes."
        accion={registrar}
      />

      <div className="max-w-40">
        <Desplegable aria-label="Año" value={String(anio)} onChange={(e) => filtrar(setAnio)(Number(e.target.value))}>
          {anios.map((a) => <option key={a} value={a}>{a}</option>)}
        </Desplegable>
      </div>

      {error ? (
        <ErrorDeCarga mensaje={error} reintentar={refrescar} />
      ) : (
        <>
          {resumen ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <IndicadorKpi etiqueta="Abiertos" valor={resumen.abiertos} contexto={`de ${resumen.total} casos en ${anio}`} icono={FolderOpen} />
              <IndicadorKpi
                etiqueta="Con plazo vencido" valor={resumen.plazos_vencidos} icono={AlertTriangle}
                tono={resumen.plazos_vencidos ? "peligro" : "neutro"} contexto="Plazos sugeridos, por validar"
              />
              <IndicadorKpi etiqueta="Cerrados" valor={resumen.cerrados} icono={CheckCircle2} tono="exito" contexto={`${resumen.anulados} anulados`} />
              <IndicadorKpi
                etiqueta="Días de incapacidad" icono={Stethoscope} tono="neutro"
                valor={resumen.dias_incapacidad.casos_con_dato ? resumen.dias_incapacidad.total : "Sin dato"}
                contexto={`${resumen.dias_incapacidad.casos_con_dato} casos con el dato`}
              />
            </div>
          ) : null}

          {sinCasos ? (
            <EstadoVacio
              escena="sgsstReporteAccidentes"
              titulo={`Aún no hay casos en ${anio}`}
              descripcion="Registra un accidente, un incidente o el aviso de una condición insegura. Cada uno se atiende por pasos y queda su bitácora."
              accion={registrar}
            />
          ) : (
            <TablaDatos
              etiquetaTabla="Casos con seguimiento"
              etiquetaElemento="casos"
              filas={datos?.items ?? []}
              cargando={datos === null}
              claveFila={(c) => c.id}
              alActivarFila={(c) => setAbierto(c.id)}
              vacio="Ningún caso coincide con estos filtros."
              control={{ pagina, tamano, total: datos?.total ?? 0, onPagina: setPagina, onTamano: filtrar(setTamano) }}
              cabecera={
                <div className="space-y-3">
                  <FiltroChips<Filtro>
                    etiqueta="Estado del caso"
                    valor={estado}
                    alCambiar={filtrar(setEstado)}
                    opciones={[
                      { valor: "todos", etiqueta: "Todos" },
                      { valor: "abierto", etiqueta: "Abiertos", cuenta: resumen?.abiertos, tono: "neutro" },
                      { valor: "cerrado", etiqueta: "Cerrados", cuenta: resumen?.cerrados, tono: "exito" },
                      { valor: "anulado", etiqueta: "Anulados", cuenta: resumen?.anulados, tono: "neutro" },
                    ]}
                  />
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <BuscadorListado etiqueta="Buscar por título" alBuscar={filtrar(setQ)} />
                    </div>
                    <Desplegable aria-label="Tipo de caso" className="sm:w-64" value={tipo} onChange={(e) => filtrar(setTipo)(e.target.value)}>
                      <option value="">Todos los tipos</option>
                      {tipos.map((t) => <option key={t.clave} value={t.clave}>{t.nombre}</option>)}
                    </Desplegable>
                  </div>
                </div>
              }
              columnas={[
                {
                  clave: "titulo", titulo: "Caso", movil: "titular",
                  celda: (c) => <CeldaPrincipal titulo={c.titulo} apoyo={`N.º ${c.numero} · ${c.tipo_nombre}`} alAbrir={() => setAbierto(c.id)} />,
                },
                { clave: "fecha", titulo: "Ocurrió", celda: (c) => fechaCorta(c.ocurrio_el) },
                {
                  clave: "paso", titulo: "Paso",
                  celda: (c) => (
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      <Pill tono={ESTADO_CASO[c.estado].tono}>{c.estado === "abierto" ? c.paso_etiqueta : ESTADO_CASO[c.estado].texto}</Pill>
                      {c.plazo_vencido ? <Pill tono="peligro">Plazo vencido</Pill> : null}
                    </span>
                  ),
                },
                { clave: "responsable", titulo: "Responsable", celda: (c) => c.responsable ?? "Sin asignar" },
                {
                  clave: "persona", titulo: "Persona afectada",
                  celda: (c) => !c.persona ? "—" : c.persona.oculta ? "Reservada" : (c.persona.nombre ?? "Sin nombre"),
                },
              ]}
            />
          )}
        </>
      )}

      {abierto && tipoAbierto ? (
        <PanelCaso
          casoId={abierto}
          tipo={tipoAbierto}
          puedeGestionar={permisos.gestionar}
          alCerrar={() => setAbierto(null)}
          alCambiar={refrescar}
          alEditar={(caso) => {
            setAbierto(null);
            setFormulario({ caso });
          }}
        />
      ) : null}
      {formulario ? (
        <FormularioCaso
          tipos={tipos}
          caso={formulario.caso}
          puedeVerPersonas={permisos.personas}
          alCerrar={() => setFormulario(null)}
          alGuardado={(id) => {
            setFormulario(null);
            refrescar();
            if (id) setAbierto(id);
          }}
        />
      ) : null}
    </div>
  );
}
