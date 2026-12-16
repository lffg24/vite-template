// src/shared/ui/VistaEnlace.tsx
//
// Una URL, mostrada como lo que es: qué tipo de cosa abre, de qué sitio, y un
// botón para abrirla. Si es de Google (carpeta, archivo, hoja, documento,
// presentación) ofrece «Ver vista previa» sin salir de la pantalla.
//
// ## Por qué existe
//
// Un «link de entrega» pegado como texto es una cadena de 120 caracteres que
// nadie lee. La persona necesita ver «Carpeta de Google Drive» y abrirla de un
// clic. Y a veces quiere mirar dentro antes de salir de la tarea.
//
// ## Cómo se protege
//
// - Solo `https`. Una URL con otro esquema NO se vuelve enlace: se muestra el
//   texto plano y un aviso.
// - La vista previa NO se carga sola: es un iframe de Google que hace peticiones
//   con la sesión de la persona, así que solo se pide cuando ella lo pide.
// - Solo hay vista previa para hosts de Google reconocidos (ver `enlaces.ts`).
// - El iframe va con `sandbox` mínimo y sin `referrer`.
// - El enlace sale con `rel="noopener noreferrer"`.
//
// ## Despliegue
//
// Hoy el sitio no define CSP. Cuando se añada (auditoría S-09), `frame-src` debe
// admitir `https://drive.google.com` y `https://docs.google.com`, o la vista
// previa quedará en blanco (el botón «Abrir» seguiría funcionando).
//
// ## Qué NO hace
//
// No descarga la URL, no lee el título del archivo ni comprueba permisos. Si
// Google no deja incrustarla (por ejemplo, sin sesión), la persona tiene siempre
// «Abrir» como camino.
//
// ## Accesibilidad
//
// El botón de vista previa declara `aria-expanded` y `aria-controls`; el iframe
// lleva `title`. Los iconos son decorativos: el tipo se dice con texto.

import { ChevronDown, ChevronUp, ExternalLink, FileSpreadsheet, FileText, FolderOpen, Link2, Presentation, type LucideIcon } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AzulejoIcono } from "@/shared/ui/AzulejoIcono";
import { clasificarEnlace, type TipoEnlace } from "./enlaces";

const ICONO: Record<TipoEnlace, LucideIcon> = {
  carpeta: FolderOpen,
  archivo: FileText,
  hoja: FileSpreadsheet,
  documento: FileText,
  presentacion: Presentation,
  formulario: FileText,
  enlace: Link2,
};

export function VistaEnlace({ url, className }: { url: string; className?: string }) {
  const [verPrevia, setVerPrevia] = useState(false);
  const idPrevia = useId();
  const enlace = clasificarEnlace(url);

  if (!enlace.valido) {
    return (
      <p role="note" className={cn("rounded-rel-card border border-rel-warning/40 bg-rel-warning-subtle p-3 text-sm", className)}>
        El enlace no es válido: debe empezar por <span className="font-semibold">https://</span>.
        <span className="mt-1 block break-all text-xs text-rel-muted">{url}</span>
      </p>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-wrap items-center gap-3 rounded-rel-card border border-rel-border bg-rel-surface p-3">
        <AzulejoIcono icono={ICONO[enlace.tipo]} tono={enlace.tipo === "enlace" ? "neutro" : "marca"} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-rel-dark">{enlace.etiqueta}</p>
          <p className="truncate text-xs text-rel-muted" title={url}>{enlace.host}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {enlace.vistaPrevia ? (
            <Button
              type="button"
              variant="relOutline"
              aria-expanded={verPrevia}
              aria-controls={idPrevia}
              onClick={() => setVerPrevia((v) => !v)}
            >
              {verPrevia ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
              {verPrevia ? "Ocultar vista previa" : "Ver vista previa"}
            </Button>
          ) : null}
          <Button asChild variant="relOutline">
            <a href={url.trim()} target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden="true" />
              Abrir<span className="sr-only"> {enlace.etiqueta.toLowerCase()} en una pestaña nueva</span>
            </a>
          </Button>
        </div>
      </div>

      <div id={idPrevia}>
        {verPrevia && enlace.vistaPrevia ? (
          <div className="overflow-hidden rounded-rel-card border border-rel-border bg-rel-surface-subtle">
            <iframe
              src={enlace.vistaPrevia}
              title={`Vista previa: ${enlace.etiqueta}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              sandbox="allow-scripts allow-same-origin allow-popups"
              className="h-72 w-full border-0 sm:h-96"
            />
            <p className="border-t border-rel-border px-3 py-2 text-xs text-rel-muted">
              Si no carga, abre el enlace: Google solo muestra la vista previa a quien tiene permiso.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
