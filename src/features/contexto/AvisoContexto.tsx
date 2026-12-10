// src/features/contexto/AvisoContexto.tsx
//
// Lo que ve la persona cuando el contexto que su pantalla cree tener ya no es
// el que el servidor tiene. Sin esto, una pestaña desactualizada solo mostraría
// errores 409 sueltos. Nunca se opera «a pesar del aviso»: o se repara o se sigue
// viendo el aviso. Usa `Aviso` del kit; no dibuja su propia caja.

import { Button } from "@/components/ui/button";
import { Aviso } from "@/shared/ui/Aviso";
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
    <Aviso
      tono="atencion"
      titulo={TEXTO[aviso]}
      className="mb-4"
      acciones={
        <Button variant="rel" onClick={() => void reparar()} disabled={cambiando}>
          {aviso === "revocado" ? "Volver a mi empresa" : "Actualizar"}
        </Button>
      }
    />
  );
}
