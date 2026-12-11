// src/shared/ui/GrupoDeCampos.tsx
//
// Un bloque con título que reúne los campos de un mismo asunto dentro de un
// panel ancho: «La actividad», «Quién y con qué», «Cuándo».
//
// Existe porque un panel amplio con veinte campos en fila es una pared. Agrupar
// por asunto deja ver de un vistazo qué hay y qué falta, y los campos se
// reparten en dos columnas para no dejar huecos en blanco. Nació en el registro
// de peligros y se promovió aquí al reutilizarlo en las actividades del plan.
//
// Un campo que necesita todo el ancho del grupo lleva `sm:col-span-2`.

import type { ReactNode } from "react";

import { Caja } from "./Caja";

export function GrupoDeCampos({ titulo, apoyo, children }: { titulo: string; apoyo?: string; children: ReactNode }) {
  return (
    <Caja papel="panel" aire="ajustado" className="space-y-3">
      <div>
        <h3 className="font-rel-heading text-sm font-black uppercase tracking-wide text-rel-accent-ink">{titulo}</h3>
        {apoyo ? <p className="text-xs text-rel-muted">{apoyo}</p> : null}
      </div>
      <div className="grid items-start gap-3 sm:grid-cols-2">{children}</div>
    </Caja>
  );
}
