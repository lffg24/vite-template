// src/features/contexto/EmpresaActivaEtiqueta.tsx
//
// El nombre de la empresa activa en la barra superior del móvil, donde el menú
// está plegado. Sin él, quien trabaja desde el teléfono tendría que abrir el
// menú para saber en qué empresa está. Igual que el selector: si no hay otra
// empresa a la que pasar, no se pinta nada.

import { useContexto } from "./ProveedorContexto";

export function EmpresaActivaEtiqueta() {
  const { lista } = useContexto();
  if (!lista?.puede_cambiar) return null;
  return (
    <span className="ml-auto min-w-0 truncate text-xs font-semibold text-slate-200" title={lista.activo.nombre}>
      <span className="sr-only">Empresa activa: </span>
      {lista.activo.nombre}
    </span>
  );
}
