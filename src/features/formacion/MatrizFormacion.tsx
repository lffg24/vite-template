// La matriz de un cargo: colaboradores en filas, formación exigida en columnas.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  obtenerMatrizFormacion, type EstadoFormacion, type FilaMatriz, type Matriz, type ResumenFormacion, type Requisito,
} from "@/services/formacionService";
import { BuscadorListado } from "@/shared/ui/BuscadorListado";
import { Caja } from "@/shared/ui/Caja";
import { Desplegable } from "@/shared/ui/Desplegable";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { Pill } from "@/shared/ui/Pill";
import { CeldaPrincipal, TablaDatos } from "@/shared/ui/TablaDatos";

import { ESTADO_FORMACION, fechaFormacion, pctFormacion } from "./formatoFormacion";
import { RegistroDeFormacion } from "./RegistroFormacion";

type Filtro = EstadoFormacion | "todos";

export function MatrizDeFormacion({
  resumen,
  cargoInicial,
  puedeGestionar,
  version,
  alCambiar,
}: {
  resumen: ResumenFormacion;
  cargoInicial: number | null;
  puedeGestionar: boolean;
  version: number;
  alCambiar: () => void;
}) {
  const cargos = resumen.por_cargo;
  const [cargo, setCargo] = useState<number | null>(cargoInicial ?? cargos[0]?.cargo_id ?? null);
  const [estado, setEstado] = useState<Filtro>("todos");
  const [q, setQ] = useState("");
  const [pagina, setPagina] = useState(1);
  const [tamano, setTamano] = useState(25);
  const [matriz, setMatriz] = useState<Matriz | null>(null);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const [persona, setPersona] = useState<number | null>(null);
  const [anotando, setAnotando] = useState<Requisito | null>(null);

  useEffect(() => {
    if (cargo === null) return;
    let vigente = true;
    setError("");
    obtenerMatrizFormacion({ cargo_id: cargo, q, estado: estado === "todos" ? undefined : estado, pagina, tamano })
      .then((m) => vigente && setMatriz(m))
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [cargo, q, estado, pagina, tamano, version, intento]);

  if (cargo === null) {
    return <EstadoVacio titulo="Elige formación para algún cargo" descripcion="La matriz aparece cuando un cargo tiene requisitos de formación." />;
  }
  if (error) return <ErrorDeCarga mensaje={error} reintentar={() => setIntento((n) => n + 1)} />;

  const filtrar = <T,>(poner: (v: T) => void) => (v: T) => {
    poner(v);
    setPagina(1);
  };
  const cuenta = (e: EstadoFormacion) => matriz?.estados[e];
  const seleccionada: FilaMatriz | undefined = matriz?.filas.find((f) => f.empleado_id === persona);
  const refrescar = () => {
    setIntento((n) => n + 1);
    alCambiar();
  };

  return (
    <>
      <TablaDatos
        etiquetaTabla={`Matriz de formación del cargo ${matriz?.cargo ?? ""}`}
        etiquetaElemento="colaboradores"
        filas={matriz?.filas ?? []}
        cargando={matriz === null}
        claveFila={(f) => String(f.empleado_id)}
        vacio="Ningún colaborador coincide con estos filtros."
        control={{ pagina, tamano, total: matriz?.total ?? 0, onPagina: setPagina, onTamano: filtrar(setTamano) }}
        cabecera={
          <div className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Desplegable aria-label="Cargo" className="sm:w-64" value={String(cargo)} onChange={(e) => { setMatriz(null); filtrar(setCargo)(Number(e.target.value)); }}>
                {cargos.map((c) => <option key={c.cargo_id} value={c.cargo_id}>{c.cargo}</option>)}
              </Desplegable>
              <div className="min-w-0 flex-1">
                <BuscadorListado etiqueta="Buscar por nombre o cédula" alBuscar={filtrar(setQ)} />
              </div>
              {matriz ? <p className="text-sm text-rel-muted">Cobertura <strong className="text-rel-dark">{pctFormacion(matriz.cobertura.valor)}</strong></p> : null}
            </div>
            <FiltroChips<Filtro>
              etiqueta="Estado de la formación"
              valor={estado}
              alCambiar={filtrar(setEstado)}
              opciones={[
                { valor: "todos", etiqueta: "Todos" },
                { valor: "falta", etiqueta: "Faltan", cuenta: cuenta("falta"), tono: "peligro" },
                { valor: "vencido", etiqueta: "Vencidas", cuenta: cuenta("vencido"), tono: "peligro" },
                { valor: "por_vencer", etiqueta: "Por vencer", cuenta: cuenta("por_vencer"), tono: "atencion" },
                { valor: "en_curso", etiqueta: "En curso", cuenta: cuenta("en_curso") },
                { valor: "vigente", etiqueta: "Vigentes", cuenta: cuenta("vigente"), tono: "exito" },
              ]}
            />
          </div>
        }
        columnas={[
          {
            clave: "nombre", titulo: "Colaborador", movil: "titular",
            celda: (f) => <CeldaPrincipal titulo={f.nombre} apoyo={f.cedula ? `C.C. ${f.cedula}` : undefined} alAbrir={() => setPersona(f.empleado_id)} />,
          },
          ...(matriz?.requisitos ?? []).map((r) => ({
            clave: r.id,
            titulo: r.nombre,
            celda: (f: FilaMatriz) => {
              const c = f.celdas[r.id];
              return <Pill tono={ESTADO_FORMACION[c.estado].tono}>{ESTADO_FORMACION[c.estado].texto}</Pill>;
            },
          })),
        ]}
      />

      {seleccionada && matriz ? (
        <PanelLateral
          abierto
          ancho="mitad"
          alCerrar={() => setPersona(null)}
          antetitulo={`Formación · ${matriz.cargo}`}
          titulo={seleccionada.nombre}
          descripcion={seleccionada.cedula ? `C.C. ${seleccionada.cedula}` : undefined}
        >
          <ul className="space-y-3">
            {matriz.requisitos.map((r) => {
              const c = seleccionada.celdas[r.id];
              const pendiente = c.estado === "falta" || c.estado === "vencido" || c.estado === "convocado";
              return (
                <li key={r.id}>
                  <Caja papel="fila" aire="ajustado" className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-w-40 flex-1 text-sm font-semibold text-rel-dark">{r.nombre}</span>
                      <Pill tono={ESTADO_FORMACION[c.estado].tono}>{ESTADO_FORMACION[c.estado].texto}</Pill>
                    </div>
                    <p className="text-xs text-rel-muted">
                      {r.fuente === "CAPACITACIONES" ? "Curso de Capacitaciones" : "Anotada a mano"}
                      {c.vence_el ? ` · vence ${fechaFormacion(c.vence_el)}` : ""}
                      {c.estado === "sin_fuente" ? " · Tu rol no puede consultar Capacitaciones" : ""}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="relOutline" size="sm" onClick={() => setAnotando(r)}>
                        {puedeGestionar ? "Anotar formación" : "Ver lo anotado"}
                      </Button>
                      {r.fuente === "CAPACITACIONES" && pendiente && matriz.capacitaciones.ruta ? (
                        <Button asChild variant="relOutline" size="sm">
                          <Link to={matriz.capacitaciones.ruta}>
                            <ExternalLink aria-hidden="true" />
                            Convocar en Capacitaciones
                          </Link>
                        </Button>
                      ) : null}
                    </div>
                  </Caja>
                </li>
              );
            })}
          </ul>
        </PanelLateral>
      ) : null}

      {anotando && seleccionada ? (
        <RegistroDeFormacion
          requisito={anotando}
          empleadoId={seleccionada.empleado_id}
          nombre={seleccionada.nombre}
          puedeGestionar={puedeGestionar}
          alCerrar={() => setAnotando(null)}
          alCambiar={refrescar}
        />
      ) : null}
    </>
  );
}
