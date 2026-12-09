// Estándares: el mapa PHVA y la autoevaluación en la misma pantalla.
// El filtro y el estándar abierto viven en la URL, para poder compartirlos.
import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronRight, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Caja } from "@/shared/ui/Caja";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pestanas } from "@/shared/ui/Pestanas";
import { Pill } from "@/shared/ui/Pill";
import { BarraProgreso } from "@/shared/ui/Progreso";
import { SeccionPlegable } from "@/shared/ui/SeccionPlegable";
import { ESTANDARES, type Ciclo } from "./estandares";
import { FichaEstandar } from "./FichaEstandar";
import { BANDA, CICLOS, ESTADOS, PUNTAJE, cifra, logrado, suma } from "./modelo";

type FiltroCiclo = "todos" | Ciclo;
type FiltroEstado = "todos" | "pendientes" | "cumple" | "no_cumple" | "vencido" | "en_curso" | "sin_iniciar" | "no_aplica";

const abierto = (estado: string) => estado !== "cumple" && estado !== "no_aplica";

export default function EstandaresSgsstPage() {
  const [parametros, setParametros] = useSearchParams();
  const ciclo = (parametros.get("ciclo") ?? "todos") as FiltroCiclo;
  const estado = (parametros.get("estado") ?? "todos") as FiltroEstado;
  const texto = parametros.get("q") ?? "";
  const numeral = parametros.get("estandar");

  const cambiar = (clave: string, valor: string | null) => {
    const siguiente = new URLSearchParams(parametros);
    if (!valor || valor === "todos") siguiente.delete(clave);
    else siguiente.set(clave, valor);
    setParametros(siguiente, { replace: true });
  };

  const visibles = useMemo(() => {
    const q = texto.trim().toLowerCase();
    return ESTANDARES.filter(
      (e) =>
        (ciclo === "todos" || e.ciclo === ciclo) &&
        (estado === "todos" || (estado === "pendientes" ? abierto(e.estado) : e.estado === estado)) &&
        (!q || `${e.numeral} ${e.nombre} ${e.herramienta}`.toLowerCase().includes(q)),
    );
  }, [ciclo, estado, texto]);

  const grupos = [...new Set(visibles.map((e) => e.grupo))];
  const indice = visibles.findIndex((e) => e.numeral === numeral);
  const seleccionado = ESTANDARES.find((e) => e.numeral === numeral) ?? null;
  const contar = (f: (e: (typeof ESTANDARES)[number]) => boolean) => ESTANDARES.filter(f).length;

  const mover = (paso: -1 | 1) => {
    if (!visibles.length) return;
    const base = indice < 0 ? 0 : indice;
    cambiar("estandar", visibles[(base + paso + visibles.length) % visibles.length].numeral);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo="Resolución 0312 de 2019 · autoevaluación 2026"
        titulo="Estándares mínimos"
        descripcion={`${cifra(PUNTAJE)} de 100 puntos · ${BANDA.texto}. Abre un estándar para cumplirlo y calificarlo.`}
      />

      <Pestanas<FiltroCiclo>
        etiqueta="Ciclo PHVA"
        valor={ciclo}
        alCambiar={(v) => cambiar("ciclo", v)}
        pestanas={[
          { id: "todos", nombre: "Todo el ciclo", cuenta: ESTANDARES.length },
          ...(Object.keys(CICLOS) as Ciclo[]).map((c) => ({ id: c, nombre: CICLOS[c], cuenta: contar((e) => e.ciclo === c) })),
        ]}
      >
        <div className="space-y-4 pt-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-56 flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-rel-muted" aria-hidden="true" />
              <Input type="search" className="pl-9" value={texto} onChange={(e) => cambiar("q", e.target.value)} placeholder="Buscar por numeral o tema" aria-label="Buscar estándar" />
            </div>
            <FiltroChips<FiltroEstado>
              etiqueta="Estado"
              valor={estado}
              alCambiar={(v) => cambiar("estado", v)}
              opciones={[
                { valor: "todos", etiqueta: "Todos" },
                { valor: "pendientes", etiqueta: "Abiertos", cuenta: contar((e) => abierto(e.estado)) },
                { valor: "no_cumple", etiqueta: "No cumple", tono: "peligro", cuenta: contar((e) => e.estado === "no_cumple") },
                { valor: "vencido", etiqueta: "Vencidos", tono: "atencion", cuenta: contar((e) => e.estado === "vencido") },
                { valor: "cumple", etiqueta: "Cumple", tono: "exito", cuenta: contar((e) => e.estado === "cumple") },
              ]}
            />
          </div>

          {visibles.length === 0 ? (
            <EstadoVacio titulo="Nada coincide con el filtro" descripcion="Quita el filtro o prueba con otra palabra." escena="buscar" />
          ) : (
            grupos.map((grupo) => {
              const delGrupo = ESTANDARES.filter((e) => e.grupo === grupo);
              return (
                <SeccionPlegable
                  key={grupo}
                  titulo={grupo}
                  descripcion={`${cifra(logrado(delGrupo))} de ${cifra(suma(delGrupo))} puntos`}
                  estado={<div className="w-24 sm:w-40"><BarraProgreso tamano="sm" valor={logrado(delGrupo) / suma(delGrupo)} etiqueta={`Avance de ${grupo}`} /></div>}
                >
                  <ul className="space-y-2">
                    {visibles.filter((e) => e.grupo === grupo).map((e) => (
                      <li key={e.numeral}>
                        <Caja viva como="button" papel="fila" aire="ajustado" className="flex w-full items-center gap-3 text-left" onClick={() => cambiar("estandar", e.numeral)}>
                          <span className="w-12 shrink-0 text-sm font-semibold tabular-nums text-rel-muted">{e.numeral}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-rel-dark">{e.nombre}</span>
                            <span className="block text-xs text-rel-muted">{e.herramienta} · {cifra(e.peso)} %</span>
                          </span>
                          <Pill tono={ESTADOS[e.estado].tono}>{ESTADOS[e.estado].texto}</Pill>
                          <ChevronRight className="hidden h-4 w-4 shrink-0 text-rel-muted sm:block" aria-hidden="true" />
                        </Caja>
                      </li>
                    ))}
                  </ul>
                </SeccionPlegable>
              );
            })
          )}
        </div>
      </Pestanas>

      <FichaEstandar estandar={seleccionado} alCerrar={() => cambiar("estandar", null)} alMover={mover} />
    </div>
  );
}
