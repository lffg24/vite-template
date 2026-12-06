// src/shared/ui/ListaEvidencias.tsx
//
// Lo que se espera como soporte frente a lo que ya está.
//
// ## Por qué existe
//
// Una lista de archivos solo muestra lo que hay. En cumplimiento importa lo que
// FALTA y lo que se va a vencer: cada requisito, auditoría o actividad declara
// qué soporte espera, y esta pieza pone los dos lados juntos.
//
// ## Qué no hace
//
// No sube archivos ni conoce el almacenamiento: avisa a quien la usa. Tampoco
// decide si algo cumple; tener un soporte no es una calificación.
//
// ## Accesibilidad
//
// El estado va en texto (píldora), y cada botón nombra el soporte sobre el que
// actúa.
import { FileCheck2, FileClock, FileWarning, FileX2, Upload, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AzulejoIcono } from "@/shared/ui/AzulejoIcono";
import { Caja } from "@/shared/ui/Caja";
import { Pill, type TonoPill } from "@/shared/ui/Pill";

export type EstadoEvidencia = "vigente" | "por_vencer" | "vencida" | "falta";

export type EvidenciaEsperada = {
  id: string;
  nombre: string;
  estado: EstadoEvidencia;
  /** «Vence el 3 de marzo», «firmada por…». */
  detalle?: string;
};

const ESTADO: Record<EstadoEvidencia, { texto: string; tono: TonoPill; icono: LucideIcon; azulejo: "exito" | "atencion" | "peligro" | "neutro" }> = {
  vigente: { texto: "Vigente", tono: "exito", icono: FileCheck2, azulejo: "exito" },
  por_vencer: { texto: "Por vencer", tono: "atencion", icono: FileClock, azulejo: "atencion" },
  vencida: { texto: "Vencida", tono: "peligro", icono: FileWarning, azulejo: "peligro" },
  falta: { texto: "Falta", tono: "neutro", icono: FileX2, azulejo: "neutro" },
};

export function ListaEvidencias({
  evidencias,
  alAdjuntar,
  alVer,
}: {
  evidencias: EvidenciaEsperada[];
  alAdjuntar: (id: string) => void;
  alVer: (id: string) => void;
}) {
  const listas = evidencias.filter((e) => e.estado === "vigente" || e.estado === "por_vencer").length;
  return (
    <div>
      <p className="mb-3 text-sm text-rel-muted">
        {listas} de {evidencias.length} soportes al día
      </p>
      <ul className="space-y-2">
        {evidencias.map((evidencia) => {
          const estado = ESTADO[evidencia.estado];
          const falta = evidencia.estado === "falta" || evidencia.estado === "vencida";
          return (
            <li key={evidencia.id}>
              <Caja papel="fila" aire="ajustado" tono={evidencia.estado === "falta" ? "discontinua" : "superficie"} className="flex flex-wrap items-center gap-3">
                <AzulejoIcono icono={estado.icono} tono={estado.azulejo} />
                <div className="min-w-40 flex-1">
                  <p className="text-sm font-semibold text-rel-dark">{evidencia.nombre}</p>
                  {evidencia.detalle ? <p className="text-xs text-rel-muted">{evidencia.detalle}</p> : null}
                </div>
                <Pill tono={estado.tono}>{estado.texto}</Pill>
                <Button
                  type="button"
                  variant={falta ? "rel" : "relOutline"}
                  onClick={() => (falta ? alAdjuntar(evidencia.id) : alVer(evidencia.id))}
                  aria-label={`${falta ? "Adjuntar" : "Ver"}: ${evidencia.nombre}`}
                >
                  {falta ? <Upload aria-hidden="true" /> : null}
                  {falta ? "Adjuntar" : "Ver"}
                </Button>
              </Caja>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
