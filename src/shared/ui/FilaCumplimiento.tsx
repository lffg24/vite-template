// src/shared/ui/FilaCumplimiento.tsx
//
// Un requisito que se marca como listo y se respalda con un soporte.
//
// ## Por qué existe
//
// Marcar y demostrar son dos cosas distintas. Un «listo» sin soporte es una
// declaración; con soporte, algo que se puede enseñar en una auditoría. Esta
// pieza muestra las dos por separado para que no se confundan.
//
// ## Qué no hace
//
// No guarda ni puntúa: avisa a quien la usa. Tampoco sabe de dónde sale el
// soporte (archivo, enlace o documento del sistema); recibe su descripción.
//
// ## Accesibilidad
//
// El estado va en texto (píldora) y el botón nombra el requisito sobre el que
// actúa.
import { Link2, Paperclip } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Caja } from "@/shared/ui/Caja";
import { Casilla } from "@/shared/ui/Casilla";
import { Pill, type TonoPill } from "@/shared/ui/Pill";

export type EstadoCumplimiento = "pendiente" | "listo_sin_soporte" | "listo_con_soporte" | "no_aplica";

export const ESTADO_CUMPLIMIENTO: Record<EstadoCumplimiento, { texto: string; tono: TonoPill }> = {
  pendiente: { texto: "Pendiente", tono: "neutro" },
  listo_sin_soporte: { texto: "Listo, sin soporte", tono: "atencion" },
  listo_con_soporte: { texto: "Listo, con soporte", tono: "exito" },
  no_aplica: { texto: "No aplica", tono: "info" },
};

export function FilaCumplimiento({
  codigo,
  titulo,
  seDemuestraCon,
  estado,
  soporte,
  alMarcar,
  alGestionarSoporte,
}: {
  /** Numeral o código del requisito. */
  codigo: string;
  titulo: string;
  seDemuestraCon: string;
  estado: EstadoCumplimiento;
  /** Qué soporte tiene o por qué no aplica: «Enlace · Carpeta de actas». */
  soporte?: string;
  alMarcar: (listo: boolean) => void;
  alGestionarSoporte: () => void;
}) {
  const { texto, tono } = ESTADO_CUMPLIMIENTO[estado];
  const listo = estado === "listo_sin_soporte" || estado === "listo_con_soporte";
  return (
    <Caja papel="fila" aire="ajustado" className="flex flex-wrap items-center gap-3">
      <Casilla
        className="min-w-56 flex-1"
        etiqueta={
          <span className="text-sm font-semibold text-rel-dark">
            <span className="tabular-nums">{codigo}</span> · {titulo}
          </span>
        }
        descripcion={
          <>
            Se demuestra con: {seDemuestraCon}
            {soporte ? <span className="mt-1 block break-all text-rel-dark">{soporte}</span> : null}
          </>
        }
        marcada={listo}
        deshabilitada={estado === "no_aplica"}
        alCambiar={alMarcar}
      />
      <Pill tono={tono}>{texto}</Pill>
      <Button
        type="button"
        variant="relOutline"
        onClick={alGestionarSoporte}
        aria-label={`${soporte ? "Cambiar soporte" : "Agregar soporte"}: ${codigo} ${titulo}`}
      >
        {soporte ? <Link2 aria-hidden="true" /> : <Paperclip aria-hidden="true" />}
        {soporte ? "Cambiar" : "Soporte"}
      </Button>
    </Caja>
  );
}
