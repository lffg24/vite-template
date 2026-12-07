// src/shared/ui/PanelEdicion.tsx
//
// Crear o editar un registro en un `PanelLateral`.
//
// Existe porque todo alta repite lo mismo y es donde se cuelan los defectos:
// guardar dos veces, cerrar a medio guardar o perder el motivo del servidor.
// La pantalla solo pone los campos, dice cuándo están completos y cómo se
// guarda; el error se muestra junto a los campos y lo escrito se conserva.

import { useState, type FormEvent, type ReactNode } from "react";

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
  children: ReactNode;
}) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!completo || guardando) return;
    setGuardando(true);
    setError("");
    try {
      await alGuardar();
      alGuardado();
    } catch (fallo) {
      setError((fallo as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <PanelLateral
      abierto={abierto}
      alCerrar={() => !guardando && alCerrar()}
      titulo={titulo}
      descripcion={descripcion}
      alEnviar={(e) => void enviar(e)}
      acciones={
        <>
          <Button type="button" variant="relGhost" disabled={guardando} onClick={alCerrar}>
            Cancelar
          </Button>
          <Button type="submit" variant="rel" disabled={!completo || guardando}>
            {guardando ? "Guardando…" : "Guardar"}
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
