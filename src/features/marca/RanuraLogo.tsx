// src/features/marca/RanuraLogo.tsx
//
// Un espacio para una variante del logo: cómo se ve, cargarlo o cambiarlo, y
// quitarlo. Tres de estas forman la pantalla de marca.
//
// El archivo se puede soltar sobre la vista previa o elegir con el botón; el
// botón es el camino con teclado y con lector de pantalla, y por eso es el
// principal. La vista previa del logo para fondo oscuro se pinta SOBRE fondo
// oscuro: es la única forma de que quien lo carga vea si de verdad se lee.

import { useRef, useState, type DragEvent } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Aviso } from "@/shared/ui/Aviso";

import { urlAbsolutaLogo, type LogoDato } from "./marcaService";

export interface RanuraLogoProps {
  titulo: string;
  descripcion: string;
  logo: LogoDato | null;
  /** La vista previa se pinta sobre fondo oscuro. */
  sobreOscuro?: boolean;
  puedeGestionar: boolean;
  ocupada: boolean;
  error: string | null;
  alElegir: (archivo: File) => void;
  alQuitar: () => void;
}

export function RanuraLogo({
  titulo,
  descripcion,
  logo,
  sobreOscuro = false,
  puedeGestionar,
  ocupada,
  error,
  alElegir,
  alQuitar,
}: RanuraLogoProps) {
  const entrada = useRef<HTMLInputElement>(null);
  const [encima, setEncima] = useState(false);

  const soltar = (e: DragEvent) => {
    e.preventDefault();
    setEncima(false);
    const archivo = e.dataTransfer.files?.[0];
    if (archivo && puedeGestionar && !ocupada) alElegir(archivo);
  };

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="font-rel-heading text-base font-semibold text-rel-dark">{titulo}</h3>
        <p className="text-sm text-rel-muted">{descripcion}</p>
      </div>

      <div
        onDragOver={(e) => {
          if (!puedeGestionar) return;
          e.preventDefault();
          setEncima(true);
        }}
        onDragLeave={() => setEncima(false)}
        onDrop={soltar}
        className={cn(
          "grid min-h-40 place-items-center rounded-rel-control border border-dashed p-4",
          sobreOscuro ? "border-white/30 bg-rel-dark" : "border-rel-line bg-rel-canvas",
          encima && "border-rel-accent ring-2 ring-rel-accent",
        )}
      >
        {logo ? (
          <img
            src={urlAbsolutaLogo(logo.url)}
            alt={`${titulo} actual`}
            className="max-h-28 max-w-full object-contain"
          />
        ) : (
          <p className={cn("text-center text-sm", sobreOscuro ? "text-white/70" : "text-rel-muted")}>
            {puedeGestionar ? "Aún no hay logo. Suelta aquí un PNG o usa el botón." : "Aún no hay logo."}
          </p>
        )}
      </div>

      {logo && (
        <p className="text-xs text-rel-muted">
          {logo.ancho} × {logo.alto} px
        </p>
      )}

      {error && <Aviso tono="peligro">{error}</Aviso>}

      {puedeGestionar && (
        <div className="flex flex-wrap gap-2">
          <Input
            ref={entrada}
            type="file"
            accept="image/png"
            className="sr-only"
            tabIndex={-1}
            aria-label={`Elegir archivo para ${titulo}`}
            onChange={(e) => {
              const archivo = e.target.files?.[0];
              e.target.value = "";
              if (archivo) alElegir(archivo);
            }}
          />
          <Button type="button" variant="rel" disabled={ocupada} onClick={() => entrada.current?.click()}>
            {ocupada ? (
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
            )}
            {logo ? "Cambiar logo" : "Cargar logo"}
          </Button>
          {logo && (
            <Button type="button" variant="relOutline" disabled={ocupada} onClick={alQuitar}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Quitar
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
