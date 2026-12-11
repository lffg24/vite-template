// src/shared/ui/PanelEdicion.tsx
//
// Crear o editar un registro en un `PanelLateral`.
//
// Existe porque todo alta repite lo mismo y es donde se cuelan los defectos:
// guardar dos veces, cerrar a medio guardar o perder el motivo del servidor.
// La pantalla solo pone los campos, dice cuándo están completos y cómo se
// guarda; el error se muestra junto a los campos y lo escrito se conserva.

import { useState, type ComponentProps, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";

import { Aviso } from "./Aviso";
import { PanelLateral } from "./PanelLateral";

export function PanelEdicion({
  abierto,
  alCerrar,
  titulo,
  descripcion,
  alGuardar,
  alGuardado,
  completo,
  textoGuardar = "Guardar",
  ancho,
  guardarYOtro,
  faltan,
  children,
}: {
  abierto: boolean;
  alCerrar: () => void;
  titulo: string;
  descripcion?: ReactNode;
  alGuardar: () => Promise<unknown>;
  alGuardado: () => void;
  /** Falso mientras falte un dato obligatorio. */
  completo: boolean;
  /** Qué hace el botón, si «Guardar» no lo dice: «Crear borrador». */
  textoGuardar?: string;
  ancho?: ComponentProps<typeof PanelLateral>["ancho"];
  /**
   * Opt-in: un segundo botón que guarda y deja el panel abierto para el
   * siguiente registro (`alGuardado` NO se llama; lo hace `alOtro`).
   */
  /**
   * Opt-in: qué falta para poder guardar. Con el botón deshabilitado, la
   * persona no tiene otra forma de saberlo; se dice junto a los botones.
   */
  faltan?: string[];
  guardarYOtro?: { texto: string; alGuardar: () => Promise<unknown>; alOtro: () => void };
  children: ReactNode;
}) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const ejecutar = async (guardar: () => Promise<unknown>, despues: () => void) => {
    if (!completo || guardando) return;
    setGuardando(true);
    setError("");
    try {
      await guardar();
      despues();
    } catch (fallo) {
      setError((fallo as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    return ejecutar(alGuardar, alGuardado);
  };

  return (
    <PanelLateral
      abierto={abierto}
      alCerrar={() => !guardando && alCerrar()}
      titulo={titulo}
      ancho={ancho}
      descripcion={descripcion}
      alEnviar={(e) => void enviar(e)}
      acciones={
        <>
          {!completo && faltan?.length ? (
            <p role="status" className="min-w-0 text-sm text-rel-muted sm:mr-auto sm:self-center">
              <span className="font-semibold text-rel-dark">Falta para guardar:</span> {faltan.join(", ")}.
            </p>
          ) : null}
          <Button type="button" variant="relGhost" disabled={guardando} onClick={alCerrar}>
            Cancelar
          </Button>
          {guardarYOtro ? (
            <Button
              type="button"
              variant="relOutline"
              className="h-auto min-h-11 min-w-0 whitespace-normal py-2 text-balance"
              disabled={!completo || guardando}
              onClick={() => void ejecutar(guardarYOtro.alGuardar, guardarYOtro.alOtro)}
            >
              {guardarYOtro.texto}
            </Button>
          ) : null}
          <Button type="submit" variant="rel" className="shrink-0" disabled={!completo || guardando}>
            {guardando ? "Guardando…" : textoGuardar}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error ? <Aviso titulo="No se guardó">{error}</Aviso> : null}
        {children}
      </div>
    </PanelLateral>
  );
}
