// Cada cifra con su ficha, su meta y su origen. El motor es del CORE.
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, CircleHelp, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { obtenerPermisosAcciones } from "@/services/accionesService";
import {
  listarIndicadores, obtenerPermisosIndicadores, type EstadoIndicador, type Indicador, type PermisosIndicadores,
} from "@/services/indicadoresService";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { PageHeader } from "@/shared/ui/PageHeader";
import { TarjetaIndicador } from "@/shared/ui/reporte";

import { cifra, numero, periodo } from "./formato";
import { PanelFicha } from "./PanelFicha";
import { PanelIndicador } from "./PanelIndicador";

type Filtro = "todos" | EstadoIndicador;
const ROTULO = {
  cumple: { tono: "exito", texto: "En meta" },
  fuera: { tono: "peligro", texto: "Fuera de meta" },
  sin_dato: { tono: "atencion", texto: "Falta cerrar" },
} as const;
const GRUPOS = { estructura: "Estructura", proceso: "Proceso", resultado: "Resultado" };

export default function IndicadoresPage() {
  const [datos, setDatos] = useState<Indicador[] | null>(null);
  const [permisos, setPermisos] = useState<PermisosIndicadores>({ gestionar: false, cerrar: false });
  const [puedeAbrirAccion, setPuedeAbrirAccion] = useState(false);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [abierto, setAbierto] = useState<string | null>(null);
  const [ficha, setFicha] = useState<{ indicador: Indicador | null } | null>(null);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const refrescar = useCallback(() => setIntento((n) => n + 1), []);

  useEffect(() => {
    void obtenerPermisosIndicadores().then(setPermisos).catch(() => undefined);
    void obtenerPermisosAcciones().then((p) => setPuedeAbrirAccion(p.gestionar)).catch(() => undefined);
  }, []);

  useEffect(() => {
    let vigente = true;
    setError("");
    listarIndicadores()
      .then((d) => vigente && setDatos(d))
      .catch((e: Error) => vigente && setError(e.message));
    return () => { vigente = false; };
  }, [intento]);

  const activos = (datos ?? []).filter((i) => i.activo);
  const cuenta = (e: EstadoIndicador) => activos.filter((i) => i.estado === e).length;
  const visibles = (datos ?? []).filter((i) => filtro === "todos" || (i.activo && i.estado === filtro));
  const botonNuevo = permisos.gestionar ? (
    <Button type="button" variant="rel" onClick={() => setFicha({ indicador: null })}>
      <Plus aria-hidden="true" />
      Nuevo indicador
    </Button>
  ) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo="Verificar"
        titulo="Indicadores"
        illustration="sgsstIndicadores"
        ambiente="esquina"
        descripcion="Cada cifra con su ficha, su meta y de dónde sale. El periodo cerrado queda sellado."
        accion={datos?.length ? botonNuevo : undefined}
      />

      {error ? (
        <ErrorDeCarga mensaje={error} reintentar={refrescar} />
      ) : !datos ? (
        <p className="text-sm text-rel-muted" role="status">Cargando indicadores…</p>
      ) : !datos.length ? (
        <EstadoVacio
          titulo="Todavía no hay indicadores"
          descripcion="Empieza con las fichas sugeridas y ponles tu meta."
          escena="sgsstIndicadores"
          accion={botonNuevo}
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-3 [&>*]:flex-1 [&>*]:basis-[8.5rem]">
            <IndicadorKpi etiqueta="Fuera de meta" valor={cuenta("fuera")} contexto="Último periodo terminado" icono={AlertTriangle} tono="atencion" />
            <IndicadorKpi etiqueta="En meta" valor={cuenta("cumple")} contexto={`de ${activos.length} indicadores`} icono={CheckCircle2} />
            <IndicadorKpi etiqueta="Falta cerrar" valor={cuenta("sin_dato")} contexto="Sin dato no es cero" icono={CircleHelp} />
          </div>

          <FiltroChips<Filtro>
            etiqueta="Filtrar por estado"
            valor={filtro}
            alCambiar={setFiltro}
            opciones={[
              { valor: "todos", etiqueta: "Todos", cuenta: datos.length },
              { valor: "fuera", etiqueta: "Fuera de meta", cuenta: cuenta("fuera"), tono: "peligro" },
              { valor: "sin_dato", etiqueta: "Falta cerrar", cuenta: cuenta("sin_dato"), tono: "atencion" },
            ]}
          />

          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-3">
            {visibles.map((i) => (
              <li key={i.id}>
                <TarjetaIndicador
                  nombre={i.nombre}
                  estado={i.activo ? ROTULO[i.estado] : { tono: "neutro", texto: "Inactivo" }}
                  valor={cifra(i.serie[i.serie.length - 1]?.valor ?? null, i.unidad)}
                  referencia={`meta ${i.sentido === "maximo" ? "máx." : "mín."} ${cifra(i.meta, i.unidad)}`}
                  serie={i.serie.map((p) => p.valor)}
                  meta={i.meta}
                  etiquetaSerie={`${i.nombre}, de ${periodo(i.serie[0].periodo, i.periodicidad)} a ${periodo(i.serie[i.serie.length - 1].periodo, i.periodicidad)}`}
                  formatear={numero}
                  pie={`${GRUPOS[i.grupo]} · ${i.calculo ? "Calculado" : "Declarado"} · ${periodo(i.serie[i.serie.length - 1].periodo, i.periodicidad)}`}
                  alAbrir={() => setAbierto(i.id)}
                />
              </li>
            ))}
          </ul>
        </>
      )}

      {abierto ? (
        <PanelIndicador
          id={abierto}
          permisos={permisos}
          puedeAbrirAccion={puedeAbrirAccion}
          alCerrar={() => setAbierto(null)}
          alCambiado={refrescar}
          alEditar={(indicador) => { setAbierto(null); setFicha({ indicador }); }}
        />
      ) : null}
      {ficha ? (
        <PanelFicha
          indicador={ficha.indicador}
          alCerrar={() => setFicha(null)}
          alGuardado={() => { setFicha(null); refrescar(); toast({ title: "Ficha guardada" }); }}
        />
      ) : null}
    </div>
  );
}
