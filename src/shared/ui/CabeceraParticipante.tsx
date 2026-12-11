// Cabecera pública con marca resuelta, ranura estable y respaldo institucional.
import { Marca } from "@/components/brand/Marca";

import { LogoEmpresa } from "./LogoEmpresa";
import type { LogosEmpresa } from "./LogoEmpresa";
export type MarcaCabecera = { nombre: string; logos: LogosEmpresa };

export function CabeceraParticipante({ marcaEmpresa, contexto = "Participante" }: { marcaEmpresa?: MarcaCabecera | null; contexto?: string }) {
  return (
    <header className="border-b border-rel-border/80 bg-rel-surface">
      <div className="mx-auto flex min-h-19 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:min-h-20 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-40 shrink-0 items-center sm:w-48">{marcaEmpresa ? <LogoEmpresa key={marcaEmpresa.nombre + JSON.stringify(marcaEmpresa.logos)} nombre={marcaEmpresa.nombre}
            logos={marcaEmpresa.logos} forma="horizontal" tamano="md" prioridad
            respaldo={<Marca className="h-8 max-w-40 shrink-0 sm:h-9" />} />
            : <Marca className="h-8 max-w-40 shrink-0 sm:h-9" />}</div>
          <p className="hidden min-w-0 truncate border-l border-rel-border pl-3 text-xs font-medium text-rel-muted sm:block">
            {marcaEmpresa?.nombre || "Aprende · Avanza · Impacta"}
          </p>
        </div>
        <span className="inline-flex min-h-10 shrink-0 items-center rounded-full bg-rel-accent-subtle px-3 text-xs font-bold text-rel-accent-ink sm:px-4 sm:text-sm">
          {contexto}
        </span>
      </div>
    </header>
  );
}
