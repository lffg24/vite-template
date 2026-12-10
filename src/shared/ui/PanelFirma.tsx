// src/shared/ui/PanelFirma.tsx
//
// El acto de firmar: qué se firma, el acuerdo y el código de un solo uso.
//
// ## Por qué existe
//
// Firmar tiene que verse y sentirse igual en cualquier módulo, y no puede
// reducirse a un botón: la persona ve la versión exacta, acepta el acuerdo de
// firma y confirma con un código. La pieza no valida el código; eso lo hace el
// servidor y llega por `error`.

import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Caja } from "@/shared/ui/Caja";
import { Campo } from "@/shared/ui/Campo";
import { Casilla } from "@/shared/ui/Casilla";
import { PanelLateral } from "@/shared/ui/PanelLateral";

export function PanelFirma({
  abierto,
  alCerrar,
  documento,
  rol,
  acuerdo,
  alPedirCodigo,
  alFirmar,
  error,
  aviso,
  sinCodigo,
  verbo,
  listoExtra = true,
  ocupado,
  children,
}: {
  abierto: boolean;
  alCerrar: () => void;
  documento: { codigo: string; titulo: string; version: string };
  /** En calidad de qué firma: «Aprobó». */
  rol: string;
  /** Texto del acuerdo de firma electrónica vigente. */
  acuerdo: string;
  alPedirCodigo: () => void;
  alFirmar: (codigo: string) => void;
  error?: string;
  /** Qué pasó al pedir el código: «Enviamos el código a ab***@correo.com». */
  aviso?: string;
  /** Tipos que no se firman: se omiten el acuerdo y el código, y solo se confirma. */
  sinCodigo?: boolean;
  /** Texto del botón final; por omisión «Firmar versión N». */
  verbo?: string;
  /** Datos que la persona debe dar además (p. ej. la constancia de una aprobación externa). */
  listoExtra?: boolean;
  ocupado?: boolean;
  children?: ReactNode;
}) {
  const [acepta, setAcepta] = useState(false);
  const [pedido, setPedido] = useState(false);
  const [codigo, setCodigo] = useState("");
  const listo = (sinCodigo || (acepta && pedido && codigo.length === 6)) && listoExtra && !ocupado;

  return (
    <PanelLateral
      abierto={abierto}
      alCerrar={alCerrar}
      antetitulo={`Firma electrónica · ${rol}`}
      titulo={documento.titulo}
      alEnviar={(evento) => {
        evento.preventDefault();
        if (listo) alFirmar(sinCodigo ? "" : codigo);
      }}
      acciones={
        <>
          <Button type="button" variant="relGhost" onClick={alCerrar}>Cancelar</Button>
          <Button type="submit" variant="rel" disabled={!listo}>
            {ocupado ? "Registrando…" : (verbo ?? `Firmar versión ${documento.version}`)}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Caja tono="hundida" aire="ajustado">
          <p className="text-sm text-rel-dark">
            Firmas <strong>{documento.codigo}</strong>, versión <strong>{documento.version}</strong>. Queda registrado quién
            firmó, cuándo y la huella de este contenido exacto.
          </p>
        </Caja>
        {children}
        {sinCodigo ? null : (
          <>
            <div className="max-h-40 overflow-y-auto rounded-rel-card border border-rel-border p-3 text-sm text-rel-muted" tabIndex={0} role="region" aria-label="Acuerdo de firma electrónica">
              {acuerdo}
            </div>
            <Casilla marcada={acepta} alCambiar={setAcepta} etiqueta="Acepto el acuerdo de firma electrónica" />
            <Button type="button" variant="relOutline" disabled={!acepta} onClick={() => { setPedido(true); alPedirCodigo(); }}>
              {pedido ? "Enviar otro código" : "Enviarme el código"}
            </Button>
            {aviso ? <p className="text-sm text-rel-muted" role="status">{aviso}</p> : null}
            {pedido ? (
              <Campo id="codigo-firma" etiqueta="Código de 6 dígitos" obligatorio ayuda="Llega a tu correo y sirve una sola vez." error={error}>
                <Input
                  id="codigo-firma"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
                  className="tracking-[0.5em]"
                />
              </Campo>
            ) : null}
          </>
        )}
      </div>
    </PanelLateral>
  );
}
