// Las subtareas de un issue padre, en una tabla: resumen, inicio, vencimiento,
// estado y persona asignada. En pantallas estrechas `TablaDatos` la convierte
// en tarjetas apiladas, así que no hay desplazamiento horizontal de la página.
//
// No decide nada: recibe las subtareas ya ordenadas por el servidor y avisa cuál
// se abrió. No se reordena aquí: con la lista cargada por tandas, ordenar en
// pantalla daría un resultado engañoso.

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
}: {
  subtareas: IssueGestion[];
  /** Nombre de cada persona por id de usuario. */
  nombres: ReadonlyMap<number, string>;
  alAbrir: (issue: IssueGestion) => void;
}) {
  const columnas: ColumnaTabla<IssueGestion>[] = [
    {
      clave: "resumen",
      titulo: "Resumen",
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
      valor: (s) => s.fecha_inicio,
      celda: (s) => (s.fecha_inicio ? <span className="whitespace-nowrap">{fechaCorta(s.fecha_inicio)}</span> : <span className="text-rel-muted">—</span>),
    },
    {
      clave: "fin",
      titulo: "Vencimiento",
      valor: (s) => s.fecha_vencimiento,
      celda: (s) => (s.fecha_vencimiento ? <span className="whitespace-nowrap">{fechaCorta(s.fecha_vencimiento)}</span> : <span className="text-rel-muted">—</span>),
    },
    {
      clave: "estado",
      titulo: "Estado",
      valor: (s) => s.estado_nombre,
      celda: (s) => <Pill tono={TONO[s.estado_categoria] ?? "neutro"}>{s.estado_nombre}</Pill>,
    },
    {
      clave: "asignado",
      titulo: "Asignado a",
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
    <TablaDatos
      filas={subtareas}
      columnas={columnas}
      claveFila={(s) => s.id}
      etiquetaTabla="Subtareas del issue"
      etiquetaElemento="subtareas"
      alActivarFila={alAbrir}
      pieSoloSiExcede
      tamanoPaginaInicial={1000}
    />
  );
}
