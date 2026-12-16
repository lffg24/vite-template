// Las subtareas de un issue padre, en una tabla: resumen, inicio, vencimiento,
// estado y persona asignada. En pantallas estrechas `TablaDatos` la convierte
// en tarjetas apiladas, así que no hay desplazamiento horizontal de la página.
//
// No decide nada: recibe las subtareas y avisa cuál se abrió.

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Pill, type TonoPill } from "@/shared/ui/Pill";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import { AvatarPersona } from "@/shared/ui/tablero";
import { fechaCorta } from "../formatos";
import { iconoDeTipo } from "../iconosTipo";
import type { IssueGestion } from "../types";

const TONO: Record<string, TonoPill> = { POR_HACER: "neutro", EN_CURSO: "info", HECHO: "exito" };

export function TablaSubtareas({
  subtareas,
  nombres,
  alAbrir,
  alCrear,
}: {
  subtareas: IssueGestion[];
  /** Nombre de cada persona por id de usuario. */
  nombres: ReadonlyMap<number, string>;
  alAbrir: (issue: IssueGestion) => void;
  /** Si no se da, no se ofrece crear (el tipo no admite subtareas). */
  alCrear?: () => void;
}) {
  const columnas: ColumnaTabla<IssueGestion>[] = [
    {
      clave: "resumen",
      titulo: "Resumen",
      ordenable: true,
      valor: (s) => s.clave,
      movil: "titular",
      celda: (s) => {
        const Icono = iconoDeTipo(s.tipo_codigo, true);
        return (
          <span className="flex min-w-0 items-start gap-2">
            <Icono className="mt-0.5 h-4 w-4 shrink-0 text-rel-primary" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-xs font-semibold tabular-nums text-rel-muted">{s.clave}</span>
              <span className="block break-words font-medium text-rel-dark">{s.titulo}</span>
            </span>
          </span>
        );
      },
    },
    {
      clave: "inicio",
      titulo: "Inicio",
      ordenable: true,
      valor: (s) => s.fecha_inicio,
      celda: (s) => (s.fecha_inicio ? <span className="whitespace-nowrap">{fechaCorta(s.fecha_inicio)}</span> : <span className="text-rel-muted">—</span>),
    },
    {
      clave: "fin",
      titulo: "Vencimiento",
      ordenable: true,
      valor: (s) => s.fecha_vencimiento,
      celda: (s) => (s.fecha_vencimiento ? <span className="whitespace-nowrap">{fechaCorta(s.fecha_vencimiento)}</span> : <span className="text-rel-muted">—</span>),
    },
    {
      clave: "estado",
      titulo: "Estado",
      ordenable: true,
      valor: (s) => s.estado_nombre,
      celda: (s) => <Pill tono={TONO[s.estado_categoria] ?? "neutro"}>{s.estado_nombre}</Pill>,
    },
    {
      clave: "asignado",
      titulo: "Asignado a",
      ordenable: true,
      valor: (s) => (s.asignado_a === null ? "" : (nombres.get(s.asignado_a) ?? "")),
      celda: (s) => {
        const nombre = s.asignado_a === null ? null : (nombres.get(s.asignado_a) ?? `Usuario ${s.asignado_a}`);
        return nombre ? (
          <span className="inline-flex items-center gap-2">
            <AvatarPersona persona={{ id: String(s.asignado_a), nombre }} />
            <span className="break-words">{nombre}</span>
          </span>
        ) : (
          <span className="text-rel-muted">Sin asignar</span>
        );
      },
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-rel-heading text-base font-bold text-rel-dark">
          Subtareas <span className="text-sm font-normal text-rel-muted">({subtareas.length})</span>
        </h3>
        {alCrear ? (
          <Button type="button" variant="relOutline" onClick={alCrear}>
            <Plus aria-hidden="true" />Nueva subtarea
          </Button>
        ) : null}
      </div>
      {subtareas.length === 0 ? (
        <p className="rounded-rel-card border border-dashed border-rel-border p-4 text-sm text-rel-muted">
          Este issue todavía no tiene subtareas.
        </p>
      ) : (
        <TablaDatos
          filas={subtareas}
          columnas={columnas}
          claveFila={(s) => s.id}
          etiquetaTabla="Subtareas del issue"
          etiquetaElemento="subtareas"
          alActivarFila={alAbrir}
          pieSoloSiExcede
        />
      )}
    </div>
  );
}
