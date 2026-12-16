// El cliente de un issue al CREARLO: una empresa del sistema o un nombre libre
// (nunca las dos). Es la versión de formulario de la selección en línea del
// detalle: aquí no guarda, solo entrega lo elegido.

import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Seleccion } from "@/shared/ui/Seleccion";
import type { ClienteGestion } from "../types";

export interface ClienteElegido {
  empresaId: string | null;
  etiqueta: string | null;
}

const LIBRE = "__libre__";

export function CampoCliente({
  id,
  clientes,
  valor,
  alCambiar,
}: {
  id: string;
  clientes: ClienteGestion[];
  valor: ClienteElegido;
  alCambiar: (cliente: ClienteElegido) => void;
}) {
  const [escribiendo, setEscribiendo] = useState(false);

  if (escribiendo) {
    return (
      <div className="space-y-2">
        <Input
          id={id}
          aria-label="Nombre del cliente"
          autoFocus
          maxLength={120}
          placeholder="Nombre del cliente"
          defaultValue={valor.etiqueta ?? ""}
          onBlur={(e) => {
            const texto = e.target.value.trim();
            alCambiar({ empresaId: null, etiqueta: texto || null });
            setEscribiendo(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); }
            if (e.key === "Escape") { e.stopPropagation(); setEscribiendo(false); }
          }}
        />
      </div>
    );
  }

  const actual = valor.etiqueta ? LIBRE : (valor.empresaId ?? "");
  return (
    <Seleccion
      id={id}
      aria-label="Cliente"
      valor={actual}
      placeholder="Sin cliente"
      buscable
      textoBusqueda="Buscar empresa…"
      opciones={[
        { valor: "", etiqueta: "Sin cliente" },
        ...clientes.map((c) => ({ valor: c.id, etiqueta: c.nombre })),
        ...(valor.etiqueta ? [{ valor: LIBRE, etiqueta: valor.etiqueta }] : []),
      ]}
      registrarNuevo={{
        etiqueta: "Escribir un nombre libre…",
        alElegir: (busqueda) => {
          if (busqueda) alCambiar({ empresaId: null, etiqueta: busqueda.slice(0, 120) });
          else setEscribiendo(true);
        },
      }}
      alCambiar={(v) => {
        if (v === LIBRE) return;
        alCambiar({ empresaId: v || null, etiqueta: null });
      }}
    />
  );
}
