// Programas del año: cada uno con su cumplimiento a la vista.
//
// El CORE ofrece los programas; cada módulo los monta bajo su ruta (`base`).
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarCheck, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { listarProgramas, obtenerPermisosProgramas, type ProgramaResumen } from "@/services/programasService";
import { Caja } from "@/shared/ui/Caja";
import { Desplegable } from "@/shared/ui/Desplegable";
import { EsqueletoLista, ZonaCargando } from "@/shared/ui/Esqueleto";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pill } from "@/shared/ui/Pill";
import { BarraProgreso } from "@/shared/ui/Progreso";

import { pct } from "./formato";
import { NuevoProgramaPanel } from "./NuevoProgramaPanel";

export default function ProgramasPage({ base }: { base: string }) {
  const navegar = useNavigate();
  const hoy = new Date().getFullYear();
  const [anio, setAnio] = useState(hoy);
  const [programas, setProgramas] = useState<ProgramaResumen[] | null>(null);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const [creando, setCreando] = useState(false);
  const [puedeGestionar, setPuedeGestionar] = useState(true);

  useEffect(() => {
    void obtenerPermisosProgramas().then((p) => setPuedeGestionar(p.gestionar)).catch(() => undefined);
  }, []);

  const cargar = useCallback(() => {
    let vigente = true;
    setError("");
    setProgramas(null);
    listarProgramas(anio)
      .then((l) => vigente && setProgramas(l))
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [anio]);
  useEffect(() => cargar(), [cargar, intento]);

  const anios = [hoy + 1, hoy, hoy - 1, hoy - 2];

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo="Seguridad y salud"
        titulo="Programas y plan de trabajo"
        descripcion="Qué se hará cada mes, quién lo hace y cómo vas. El avance se mide con lo que registras como ejecutado."
        accion={
          puedeGestionar ? (
            <Button type="button" variant="rel" onClick={() => setCreando(true)}>
              <Plus aria-hidden="true" />
              Nuevo programa
            </Button>
          ) : undefined
        }
      />

      <div className="max-w-40">
        <Desplegable aria-label="Año" value={String(anio)} onChange={(e) => setAnio(Number(e.target.value))}>
          {anios.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </Desplegable>
      </div>

      {error ? (
        <ErrorDeCarga mensaje={error} reintentar={() => setIntento((n) => n + 1)} />
      ) : programas === null ? (
        <ZonaCargando cargando esqueleto={<EsqueletoLista fichas={3} />} etiqueta="Cargando los programas"><></></ZonaCargando>
      ) : programas.length === 0 ? (
        <EstadoVacio
          titulo={`Aún no hay programas de ${anio}`}
          descripcion="Empieza con el plan de trabajo anual: te dejo las actividades habituales por mes y tú las ajustas."
          accion={
            puedeGestionar ? (
              <Button type="button" variant="rel" onClick={() => setCreando(true)}>
                <Plus aria-hidden="true" />
                Crear el primer programa
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label={`Programas de ${anio}`}>
          {programas.map((p) => {
            const m = p.metricas;
            return (
              <li key={p.id}>
                <Caja viva como="button" className="flex h-full w-full flex-col gap-4 text-left" onClick={() => navegar(`${base}/${p.id}`)}>
                  <span className="flex items-start gap-3">
                    <CalendarCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-rel-primary" />
                    <span className="min-w-0">
                      <span className="block font-semibold text-rel-dark">{p.nombre}</span>
                      <span className="block text-xs text-rel-muted">{m.programadas} meses programados</span>
                    </span>
                  </span>
                  <span className="block">
                    <span className="mb-1 flex justify-between text-xs text-rel-muted">
                      <span>Cumplimiento a la fecha</span>
                      <span className="font-semibold text-rel-dark">{pct(m.cumplimiento_a_la_fecha)}</span>
                    </span>
                    <BarraProgreso valor={(m.cumplimiento_a_la_fecha.valor ?? 0) * 100} etiqueta="Cumplimiento a la fecha" tamano="sm" />
                  </span>
                  <span className="mt-auto flex flex-wrap gap-2">
                    <Pill tono="exito">{m.hechas} hechas</Pill>
                    {m.atrasadas ? <Pill tono="peligro">{m.atrasadas} atrasadas</Pill> : <Pill tono="neutro" punto={false}>Sin atrasos</Pill>}
                  </span>
                </Caja>
              </li>
            );
          })}
        </ul>
      )}

      {creando ? (
        <NuevoProgramaPanel anio={anio} alCerrar={() => setCreando(false)} alCreado={(id) => navegar(`${base}/${id}`)} />
      ) : null}
    </div>
  );
}
