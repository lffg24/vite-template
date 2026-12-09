// src/shared/ui/FilaCumplimiento.tsx
//
// Un requisito del mapa: el que se marca como listo y el que se gestiona en su
// propia pantalla.
//
// ## Por qué existe
//
// Marcar y demostrar son dos cosas distintas. Un «listo» sin soporte es una
// declaración; con soporte, algo que se puede enseñar en una auditoría. Esta
// pieza muestra las dos por separado para que no se confundan.
//
// No todo es un check: una definición, una política o una designación se
// marcan; una matriz o una inspección se gestionan (`FilaRequisitoGestionado`),
// sin casilla, porque su estado sale de lo que se hace en la pantalla.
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
import { LayoutList, Link2, Paperclip } from "lucide-react";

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
  porConfirmar,
  tieneSoporte = Boolean(soporte),
  soloLectura,
  ocupado,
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
  /** La forma de resolverlo todavía no está decidida. */
  porConfirmar?: boolean;
  /** Cuando `soporte` describe algo que no es un soporte (quién marcó, por qué). */
  tieneSoporte?: boolean;
  /** Quien no responde por el requisito consulta, pero no marca. */
  soloLectura?: boolean;
  /** La marca se está guardando. */
  ocupado?: boolean;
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
        deshabilitada={soloLectura || ocupado || estado === "no_aplica"}
        alCambiar={alMarcar}
      />
      {porConfirmar ? <Pill tono="atencion">Por confirmar</Pill> : null}
      <Pill tono={tono}>{texto}</Pill>
      <Button
        type="button"
        variant="relOutline"
        onClick={alGestionarSoporte}
        aria-label={`${soloLectura ? "Ver soporte" : tieneSoporte ? "Cambiar soporte" : "Agregar soporte"}: ${codigo} ${titulo}`}
      >
        {tieneSoporte || soloLectura ? <Link2 aria-hidden="true" /> : <Paperclip aria-hidden="true" />}
        {soloLectura ? "Ver" : tieneSoporte ? "Cambiar" : "Soporte"}
      </Button>
    </Caja>
  );
}

export function FilaRequisitoGestionado({
  codigo,
  titulo,
  seDemuestraCon,
  comoSeGestiona,
  porConfirmar,
  derivado,
  alAbrir,
}: {
  codigo: string;
  titulo: string;
  seDemuestraCon: string;
  /** Tipo de pantalla que lo resuelve: «Inspección o verificación». */
  comoSeGestiona: string;
  porConfirmar?: boolean;
  /** Estado leído de la pantalla que lo gestiona: el texto dice por qué. */
  derivado?: { estado: "listo" | "pendiente"; detalle: string } | null;
  /** Lleva a esa pantalla. */
  alAbrir?: () => void;
}) {
  return (
    <Caja papel="fila" aire="ajustado" className="flex flex-wrap items-center gap-3">
      <div className="flex min-w-56 flex-1 gap-3">
        <LayoutList aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-rel-muted" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-rel-dark">
            <span className="tabular-nums">{codigo}</span> · {titulo}
          </p>
          <p className="text-xs text-rel-muted">Se demuestra con: {seDemuestraCon}</p>
          {derivado ? <p className="text-xs text-rel-dark">{derivado.detalle}</p> : null}
        </div>
      </div>
      {derivado ? <Pill tono={derivado.estado === "listo" ? "exito" : "atencion"}>{derivado.estado === "listo" ? "Cumple" : "Pendiente"}</Pill> : null}
      {porConfirmar ? <Pill tono="atencion">Por confirmar</Pill> : null}
      <Pill tono="info">{comoSeGestiona}</Pill>
      {alAbrir ? (
        <Button type="button" variant="relOutline" onClick={alAbrir} aria-label={`Abrir ${codigo}`}>
          Abrir
        </Button>
      ) : null}
    </Caja>
  );
}
