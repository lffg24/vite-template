// src/shared/ui/CronogramaAnual.tsx
//
// El año de un plan de un vistazo: una fila por actividad y doce meses.
//
// ## Por qué existe
//
// El kit tenía lista y tablero, que dicen en qué estado está algo, pero no
// CUÁNDO toca. Un plan anual, un programa de capacitación o un cronograma de
// mantenimiento se leen por mes.
//
// ## Qué no hace
//
// No arrastra ni redimensiona barras, y no conoce el dominio: recibe marcas ya
// calculadas. Quien necesite cambiar una fecha abre el detalle de la fila.
//
// ## Accesibilidad
//
// En pantalla ancha es la tabla de la casa (mes = columna). El estado va con icono y
// texto, nunca solo con color. En pantalla estrecha se convierte en tarjetas:
// doce columnas no caben en 390 px sin desplazamiento lateral.
import { AlertTriangle, Check, Circle, type LucideIcon } from "lucide-react";
import { Caja } from "@/shared/ui/Caja";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import { cn } from "@/lib/utils";

export type MarcaMes = "programada" | "hecha" | "atrasada";

export type FilaCronograma = {
  id: string;
  titulo: string;
  detalle?: string;
  /** Mes 0 (enero) a 11 (diciembre) → qué pasa ese mes. */
  meses: Partial<Record<number, MarcaMes>>;
};

const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

const MARCA: Record<MarcaMes, { texto: string; icono: LucideIcon; clase: string }> = {
  programada: { texto: "Programada", icono: Circle, clase: "bg-rel-info-subtle text-rel-info" },
  hecha: { texto: "Hecha", icono: Check, clase: "bg-rel-success-subtle text-rel-success" },
  atrasada: { texto: "Atrasada", icono: AlertTriangle, clase: "bg-rel-danger-subtle text-rel-danger" },
};

function Marca({ tipo }: { tipo: MarcaMes }) {
  const { texto, icono: Icono, clase } = MARCA[tipo];
  return (
    <span className={cn("mx-auto flex h-7 w-7 items-center justify-center rounded-rel-control", clase)} title={texto}>
      <Icono className="h-3.5 w-3.5" aria-hidden="true" />
      <span className="sr-only">{texto}</span>
    </span>
  );
}

export function CronogramaAnual({
  etiqueta,
  filas,
  mesActual,
  alAbrir,
}: {
  etiqueta: string;
  filas: FilaCronograma[];
  /** 0 a 11. Resalta la columna de hoy. */
  mesActual?: number;
  alAbrir: (id: string) => void;
}) {
  const columnas: ColumnaTabla<FilaCronograma>[] = [
    {
      clave: "actividad",
      titulo: "Actividad",
      valor: (fila) => fila.titulo,
      celda: (fila) => (
        <button
          type="button"
          onClick={() => alAbrir(fila.id)}
          className="flex min-h-11 w-full flex-col justify-center rounded-rel-control text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="text-sm font-semibold text-rel-dark">{fila.titulo}</span>
          {fila.detalle ? <span className="text-xs text-rel-muted">{fila.detalle}</span> : null}
        </button>
      ),
    },
    ...MESES.map((mes, i) => ({
      clave: mes,
      titulo: mes,
      celda: (fila: FilaCronograma) => (
        <span className={cn("flex min-h-9 items-center justify-center rounded-rel-control", i === mesActual && "bg-rel-accent-subtle")}>
          {fila.meses[i] ? <Marca tipo={fila.meses[i]!} /> : null}
        </span>
      ),
    })),
  ];

  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-4 text-xs text-rel-muted" aria-label="Convenciones">
        {(Object.keys(MARCA) as MarcaMes[]).map((tipo) => (
          <li key={tipo} className="flex items-center gap-2">
            <Marca tipo={tipo} />
            <span aria-hidden="true">{MARCA[tipo].texto}</span>
          </li>
        ))}
        {mesActual === undefined ? null : <li className="flex items-center">Mes en curso resaltado: {MESES[mesActual]}</li>}
      </ul>

      <div className="hidden xl:block">
        <TablaDatos
          filas={filas}
          columnas={columnas}
          claveFila={(fila) => fila.id}
          etiquetaTabla={etiqueta}
          etiquetaElemento="actividades"
          tamanoPaginaInicial={50}
          pieSoloSiExcede
          alActivarFila={(fila) => alAbrir(fila.id)}
        />
      </div>

      <ul className="space-y-3 xl:hidden" aria-label={etiqueta}>
        {filas.map((fila) => (
          <li key={fila.id}>
            <Caja viva como="button" aire="ajustado" className="block w-full text-left" onClick={() => alAbrir(fila.id)}>
              <span className="block font-semibold text-rel-dark">{fila.titulo}</span>
              {fila.detalle ? <span className="block text-xs text-rel-muted">{fila.detalle}</span> : null}
              <span className="mt-3 flex flex-wrap gap-2">
                {MESES.map((mes, i) =>
                  fila.meses[i] ? (
                    <span key={mes} className={cn("flex items-center gap-1 rounded-rel-control px-2 py-1 text-xs font-semibold", MARCA[fila.meses[i]!].clase)}>
                      {mes}
                      <span className="sr-only">: {MARCA[fila.meses[i]!].texto}</span>
                      {(() => { const Icono = MARCA[fila.meses[i]!].icono; return <Icono className="h-3 w-3" aria-hidden="true" />; })()}
                    </span>
                  ) : null,
                )}
              </span>
            </Caja>
          </li>
        ))}
      </ul>
    </div>
  );
}
