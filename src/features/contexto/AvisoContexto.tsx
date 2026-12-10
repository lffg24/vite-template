// src/features/contexto/AvisoContexto.tsx
//
// Lo que ve la persona cuando el contexto que su pantalla cree tener ya no es
// el que el servidor tiene. Sin esto, una pestaña desactualizada solo mostraría
// errores 409 sueltos. Nunca se opera «a pesar del aviso»: o se repara o se sigue
// viendo el aviso.

import { useContexto } from "./ProveedorContexto";

const TEXTO = {
  desfasado: "Cambiaste de empresa en otra pestaña. Esta pantalla muestra datos de la anterior.",
  "otra-pestana": "Cambiaste de empresa en otra pestaña. Actualiza esta para no mezclar datos.",
  revocado: "Ya no tienes acceso a la empresa en la que estabas.",
} as const;

export function AvisoContexto() {
  const { aviso, reparar, cambiando } = useContexto();
  if (!aviso) return null;
  return (
    <div
      role="alert"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-rel-panel border border-rel-warning bg-rel-warning-subtle px-4 py-3 text-sm text-rel-dark"
    >
      <p className="min-w-0 flex-1">{TEXTO[aviso]}</p>
      <button
        type="button"
        onClick={() => void reparar()}
        disabled={cambiando}
        className="min-h-[2.75rem] rounded-rel-control bg-rel-accent px-4 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rel-primary disabled:opacity-70"
      >
        {aviso === "revocado" ? "Volver a mi empresa" : "Actualizar"}
      </button>
    </div>
  );
}
