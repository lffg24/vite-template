// Inicio de SG-SST: dónde estoy, qué sigue y qué me exige el calendario.
import { useNavigate } from "react-router-dom";
import { AlarmClock, ArrowRight, CalendarClock, ClipboardCheck, ListTodo } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Caja } from "@/shared/ui/Caja";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Panel } from "@/shared/ui/Panel";
import { Pill, type TonoPill } from "@/shared/ui/Pill";
import { AnilloProgreso, BarraProgreso } from "@/shared/ui/Progreso";
import { ComposicionBarra } from "@/shared/ui/reporte/ComposicionBarra";
import { HallazgoClave } from "@/shared/ui/reporte/HallazgoClave";
import { ESTANDARES, type Ciclo, type EstadoEstandar } from "./estandares";
import { BANDA, CICLOS, EMPRESA, ESTADOS, PUNTAJE, cifra, logrado, rutaEstandar, suma } from "./modelo";

const PENDIENTES: { titulo: string; contexto: string; plazo: string; tono: TonoPill; ruta: string }[] = [
  { titulo: "Firmar el plan anual 2027", contexto: "Falta el representante legal · 2.4.1", plazo: "Vence en 5 días", tono: "peligro", ruta: "/maquetas/sgsst/plan" },
  { titulo: "Renovar el periodo del COPASST", contexto: "Acta de elección vencida · 1.1.6", plazo: "Vencido hace 3 días", tono: "peligro", ruta: rutaEstandar("1.1.6") },
  { titulo: "Cargar el informe de mediciones ambientales", contexto: "Soporte pendiente · 4.1.4", plazo: "En 12 días", tono: "atencion", ruta: rutaEstandar("4.1.4") },
  { titulo: "Verificar la eficacia de 2 acciones", contexto: "Cerradas por su responsable · 7.1.1", plazo: "En 20 días", tono: "info", ruta: "/maquetas/sgsst/plan?vista=acciones" },
];

const TONO_DATO = { exito: "exito", info: "info", neutro: "neutro", peligro: "peligro", atencion: "atencion", marca: "marca" } as const;

export default function InicioSgsstPage() {
  const navegar = useNavigate();
  const porEstado = (Object.keys(ESTADOS) as EstadoEstandar[]).map((estado) => ({
    clave: estado,
    etiqueta: ESTADOS[estado].texto,
    valor: ESTANDARES.filter((e) => e.estado === estado).length,
    tono: TONO_DATO[ESTADOS[estado].tono],
  }));
  const abiertos = ESTANDARES.filter((e) => e.estado !== "cumple" && e.estado !== "no_aplica").length;

  return (
    <div className="space-y-5">
      <PageHeader
        variant="dark-illustrated"
        illustration="planificacion"
        antetitulo={EMPRESA}
        titulo="Tu sistema de gestión"
        descripcion="Autoevaluación 2026 en curso. Te muestro primero lo que mueve el puntaje y lo que vence."
        accion={
          <Button type="button" variant="rel" onClick={() => navegar("/maquetas/sgsst/estandares?estado=pendientes")}>
            Continuar autoevaluación
            <ArrowRight aria-hidden="true" />
          </Button>
        }
      />

      <div className="grid gap-4 xl:grid-cols-12">
        <Caja papel="panel" className="flex flex-wrap items-center gap-5 xl:col-span-5">
          <AnilloProgreso valor={PUNTAJE / 100} etiqueta="Puntaje de la autoevaluación" leyenda="puntaje" />
          <div className="min-w-40 flex-1 space-y-2">
            <Pill tono={BANDA.tono}>{BANDA.texto}</Pill>
            <p className="text-sm text-rel-dark">
              Llevas <strong>{cifra(PUNTAJE)} puntos</strong>. Faltan {cifra(Math.max(0, 86 - PUNTAJE))} para pasar a «Aceptable».
            </p>
            <p className="text-xs text-rel-muted">Bandas pendientes de verificar contra el texto oficial.</p>
          </div>
        </Caja>
        <div className="grid gap-4 sm:grid-cols-3 xl:col-span-7">
          <IndicadorKpi etiqueta="Estándares abiertos" valor={abiertos} contexto={`de ${ESTANDARES.length}`} icono={ClipboardCheck} tono="info" accion={{ etiqueta: "Ver", alActivar: () => navegar("/maquetas/sgsst/estandares?estado=pendientes") }} />
          <IndicadorKpi etiqueta="Acciones vencidas" valor={1} contexto="de 4 abiertas" icono={AlarmClock} tono="peligro" accion={{ etiqueta: "Ver", alActivar: () => navegar("/maquetas/sgsst/plan?vista=acciones") }} />
          <IndicadorKpi etiqueta="Vencen en 30 días" valor={6} contexto="soportes y periodos" icono={CalendarClock} tono="atencion" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-7" titulo="Lo que sigue" descripcion="Ordenado por urgencia" icono={ListTodo}>
          <ul className="space-y-2">
            {PENDIENTES.map((p) => (
              <li key={p.titulo}>
                <Caja viva como="button" papel="fila" aire="ajustado" className="flex w-full flex-wrap items-center gap-3 text-left" onClick={() => navegar(p.ruta)}>
                  <span className="min-w-48 flex-1">
                    <span className="block text-sm font-semibold text-rel-dark">{p.titulo}</span>
                    <span className="block text-xs text-rel-muted">{p.contexto}</span>
                  </span>
                  <Pill tono={p.tono}>{p.plazo}</Pill>
                  <ArrowRight className="h-4 w-4 text-rel-muted" aria-hidden="true" />
                </Caja>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="space-y-4 lg:col-span-5">
          <Panel titulo="Avance por ciclo" descripcion="Puntos logrados sobre el peso de cada fase">
            <ul className="space-y-4">
              {(Object.keys(CICLOS) as Ciclo[]).map((ciclo) => {
                const lista = ESTANDARES.filter((e) => e.ciclo === ciclo);
                return (
                  <li key={ciclo}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-semibold text-rel-dark">{CICLOS[ciclo]}</span>
                      <span className="tabular-nums text-rel-muted">{cifra(logrado(lista))} de {cifra(suma(lista))}</span>
                    </div>
                    <BarraProgreso valor={logrado(lista) / suma(lista)} etiqueta={`Avance de ${CICLOS[ciclo]}`} />
                  </li>
                );
              })}
            </ul>
          </Panel>
          <Panel titulo="Estado de los estándares">
            <ComposicionBarra
              etiqueta="Estándares por estado"
              segmentos={porEstado}
              alElegir={(estado) => navegar(`/maquetas/sgsst/estandares?estado=${estado}`)}
            />
          </Panel>
        </div>
      </div>

      <HallazgoClave icono={CalendarClock} tono="info" titulo="Diciembre: formular el plan anual del año siguiente" accion={{ etiqueta: "Abrir el plan", alActivar: () => navegar("/maquetas/sgsst/plan") }}>
        Según la Circular 027 de 2026 se ejecuta desde enero, y en julio se informa el avance del plan de mejoramiento. Dato por confirmar en la fuente oficial.
      </HallazgoClave>
    </div>
  );
}
