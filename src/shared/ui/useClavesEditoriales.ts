// Identidad local del editor sin agregar campos al contrato HTTP del dominio.
// Una edición inmutable conserva la clave; eliminar otra fila no cambia la selección.
import { useRef } from "react";

export function useClavesEditoriales<T extends object>() {
  const claves = useRef(new WeakMap<T, string>());
  function claveDe(elemento: T): string {
    let clave = claves.current.get(elemento);
    if (!clave) { clave = crypto.randomUUID(); claves.current.set(elemento, clave); }
    return clave;
  }
  function conservarClave(anterior: T, siguiente: T): T {
    claves.current.set(siguiente, claveDe(anterior));
    return siguiente;
  }
  return { claveDe, conservarClave };
}
