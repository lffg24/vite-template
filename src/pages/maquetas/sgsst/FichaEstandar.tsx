// La ficha de un estándar: siempre el mismo orden, venga de donde venga.
// Qué pide → cómo cumplir → evidencia → calificación → historial.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { Aviso } from "@/shared/ui/Aviso";
import { Campo } from "@/shared/ui/Campo";
import { ListaEvidencias, type EvidenciaEsperada } from "@/shared/ui/ListaEvidencias";
import { OpcionesExcluyentes } from "@/shared/ui/OpcionesExcluyentes";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { Pestanas } from "@/shared/ui/Pestanas";
import { Pill } from "@/shared/ui/Pill";
import type { Estandar } from "./estandares";
import { CICLOS, ESTADOS, cifra } from "./modelo";

type Pestana = "cumplir" | "evidencia" | "calificar" | "historial";
type Calificacion = "pendiente" | "cumple" | "no_cumple" | "no_aplica";

const aviso = (titulo: string) => toast({ title: titulo, description: "Es una maqueta: no se guarda nada." });

function evidenciasDe(estandar: Estandar): EvidenciaEsperada[] {
  const al_dia = estandar.estado === "cumple";
  return [
    {
      id: "principal",
      nombre: estandar.soporte,
      estado: al_dia ? "vigente" : estandar.estado === "vencido" ? "vencida" : "falta",
      detalle: al_dia ? "Cargado el 14 de marzo · vence en marzo de 2027" : undefined,
    },
    {
      id: "divulgacion",
      nombre: "Constancia de divulgación a los trabajadores",
      estado: al_dia || estandar.estado === "en_curso" ? "por_vencer" : "falta",
      detalle: al_dia || estandar.estado === "en_curso" ? "Vence en 28 días" : undefined,
    },
  ];
}

export function FichaEstandar({
  estandar,
  alCerrar,
  alMover,
}: {
  estandar: Estandar | null;
  alCerrar: () => void;
  /** -1 anterior, +1 siguiente: calificar sin volver a la lista. */
  alMover: (paso: -1 | 1) => void;
}) {
  const navegar = useNavigate();
  const [pestana, setPestana] = useState<Pestana>("cumplir");
  const [calificacion, setCalificacion] = useState<Calificacion>("pendiente");
  const [justificacion, setJustificacion] = useState("");

  useEffect(() => {
    setCalificacion("pendiente");
    setJustificacion("");
  }, [estandar?.numeral]);

  if (!estandar) return null;
  const estado = ESTADOS[estandar.estado];
  const exigeMotivo = calificacion === "no_aplica" && justificacion.trim() === "";

  return (
    <PanelLateral
      abierto
      alCerrar={alCerrar}
      ancho="lg"
      antetitulo={`${CICLOS[estandar.ciclo]} · ${estandar.numeral} · ${cifra(estandar.peso)} %`}
      titulo={estandar.nombre}
      acciones={
        <>
          <div className="flex justify-between gap-2">
            <Button type="button" variant="relGhost" onClick={() => alMover(-1)} aria-label="Estándar anterior">
              <ArrowLeft aria-hidden="true" />
            </Button>
            <Button type="button" variant="relGhost" onClick={() => alMover(1)} aria-label="Estándar siguiente">
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
          <Button type="button" variant="rel" disabled={calificacion === "pendiente" || exigeMotivo} onClick={() => aviso("Calificación registrada")}>
            Guardar calificación
          </Button>
        </>
      }
    >
      <div className="mb-3">
        <Pill tono={estado.tono}>{estado.texto}</Pill>
      </div>
      <Pestanas<Pestana>
        etiqueta="Secciones del estándar"
        aspecto="pildora"
        valor={pestana}
        alCambiar={setPestana}
        pestanas={[
          { id: "cumplir", nombre: "Cómo cumplir" },
          { id: "evidencia", nombre: "Evidencia", cuenta: 2 },
          { id: "calificar", nombre: "Calificar" },
          { id: "historial", nombre: "Historial" },
        ]}
      >
        <div className="pt-4">
          {pestana === "cumplir" ? (
            <div className="space-y-5">
              <section>
                <h3 className="text-sm font-semibold text-rel-dark">Qué pide la norma</h3>
                <p className="mt-1 text-sm text-rel-muted">
                  Demostrar «{estandar.nombre}» con un soporte vigente. El texto oficial y su cita aparecerán aquí cuando el profesional avale la siembra.
                </p>
              </section>
              <section>
                <h3 className="text-sm font-semibold text-rel-dark">Pasos sugeridos</h3>
                <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-rel-dark">
                  <li>Revisa quién es responsable y desde cuándo.</li>
                  <li>Genera o actualiza el registro en {estandar.herramienta}.</li>
                  <li>Adjunta: {estandar.soporte.toLowerCase()}.</li>
                  <li>Pide la firma que corresponda y califica.</li>
                </ol>
              </section>
              <Button type="button" variant="relOutline" onClick={() => navegar("/maquetas/sgsst/plan")}>
                Abrir en {estandar.herramienta}
                <ArrowRight aria-hidden="true" />
              </Button>
            </div>
          ) : null}

          {pestana === "evidencia" ? (
            <ListaEvidencias
              evidencias={evidenciasDe(estandar)}
              alAdjuntar={() => aviso("Adjuntar soporte")}
              alVer={() => aviso("Abrir soporte")}
            />
          ) : null}

          {pestana === "calificar" ? (
            <div className="space-y-4">
              <Aviso tono="info" titulo="El sistema propone, tú calificas">
                Tener un archivo cargado no marca el estándar como cumplido.
              </Aviso>
              <OpcionesExcluyentes<Calificacion>
                nombre="calificacion"
                leyenda="Calificación del estándar"
                valor={calificacion}
                alCambiar={setCalificacion}
                opciones={[
                  { valor: "cumple", titulo: "Cumple", descripcion: `Suma ${cifra(estandar.peso)} puntos.` },
                  { valor: "no_cumple", titulo: "No cumple", descripcion: "Suma 0 y propone una acción en el plan de mejoramiento." },
                  { valor: "no_aplica", titulo: "No aplica", descripcion: "Exige justificación y queda auditado." },
                ]}
              />
              <Campo id="justificacion" etiqueta={calificacion === "no_aplica" ? "Justificación" : "Observación"} obligatorio={calificacion === "no_aplica"}>
                <Textarea id="justificacion" value={justificacion} onChange={(e) => setJustificacion(e.target.value)} />
              </Campo>
            </div>
          ) : null}

          {pestana === "historial" ? (
            <ul className="space-y-3 border-l-2 border-rel-border pl-4 text-sm">
              {[
                ["14 mar 2026", "Profesional SG-SST adjuntó el soporte principal."],
                ["02 mar 2026", "El sistema marcó el estándar como aplicable por tamaño y riesgo."],
              ].map(([cuando, texto]) => (
                <li key={cuando}>
                  <span className="block text-xs text-rel-muted">{cuando}</span>
                  <span className="text-rel-dark">{texto}</span>
                </li>
              ))}
              <li className="flex items-center gap-2 text-xs text-rel-muted">
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
                El historial no se edita ni se borra.
              </li>
            </ul>
          ) : null}
        </div>
      </Pestanas>
    </PanelLateral>
  );
}
