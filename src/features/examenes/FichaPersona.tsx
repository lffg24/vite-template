// La ficha de una persona: su estado, su perfil y su historial de evaluaciones.
//
// Es el único lugar que muestra el texto de las restricciones, y abrirla queda
// auditado en el servidor.
import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  eliminarEvaluacion, obtenerFichaExamenes, type CatalogosExamenes, type Evaluacion, type FichaExamenes,
} from "@/services/examenesService";
import { Caja } from "@/shared/ui/Caja";
import { DialogoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import { EsqueletoLista, ZonaCargando } from "@/shared/ui/Esqueleto";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { Pill } from "@/shared/ui/Pill";

import { ESTADO_EXAMEN, etiquetaDe, fechaCorta } from "./formato";
import { FormularioExamen } from "./FormularioExamen";

export function FichaPersona({
  empleadoId,
  catalogos,
  puedeGestionar,
  alCerrar,
  alCambiar,
}: {
  empleadoId: number;
  catalogos: CatalogosExamenes;
  puedeGestionar: boolean;
  alCerrar: () => void;
  /** Avisa a la lista de que algo cambió, para que vuelva a leer. */
  alCambiar: () => void;
}) {
  const [ficha, setFicha] = useState<FichaExamenes | null>(null);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const [formulario, setFormulario] = useState<{ evaluacion: Evaluacion | null } | null>(null);
  const [borrando, setBorrando] = useState<Evaluacion | null>(null);

  const cargar = useCallback(() => setIntento((n) => n + 1), []);
  useEffect(() => {
    let vigente = true;
    setError("");
    obtenerFichaExamenes(empleadoId)
      .then((f) => vigente && setFicha(f))
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [empleadoId, intento]);

  const cambio = () => {
    cargar();
    alCambiar();
  };

  return (
    <>
      <PanelLateral
        abierto
        ancho="mitad"
        alCerrar={alCerrar}
        antetitulo="Exámenes médicos"
        titulo={ficha?.persona.nombre ?? "Colaborador"}
        descripcion={ficha ? [ficha.persona.cargo, ficha.persona.cedula ? `C.C. ${ficha.persona.cedula}` : null].filter(Boolean).join(" · ") : undefined}
        acciones={
          puedeGestionar && ficha ? (
            <Button type="button" variant="rel" onClick={() => setFormulario({ evaluacion: null })}>
              <Plus aria-hidden="true" />
              Registrar evaluación
            </Button>
          ) : undefined
        }
      >
        {error ? <ErrorDeCarga mensaje={error} reintentar={cargar} /> : null}
        {!ficha && !error ? <ZonaCargando cargando esqueleto={<EsqueletoLista fichas={3} />} etiqueta="Cargando la ficha"><></></ZonaCargando> : null}
        {ficha ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tono={ESTADO_EXAMEN[ficha.estado].tono}>{ESTADO_EXAMEN[ficha.estado].texto}</Pill>
              <span className="text-sm text-rel-muted">
                Se repite cada {ficha.perfil.periodicidad_meses} meses
                {ficha.perfil.definido ? " (perfil del cargo)" : " (valor por defecto: el cargo no tiene perfil)"}.
              </span>
            </div>

            <h3 className="text-sm font-semibold text-rel-dark">Historial</h3>
            {ficha.historial.length === 0 ? (
              <EstadoVacio
                titulo="Sin evaluaciones registradas"
                descripcion="Registra la primera para que el colaborador cuente en la cobertura."
                escena="sgsstExamenesMedicos"
              />
            ) : (
              <ul className="space-y-3">
                {ficha.historial.map((h) => (
                  <li key={h.id}>
                    <Caja papel="fila">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-rel-dark">
                            {etiquetaDe(catalogos.tipos, h.tipo_evaluacion)} · {fechaCorta(h.fecha_examen)}
                          </p>
                          <p className="text-xs text-rel-muted">
                            {h.proxima_fecha ? `Vence el ${fechaCorta(h.proxima_fecha)}` : "Sin vencimiento"}
                            {h.entidad ? ` · ${h.entidad}` : ""}
                            {h.origen === "importacion" ? " · importada" : ""}
                          </p>
                        </div>
                        <Pill tono={h.concepto === "APTO" ? "exito" : h.concepto === "NO_APTO" ? "peligro" : h.concepto === "SIN_CLASIFICAR" ? "neutro" : "atencion"} punto={false}>
                          {etiquetaDe(catalogos.conceptos, h.concepto)}
                        </Pill>
                      </div>
                      {h.enfasis.length ? (
                        <p className="mt-2 text-sm text-rel-dark">{h.enfasis.map((e) => etiquetaDe(catalogos.enfasis, e)).join(", ")}</p>
                      ) : null}
                      {h.restricciones ? (
                        <p className="mt-2 flex gap-2 text-sm text-rel-dark">
                          <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-rel-warning" />
                          <span><span className="font-semibold">Restricciones: </span>{h.restricciones}</span>
                        </p>
                      ) : null}
                      {h.recomendaciones ? (
                        <p className="mt-1 text-sm text-rel-dark">
                          <span className="font-semibold">Recomendaciones: </span>{h.recomendaciones}
                          <span className="text-rel-muted">{h.recomendaciones_enviadas ? " (enviadas)" : " (sin enviar)"}</span>
                        </p>
                      ) : null}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {h.soporte_url ? (
                          <Button asChild variant="outline">
                            <a href={h.soporte_url} target="_blank" rel="noopener noreferrer">
                              <ExternalLink aria-hidden="true" />
                              Ver certificado
                            </a>
                          </Button>
                        ) : null}
                        {puedeGestionar ? (
                          <>
                            <Button type="button" variant="outline" onClick={() => setFormulario({ evaluacion: h })}>
                              <Pencil aria-hidden="true" />
                              Corregir
                            </Button>
                            <Button type="button" variant="outline" onClick={() => setBorrando(h)}>
                              <Trash2 aria-hidden="true" />
                              Eliminar
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </Caja>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </PanelLateral>

      {formulario && ficha ? (
        <FormularioExamen
          empleadoId={empleadoId}
          nombre={ficha.persona.nombre}
          evaluacion={formulario.evaluacion}
          catalogos={catalogos}
          enfasisDelCargo={ficha.perfil.enfasis}
          periodicidad={ficha.perfil.periodicidad_meses}
          alCerrar={() => setFormulario(null)}
          alGuardado={() => {
            setFormulario(null);
            cambio();
          }}
        />
      ) : null}
      <DialogoConfirmacion
        abierto={borrando !== null}
        alCerrar={() => setBorrando(null)}
        titulo="¿Eliminar esta evaluación?"
        descripcion="Se borra del historial y deja de contar en la cobertura. Queda registrado quién lo hizo."
        etiquetaConfirmar="Eliminar"
        alConfirmar={async () => {
          if (borrando) await eliminarEvaluacion(borrando.id);
          setBorrando(null);
          cambio();
        }}
      />
    </>
  );
}
