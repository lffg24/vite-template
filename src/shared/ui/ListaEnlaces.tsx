// src/shared/ui/ListaEnlaces.tsx
//
// Los enlaces que respaldan algo: abrir cada uno y, si se puede, retirarlo.
//
// ## Por qué existe
//
// `ListaEvidencias` compara lo esperado con lo que hay y sabe de vencimientos.
// Un enlace no es eso: es una dirección que alguien registró, que la plataforma
// no visita ni garantiza. Por eso se muestra a dónde lleva antes de abrirlo.
//
// ## Qué no hace
//
// No guarda ni retira: avisa a quien la usa. Solo convierte en enlace las
// direcciones `https`; cualquier otra se muestra como texto.
//
// ## Accesibilidad
//
// Cada acción nombra el enlace sobre el que actúa, y se avisa que abre en otra
// pestaña.
import { ExternalLink, Link2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AzulejoIcono } from "@/shared/ui/AzulejoIcono";
import { Caja } from "@/shared/ui/Caja";

export type Enlace = {
  id: string;
  titulo: string;
  url: string;
  /** «Agregado el 3 de marzo». */
  detalle?: string;
};

function dominio(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function ListaEnlaces({
  enlaces,
  alRetirar,
  ocupado,
}: {
  enlaces: Enlace[];
  /** Sin ella, la lista es de solo lectura. */
  alRetirar?: (id: string) => void;
  ocupado?: boolean;
}) {
  return (
    <ul className="space-y-2">
      {enlaces.map((enlace) => (
        <li key={enlace.id}>
          <Caja papel="fila" aire="ajustado" className="flex flex-wrap items-center gap-3">
            <AzulejoIcono icono={Link2} tono="neutro" />
            <div className="min-w-40 flex-1">
              <p className="text-sm font-semibold break-words text-rel-dark">{enlace.titulo}</p>
              <p className="text-xs break-all text-rel-muted">
                {dominio(enlace.url)}
                {enlace.detalle ? ` · ${enlace.detalle}` : ""}
              </p>
            </div>
            {enlace.url.startsWith("https://") ? (
              <Button asChild variant="relOutline">
                <a href={enlace.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir en otra pestaña: ${enlace.titulo}`}>
                  <ExternalLink aria-hidden="true" />
                  Abrir
                </a>
              </Button>
            ) : null}
            {alRetirar ? (
              <Button type="button" variant="relGhost" disabled={ocupado} onClick={() => alRetirar(enlace.id)} aria-label={`Retirar: ${enlace.titulo}`}>
                <Trash2 aria-hidden="true" />
                Retirar
              </Button>
            ) : null}
          </Caja>
        </li>
      ))}
    </ul>
  );
}
