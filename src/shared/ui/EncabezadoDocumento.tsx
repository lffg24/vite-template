// src/shared/ui/EncabezadoDocumento.tsx
//
// El encabezado de un documento controlado: código, versión y fecha.
//
// ## Por qué existe
//
// El encabezado no se digita: se calcula. Si cada pantalla, vista previa o
// reporte lo armara por su cuenta, dos documentos de la misma empresa saldrían
// distintos y alguno sin versión. Aquí los campos obligatorios no se pueden
// omitir: son propiedades requeridas.

import { cn } from "@/lib/utils";
import { Pill, type TonoPill } from "@/shared/ui/Pill";

export type EstadoDocumento = "borrador" | "revision" | "aprobacion" | "vigente" | "obsoleto";

export const ESTADO_DOCUMENTO: Record<EstadoDocumento, { texto: string; tono: TonoPill }> = {
  borrador: { texto: "Borrador", tono: "neutro" },
  revision: { texto: "En revisión", tono: "info" },
  aprobacion: { texto: "En aprobación", tono: "atencion" },
  vigente: { texto: "Vigente", tono: "exito" },
  obsoleto: { texto: "Obsoleto", tono: "peligro" },
};

export type DatosEncabezado = {
  empresa: string;
  tipo: string;
  titulo: string;
  codigo: string;
  version: string;
  estado: EstadoDocumento;
  /** Sin fecha mientras no se apruebe: no se inventa una. */
  vigencia?: string;
  sistema?: string;
  proceso?: string;
  clasificacion?: string;
};

function Dato({ nombre, valor }: { nombre: string; valor: string }) {
  return (
    <div className="flex justify-between gap-3 px-3 py-1.5">
      <dt className="text-xs text-rel-muted">{nombre}</dt>
      <dd className="text-right text-xs font-semibold tabular-nums text-rel-dark">{valor}</dd>
    </div>
  );
}

export function EncabezadoDocumento({
  empresa,
  tipo,
  titulo,
  codigo,
  version,
  estado,
  vigencia,
  sistema,
  proceso,
  clasificacion,
  className,
}: DatosEncabezado & { className?: string }) {
  const marca = ESTADO_DOCUMENTO[estado];
  return (
    <header
      aria-label={`Encabezado del documento ${codigo}`}
      // Decide por SU ancho: al lado de un menú, la ventana engaña.
      className={cn("@container rounded-rel-card border border-rel-border bg-rel-surface", className)}
    >
      <div className="grid divide-y divide-rel-border @2xl:grid-cols-[11rem_1fr_15rem] @2xl:divide-x @2xl:divide-y-0">
      <div className="flex items-center justify-center p-3 text-center">
        <p className="text-sm font-black uppercase tracking-wide text-rel-dark">{empresa}</p>
      </div>
      <div className="flex min-w-0 flex-col items-center justify-center gap-1 p-3 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-rel-muted">
          {[sistema, tipo].filter(Boolean).join(" · ")}
        </p>
        <p className="font-rel-heading text-lg font-black text-rel-dark">{titulo}</p>
        {proceso ? <p className="text-xs text-rel-muted">Proceso: {proceso}</p> : null}
        <Pill tono={marca.tono}>{marca.texto}</Pill>
      </div>
      <dl className="divide-y divide-rel-border self-center">
        <Dato nombre="Código" valor={codigo} />
        <Dato nombre="Versión" valor={version} />
        <Dato nombre="Vigencia" valor={vigencia ?? "Sin aprobar"} />
        {clasificacion ? <Dato nombre="Clasificación" valor={clasificacion} /> : null}
      </dl>
      </div>
    </header>
  );
}
