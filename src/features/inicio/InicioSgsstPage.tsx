// Inicio de SG-SST: dónde estoy, qué sigue y qué se atrasa.
//
// Todo sale del servidor, que junta las cifras de cada pantalla y solo entrega las que tu
// rol puede ver. Aquí solo se leen y se dibujan. No hay puntaje: la calificación 0312 se
// activará cuando el profesional valide la tabla de valores, y la pantalla lo dice.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlarmClock, ArrowRight, FileText, HeartPulse, ListTodo } from "lucide-react";

import { Button } from "@/components/ui/button";
import { obtenerInicioSgsst, type InicioSgsst, type Razon } from "@/services/inicioSgsstService";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { EsqueletoLista, EsqueletoTarjetas, ZonaCargando } from "@/shared/ui/Esqueleto";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Panel } from "@/shared/ui/Panel";
import { Pill } from "@/shared/ui/Pill";
import { AnilloProgreso, BarraProgreso } from "@/shared/ui/Progreso";
import { ComposicionBarra } from "@/shared/ui/reporte/ComposicionBarra";

const pct = (r: Razon | { valor: number | null }) => (r.valor === null ? "—" : `${Math.round(r.valor * 100)} %`);

export default function InicioSgsstPage() {
  const navegar = useNavigate();
  const [datos, setDatos] = useState<InicioSgsst | null>(null);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    setError("");
    obtenerInicioSgsst()
      .then((d) => vigente && setDatos(d))
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [intento]);

  if (error) return <ErrorDeCarga mensaje={error} reintentar={() => setIntento((n) => n + 1)} />;
  if (!datos) return <ZonaCargando cargando esqueleto={<div className="space-y-5"><EsqueletoTarjetas tarjetas={4} alto="h-24" /><EsqueletoLista fichas={3} /></div>} etiqueta="Cargando el inicio"><></></ZonaCargando>;

  const { mapa, programas, examenes, documentos, siguientes } = datos;
  const ocultas = [mapa, programas, examenes, documentos].some((s) => s === null);

  return (
    <div className="space-y-5">
      <PageHeader ambiente="esquina"
        variant="dark-illustrated"
        illustration="planificacion"
        antetitulo="Seguridad y salud"
        titulo="Tu sistema de gestión"
        descripcion="Primero lo que se atrasa y lo que vence; después el avance del mapa del sistema."
        accion={
          mapa ? (
            <Button type="button" variant="rel" onClick={() => navegar(mapa.ruta)}>
              Abrir el mapa
              <ArrowRight aria-hidden="true" />
            </Button>
          ) : undefined
        }
      />

      {ocultas ? (
        <Aviso tono="info" titulo="Ves solo una parte">
          Tu rol no incluye todas las pantallas del sistema de gestión, así que algunas cifras no aparecen aquí.
        </Aviso>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-12">
        {mapa ? (
          <Caja papel="panel" className="flex flex-wrap items-center gap-5 xl:col-span-5">
            <AnilloProgreso valor={mapa.avance.valor ?? 0} etiqueta="Avance del mapa del sistema" leyenda="del mapa" />
            <div className="min-w-40 flex-1 space-y-2">
              <p className="text-sm text-rel-dark">
                <strong>{mapa.listos}</strong> de {mapa.total - mapa.no_aplica} numerales listos en {mapa.anio}
                {mapa.no_aplica ? `, y ${mapa.no_aplica} declarados como no aplica` : ""}.
              </p>
              <p className="text-xs text-rel-muted">
                La calificación de la Resolución 0312 todavía no se calcula: falta que el profesional valide la tabla de valores.
              </p>
            </div>
          </Caja>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2 xl:col-span-7 xl:grid-cols-3">
          {examenes ? (
            <IndicadorKpi
              etiqueta="Exámenes vencidos"
              valor={examenes.estados.vencido}
              contexto={`Cobertura ${pct(examenes.cobertura)} · ${examenes.estados.por_vencer} por vencer`}
              icono={HeartPulse}
              tono={examenes.estados.vencido ? "peligro" : "exito"}
              accion={{ etiqueta: "Ver", alActivar: () => navegar(examenes.ruta) }}
            />
          ) : null}
          {programas ? (
            <IndicadorKpi
              etiqueta="Actividades atrasadas"
              valor={programas.atrasadas}
              contexto={`Cumplimiento a la fecha ${pct(programas.cumplimiento_a_la_fecha)}`}
              icono={AlarmClock}
              tono={programas.atrasadas ? "peligro" : "exito"}
              accion={{ etiqueta: "Ver", alActivar: () => navegar(programas.ruta) }}
            />
          ) : null}
          {documentos ? (
            <IndicadorKpi
              etiqueta="Documentos en trámite"
              valor={documentos.en_flujo}
              contexto={`${documentos.vigentes} vigentes`}
              icono={FileText}
              tono={documentos.en_flujo ? "atencion" : "neutro"}
              accion={{ etiqueta: "Ver", alActivar: () => navegar(documentos.ruta) }}
            />
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-7" titulo="Lo que sigue" descripcion="Ordenado por urgencia" icono={ListTodo}>
          {siguientes.length ? (
            <ul className="space-y-2">
              {siguientes.map((s) => (
                <li key={`${s.titulo}-${s.ruta}`}>
                  <Caja viva como="button" papel="fila" aire="ajustado" className="flex w-full flex-wrap items-center gap-3 text-left" onClick={() => navegar(s.ruta)}>
                    <span className="min-w-48 flex-1">
                      <span className="block text-sm font-semibold text-rel-dark">{s.titulo}</span>
                      <span className="block text-xs text-rel-muted">{s.contexto}</span>
                    </span>
                    <Pill tono={s.tono}>{s.tono === "peligro" ? "Urgente" : s.tono === "atencion" ? "Pronto" : "Por hacer"}</Pill>
                    <ArrowRight className="h-4 w-4 text-rel-muted" aria-hidden="true" />
                  </Caja>
                </li>
              ))}
            </ul>
          ) : (
            <EstadoVacio escena="sgsstCheckSatisfactorio" titulo="Nada urgente por ahora" descripcion="No hay exámenes vencidos, actividades atrasadas ni documentos esperando respuesta." />
          )}
        </Panel>

        {mapa ? (
          <div className="space-y-4 lg:col-span-5">
            <Panel titulo="Avance por fase" descripcion="Numerales listos sobre los que aplican">
              <ul className="space-y-4">
                {mapa.por_fase.map((f) => (
                  <li key={f.codigo}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-semibold text-rel-dark">{f.nombre}</span>
                      <span className="tabular-nums text-rel-muted">{f.listos} de {f.total}</span>
                    </div>
                    <BarraProgreso valor={f.avance.valor ?? 0} etiqueta={`Avance de ${f.nombre}`} />
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel titulo="Estado de los numerales">
              <ComposicionBarra
                etiqueta="Numerales por estado"
                segmentos={[
                  { clave: "listo", etiqueta: "Listos", valor: mapa.listos, tono: "exito" },
                  { clave: "pendiente", etiqueta: "Pendientes", valor: mapa.pendientes, tono: "atencion" },
                  { clave: "no_aplica", etiqueta: "No aplican", valor: mapa.no_aplica, tono: "neutro" },
                ]}
              />
            </Panel>
          </div>
        ) : null}
      </div>
    </div>
  );
}
