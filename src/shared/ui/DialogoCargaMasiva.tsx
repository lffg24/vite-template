// src/shared/ui/DialogoCargaMasiva.tsx
//
// El modal de las cargas masivas desde Excel o CSV: qué subir, en qué formato y
// qué pasó con el archivo.
//
// ## Por qué existe
//
// Cada carga masiva (colaboradores, participantes, exámenes…) armaba su propio
// recuadro con un campo de archivo pelado, sin plantilla ni dibujo, y cada una
// decidía distinto qué validar en el navegador. Aquí se resuelve una vez:
//
//   1. **Descarga el formato.** La plantilla real, con las columnas exactas.
//   2. **Diligéncialo.** La lista de columnas, cuáles son obligatorias y qué
//      acepta cada una. Si la persona no lee el formato, al menos lo vio.
//   3. **Súbelo.** Zona de arrastre con las comprobaciones que no necesitan al
//      servidor: extensión, tamaño y archivo vacío. Lo demás lo valida el
//      servidor y se muestra tal cual en `children` (la vista previa).
//
// ## Qué no hace
//
// No analiza ni guarda: quien lo usa recibe el archivo en `alElegir` y decide.
// El botón de confirmar es de quien lo usa (`acciones`), porque solo él sabe
// cuántas filas se aplicarán.

import { useId, useRef, useState, type ReactNode } from "react";
import { Download, FileSpreadsheet, UploadCloud } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { Aviso } from "./Aviso";
import { DialogoCasa } from "./DialogoCasa";
import type { NombreEscena } from "./Escena";
import { Pill } from "./Pill";

export type ColumnaCarga = { nombre: string; obligatoria?: boolean; ayuda: string };

const EXTENSIONES = [".xlsx", ".csv"];

/** Lo que se puede comprobar sin ir al servidor. Devuelve el mensaje o `null`. */
export function revisarArchivo(archivo: { name: string; size: number }, maxBytes: number): string | null {
  const nombre = archivo.name.toLowerCase();
  if (!EXTENSIONES.some((e) => nombre.endsWith(e))) return "El archivo debe ser .xlsx (Excel) o .csv.";
  if (archivo.size === 0) return "El archivo está vacío.";
  if (archivo.size > maxBytes) return `El archivo pesa más de ${Math.round(maxBytes / (1024 * 1024))} MB.`;
  return null;
}

export function DialogoCargaMasiva({
  abierto,
  alCerrar,
  antetitulo,
  titulo,
  descripcion,
  escena,
  plantilla,
  columnas,
  limites,
  maxBytes = 5 * 1024 * 1024,
  alElegir,
  trabajando = false,
  error,
  archivoElegido,
  children,
  acciones,
}: {
  abierto: boolean;
  alCerrar: () => void;
  antetitulo?: string;
  titulo: string;
  descripcion?: ReactNode;
  escena?: NombreEscena;
  /** El formato para descargar: ruta pública del archivo y cómo se llama al guardarlo. */
  plantilla: { href: string; nombre: string };
  columnas: ColumnaCarga[];
  /** Una línea con los topes, por ejemplo «Hasta 1.000 filas y 5 MB». */
  limites: string;
  maxBytes?: number;
  /** Recibe el archivo que pasó las comprobaciones del navegador. */
  alElegir: (archivo: File) => void | Promise<void>;
  trabajando?: boolean;
  /** Lo que dijo el servidor, si rechazó el archivo. */
  error?: string;
  archivoElegido?: string | null;
  /** La vista previa: qué va a pasar con cada fila. */
  children?: ReactNode;
  /** El pie: «Importar N filas». */
  acciones?: ReactNode;
}) {
  const idArchivo = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const [local, setLocal] = useState("");
  const [arrastrando, setArrastrando] = useState(false);

  const recibir = (archivo: File | undefined) => {
    if (!archivo) return;
    const problema = revisarArchivo(archivo, maxBytes);
    setLocal(problema ?? "");
    if (problema) return;
    void alElegir(archivo);
  };

  return (
    <DialogoCasa
      abierto={abierto}
      alCerrar={alCerrar}
      ancho="lg"
      antetitulo={antetitulo}
      titulo={titulo}
      descripcion={descripcion}
      escena={escena}
      acciones={
        <>
          <Button type="button" variant="outline" onClick={alCerrar}>Cerrar</Button>
          {acciones}
        </>
      }
    >
      <div className="space-y-5">
        <ol className="grid gap-3 sm:grid-cols-3">
          <li className="rounded-rel-card border border-rel-border bg-rel-surface-subtle p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-rel-accent-ink">1 · Descarga el formato</p>
            <p className="mt-1 text-sm text-rel-muted">Trae las columnas exactas y listas desplegables.</p>
            <Button asChild variant="outline" className="mt-3 w-full">
              <a href={plantilla.href} download={plantilla.nombre}>
                <Download aria-hidden="true" />
                Descargar formato
              </a>
            </Button>
          </li>
          <li className="rounded-rel-card border border-rel-border bg-rel-surface-subtle p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-rel-accent-ink">2 · Diligéncialo</p>
            <p className="mt-1 text-sm text-rel-muted">Una fila por registro, sin cambiar los encabezados.</p>
            <p className="mt-3 flex items-center gap-2 text-xs text-rel-muted">
              <FileSpreadsheet className="size-4 shrink-0" aria-hidden="true" />
              {limites}
            </p>
          </li>
          <li className="rounded-rel-card border border-rel-border bg-rel-surface-subtle p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-rel-accent-ink">3 · Súbelo</p>
            <p className="mt-1 text-sm text-rel-muted">Antes de guardar verás qué va a pasar con cada fila.</p>
          </li>
        </ol>

        <details className="rounded-rel-card border border-rel-border p-4">
          <summary className="cursor-pointer text-sm font-semibold text-rel-dark">Qué lleva cada columna</summary>
          <ul className="mt-3 space-y-2">
            {columnas.map((c) => (
              <li key={c.nombre} className="flex flex-wrap items-start gap-2 text-sm">
                <span className="font-semibold text-rel-dark">{c.nombre}</span>
                <Pill tono={c.obligatoria ? "atencion" : "neutro"}>{c.obligatoria ? "Obligatoria" : "Opcional"}</Pill>
                <span className="basis-full text-rel-muted sm:basis-auto">{c.ayuda}</span>
              </li>
            ))}
          </ul>
        </details>

        <label
          htmlFor={idArchivo}
          onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
          onDragLeave={() => setArrastrando(false)}
          onDrop={(e) => { e.preventDefault(); setArrastrando(false); recibir(e.dataTransfer.files?.[0]); }}
          className={cn(
            "flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-rel-card border-2 border-dashed border-rel-border bg-rel-surface-subtle p-5 text-center transition-colors duration-rel-micro ease-rel-out motion-reduce:transition-none",
            "hover:border-rel-primary focus-within:border-rel-primary focus-within:ring-2 focus-within:ring-rel-primary",
            arrastrando && "border-rel-primary bg-rel-accent-subtle",
            trabajando && "opacity-70",
          )}
        >
          <UploadCloud className="size-9 text-rel-primary" aria-hidden="true" />
          <strong className="mt-2 max-w-full break-all text-sm text-rel-dark">
            {trabajando ? "Leyendo el archivo…" : archivoElegido ?? "Elige el archivo diligenciado o arrástralo aquí"}
          </strong>
          <span className="mt-1 text-xs text-rel-muted">.xlsx o .csv · {limites}</span>
          <input
            id={idArchivo}
            ref={entrada}
            type="file"
            className="sr-only"
            disabled={trabajando}
            accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(e) => {
              recibir(e.target.files?.[0]);
              e.currentTarget.value = "";
            }}
          />
        </label>

        {local || error ? (
          <Aviso tono="peligro" titulo="Revisa el archivo">
            {local || error}
          </Aviso>
        ) : null}

        {children}
      </div>
    </DialogoCasa>
  );
}
