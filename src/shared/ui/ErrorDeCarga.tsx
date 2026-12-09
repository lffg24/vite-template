// src/shared/ui/ErrorDeCarga.tsx
//
// El aviso de «no cargó» con su reintento.
//
// Existe porque cada listado lo escribía por su cuenta, con otro título y a
// veces sin forma de reintentar. No pinta nada si no hay mensaje, así que la
// pantalla lo deja puesto y no lo envuelve en condiciones.

import { Button } from "@/components/ui/button";

import { Aviso } from "./Aviso";

export function ErrorDeCarga({
  mensaje,
  reintentar,
  titulo = "No pudimos cargar esta información",
}: {
  mensaje: string;
  reintentar: () => void;
  titulo?: string;
}) {
  if (!mensaje) return null;
  return (
    <Aviso
      titulo={titulo}
      acciones={
        <Button type="button" variant="relOutline" size="sm" onClick={reintentar}>
          Reintentar
        </Button>
      }
    >
      {mensaje}
    </Aviso>
  );
}
