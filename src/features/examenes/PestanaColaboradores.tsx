// Los colaboradores con el estado de su evaluación médica, para trabajar la lista:
// quién está vencido, quién no tiene examen, quién tiene restricciones.
import { useEffect, useState } from "react";
import { ShieldAlert, UserPlus } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { leerEmpresaActiva } from "@/features/contexto/contextoEventos";

import {
  listarPersonasExamenes, type CatalogosExamenes, type EstadoExamen, type PaginaPersonas, type PerfilCargo, type ResumenExamenes,
} from "@/services/examenesService";
import { BuscadorListado } from "@/shared/ui/BuscadorListado";
import { Casilla } from "@/shared/ui/Casilla";
import { Desplegable } from "@/shared/ui/Desplegable";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { Pill } from "@/shared/ui/Pill";
import { CeldaPrincipal, TablaDatos } from "@/shared/ui/TablaDatos";

import { ESTADO_EXAMEN, etiquetaDe, fechaCorta } from "./formato";
import { FichaPersona } from "./FichaPersona";

type Filtro = EstadoExamen | "todos";

export function PestanaColaboradores({
  catalogos,
  resumen,
  cargos,
  puedeGestionar,
  version,
  alCambiar,
}: {
  catalogos: CatalogosExamenes;
  resumen: ResumenExamenes | null;
  cargos: PerfilCargo[];
  puedeGestionar: boolean;
  /** Sube cuando algo cambió fuera de esta pestaña, para volver a leer. */
  version: number;
  alCambiar: () => void;
}) {
  const [estado, setEstado] = useState<Filtro>("todos");
  const [q, setQ] = useState("");
  const [cargo, setCargo] = useState("");
  const [soloRestricciones, setSoloRestricciones] = useState(false);
  const [pagina, setPagina] = useState(1);
  const [tamano, setTamano] = useState(25);
  const [datos, setDatos] = useState<PaginaPersonas | null>(null);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const [abierta, setAbierta] = useState<number | null>(null);

  useEffect(() => {
    let vigente = true;
    setError("");
    listarPersonasExamenes({
      q, estado: estado === "todos" ? "" : estado, cargo_id: cargo ? Number(cargo) : "",
      con_restricciones: soloRestricciones, pagina, tamano,
    })
      .then((p) => vigente && setDatos(p))
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [q, estado, cargo, soloRestricciones, pagina, tamano, version, intento]);

  const filtrar = <T,>(poner: (v: T) => void) => (v: T) => {
    poner(v);
    setPagina(1);
  };
  const cuenta = (e: EstadoExamen) => resumen?.estados[e];
  // El alta de colaboradores vive en su propio módulo; desde aquí solo se llega a él.
  const { tenantId } = useAuth();
  const empresa = leerEmpresaActiva() ?? tenantId;
  const rutaColaboradores = empresa ? `/psicosocial/empresas/${empresa}/empleados` : "/psicosocial/empresas";

  if (error) return <ErrorDeCarga mensaje={error} reintentar={() => setIntento((n) => n + 1)} />;

  return (
    <>
      <TablaDatos
        etiquetaTabla="Colaboradores y estado de su evaluación médica"
        etiquetaElemento="colaboradores"
        filas={datos?.items ?? []}
        cargando={datos === null}
        claveFila={(p) => String(p.empleado_id)}
        alActivarFila={(p) => setAbierta(p.empleado_id)}
        vacio={
          resumen?.total === 0 ? (
            <EstadoVacio
              escena="companyManagement"
              titulo="Aún no hay colaboradores en esta empresa"
              descripcion="Regístralos uno a uno o con un archivo de Excel y vuelve aquí a anotar su evaluación médica."
              accion={
                <Button asChild variant="rel">
                  <Link to={rutaColaboradores}>
                    <UserPlus aria-hidden="true" />
                    Registrar colaboradores
                  </Link>
                </Button>
              }
            />
          ) : (
            "Ningún colaborador coincide con estos filtros."
          )
        }
        control={{ pagina, tamano, total: datos?.total ?? 0, onPagina: setPagina, onTamano: filtrar(setTamano) }}
        cabecera={
          <div className="space-y-3">
            <FiltroChips<Filtro>
              etiqueta="Estado de la evaluación"
              valor={estado}
              alCambiar={filtrar(setEstado)}
              opciones={[
                { valor: "todos", etiqueta: "Todos", cuenta: resumen?.total },
                { valor: "vencido", etiqueta: "Vencidos", cuenta: cuenta("vencido"), tono: "peligro" },
                { valor: "por_vencer", etiqueta: "Por vencer", cuenta: cuenta("por_vencer"), tono: "atencion" },
                { valor: "sin_examen", etiqueta: "Sin examen", cuenta: cuenta("sin_examen"), tono: "neutro" },
                { valor: "vigente", etiqueta: "Vigentes", cuenta: cuenta("vigente"), tono: "exito" },
              ]}
            />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <BuscadorListado etiqueta="Buscar por nombre o cédula" alBuscar={filtrar(setQ)} />
              </div>
              <Desplegable aria-label="Cargo" className="sm:w-56" value={cargo} onChange={(e) => filtrar(setCargo)(e.target.value)}>
                <option value="">Todos los cargos</option>
                {cargos.map((c) => <option key={c.cargo_id} value={c.cargo_id}>{c.cargo}</option>)}
              </Desplegable>
              <Casilla etiqueta="Con restricciones" marcada={soloRestricciones} alCambiar={filtrar(setSoloRestricciones)} />
            </div>
          </div>
        }
        columnas={[
          {
            clave: "nombre", titulo: "Colaborador", movil: "titular",
            celda: (p) => <CeldaPrincipal titulo={p.nombre} apoyo={p.cedula ? `C.C. ${p.cedula}` : undefined} alAbrir={() => setAbierta(p.empleado_id)} />,
          },
          { clave: "cargo", titulo: "Cargo", celda: (p) => p.cargo ?? "Sin cargo" },
          {
            clave: "estado", titulo: "Estado",
            celda: (p) => <Pill tono={ESTADO_EXAMEN[p.estado].tono}>{ESTADO_EXAMEN[p.estado].texto}</Pill>,
          },
          { clave: "ultimo", titulo: "Último examen", celda: (p) => fechaCorta(p.fecha_examen) },
          { clave: "vence", titulo: "Vence", celda: (p) => fechaCorta(p.proxima_fecha) },
          {
            clave: "concepto", titulo: "Concepto",
            celda: (p) => (
              <span className="inline-flex items-center gap-1.5">
                {p.concepto ? etiquetaDe(catalogos.conceptos, p.concepto) : "—"}
                {p.tiene_restricciones ? (
                  <ShieldAlert role="img" aria-label="Tiene restricciones" className="size-4 text-rel-warning" />
                ) : null}
              </span>
            ),
          },
        ]}
      />
      {abierta !== null ? (
        <FichaPersona
          empleadoId={abierta}
          catalogos={catalogos}
          puedeGestionar={puedeGestionar}
          alCerrar={() => setAbierta(null)}
          alCambiar={() => {
            setIntento((n) => n + 1);
            alCambiar();
          }}
        />
      ) : null}
    </>
  );
}
