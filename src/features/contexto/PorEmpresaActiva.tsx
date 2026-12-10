// src/features/contexto/PorEmpresaActiva.tsx
//
// Remonta a sus hijos cada vez que cambia la empresa activa. Así ninguna
// respuesta en vuelo de la empresa anterior puede pintarse en la nueva: el
// componente que la esperaba ya no existe. El menú lateral queda fuera, para
// que no parpadee.

import { Fragment, type ReactNode } from "react";

import { useContexto } from "./ProveedorContexto";

export function PorEmpresaActiva({ children }: { children: ReactNode }) {
  const { epoch } = useContexto();
  return <Fragment key={epoch}>{children}</Fragment>;
}
