// src/shared/ui/AsistenteImportacion.tsx
//
// Cargar muchos registros desde un CSV en cuatro pasos: archivo, columnas,
// revisión y resultado.
//
// ## Por qué existe
//
// Toda carga masiva necesita lo mismo: decir qué columna es cada campo, ver los
// errores ANTES de escribir nada y poder corregirlos fuera. Cada módulo que lo
// dibuje por su cuenta olvidará uno de los tres.
//
// ## Qué decide y qué no
//
// - Decide el recorrido, la lectura del archivo (UTF-8 o el ANSI de Excel en
//   español), la plantilla y la descarga de errores (protegida contra fórmulas).
// - NO interpreta el CSV ni valida datos: eso es del servidor (`analizar` e
//   `importar`). No hay una segunda copia de las reglas en el navegador.
// - Es todo o nada: con un solo error, «Importar» no se ofrece.
//
// ## Accesibilidad y móvil
//
// El paso actual se anuncia en el título; cada selector se llama como su
// columna; los errores son una lista, no una tabla que desborde en 390 px. No se
// puede cerrar mientras está importando.

import { Download, FileUp } from "lucide-react";
import { useEffect, useState, type ChangeEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { descargarCSV } from "@/shared/csv";
import { Desplegable } from "@/shared/ui/Desplegable";

export interface AnalisisImportacion {
  columnas: string[];
  muestra: string[][];
  total: number;
  destinos: Array<{ clave: string; etiqueta: string; requerido: boolean }>;
  mapeo_sugerido: Array<string | null>;
}

export interface ResultadoImportacion {
  total: number;
  correctas: number;
  con_error: number;
  importado: boolean;
  creadas: Array<{ fila: number; clave: string; titulo: string }>;
  errores: Array<{ fila: number; titulo: string; mensajes: string[] }>;
}

const MAX_BYTES = 1_000_000;

/** El texto del archivo. Excel en español suele guardar en Windows-1252, no en UTF-8. */
export async function leerArchivoCsv(archivo: File): Promise<string> {
  if (/\.xlsx?$/i.test(archivo.name)) throw new Error("Es un libro de Excel. Usa «Guardar como» y elige CSV.");
  if (archivo.size > MAX_BYTES) throw new Error("El archivo supera 1 MB. Divídelo en partes.");
  const bytes = await new Promise<ArrayBuffer>((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(lector.result as ArrayBuffer);
    lector.onerror = () => rechazar(new Error("No pudimos leer el archivo."));
    lector.readAsArrayBuffer(archivo);
  });
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

type Paso = "archivo" | "columnas" | "revision" | "listo";

const TITULO_PASO: Record<Paso, string> = {
  archivo: "Paso 1 de 3 · Elige el archivo",
  columnas: "Paso 2 de 3 · Relaciona las columnas",
  revision: "Paso 3 de 3 · Revisa antes de importar",
  listo: "Importación terminada",
};

export function AsistenteImportacion({
  abierto,
  alCerrar,
  titulo,
  analizar,
  importar,
  plantilla,
  opciones,
  alImportar,
}: {
  abierto: boolean;
  alCerrar: () => void;
  /** «Importar issues». */
  titulo: string;
  analizar: (contenido: string) => Promise<AnalisisImportacion>;
  /** Con `simular` no escribe nada: solo informa. */
  importar: (contenido: string, mapeo: Array<string | null>, simular: boolean) => Promise<ResultadoImportacion>;
  plantilla: { nombre: string; filas: string[][] };
  /** Ajustes propios de quien lo usa, en el paso de columnas. */
  opciones?: ReactNode;
  alImportar: () => void;
}) {
  const [paso, setPaso] = useState<Paso>("archivo");
  const [contenido, setContenido] = useState("");
  const [analisis, setAnalisis] = useState<AnalisisImportacion | null>(null);
  const [mapeo, setMapeo] = useState<Array<string | null>>([]);
  const [resultado, setResultado] = useState<ResultadoImportacion | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!abierto) return;
    setPaso("archivo"); setContenido(""); setAnalisis(null); setMapeo([]); setResultado(null); setError(null);
  }, [abierto]);

  async function intentar(tarea: () => Promise<void>) {
    setOcupado(true);
    setError(null);
    try {
      await tarea();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "No pudimos completar la operación.");
    } finally {
      setOcupado(false);
    }
  }

  function elegir(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!archivo) return;
    void intentar(async () => {
      const texto = await leerArchivoCsv(archivo);
      const leido = await analizar(texto);
      setContenido(texto); setAnalisis(leido); setMapeo(leido.mapeo_sugerido); setPaso("columnas");
    });
  }

  const faltan = analisis?.destinos.filter((d) => d.requerido && !mapeo.includes(d.clave)) ?? [];

  const revisar = () => void intentar(async () => {
    setResultado(await importar(contenido, mapeo, true));
    setPaso("revision");
  });

  const confirmar = () => void intentar(async () => {
    const hecho = await importar(contenido, mapeo, false);
    setResultado(hecho);
    if (hecho.importado) { setPaso("listo"); alImportar(); }
  });

  function descargarErrores() {
    if (!resultado) return;
    descargarCSV("errores-importacion.csv", [
      ["Fila", "Resumen", "Problema"],
      ...resultado.errores.flatMap((e) => e.mensajes.map((m) => [String(e.fila), e.titulo, m])),
    ]);
  }

  return (
    <Dialog open={abierto} onOpenChange={(a) => { if (!a && !ocupado) alCerrar(); }}>
      <DialogContent className="max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-2xl content-start overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{TITULO_PASO[paso]}</DialogDescription>
        </DialogHeader>

        {paso === "archivo" ? (
          <div className="space-y-4">
            <p className="text-sm text-rel-muted">
              Un CSV con los nombres de las columnas en la primera fila. Hasta 500 filas y 1 MB. Nada se guarda hasta que confirmes.
            </p>
            <Button type="button" variant="relOutline" className="w-full sm:w-auto" onClick={() => descargarCSV(plantilla.nombre, plantilla.filas)}>
              <Download aria-hidden="true" />Descargar plantilla
            </Button>
            <div className="space-y-2">
              <Label htmlFor="importacion-archivo" className="flex items-center gap-2"><FileUp className="h-4 w-4" aria-hidden="true" />Archivo CSV</Label>
              <Input id="importacion-archivo" type="file" accept=".csv,text/csv" disabled={ocupado} onChange={elegir} />
            </div>
          </div>
        ) : null}

        {paso === "columnas" && analisis ? (
          <div className="space-y-4">
            <p className="text-sm text-rel-muted">{analisis.total} filas. Relacionamos las columnas que reconocimos; revisa y ajusta.</p>
            {opciones}
            <ul className="divide-y divide-rel-border rounded-rel-card border border-rel-border">
              {analisis.columnas.map((columna, i) => (
                <li key={`${columna}-${i}`} className="grid gap-2 p-3 sm:grid-cols-2 sm:items-center">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-bold text-rel-dark">{columna || `Columna ${i + 1}`}</p>
                    <p className="truncate text-xs text-rel-muted">{analisis.muestra.map((f) => f[i]).filter(Boolean)[0] ?? "(vacía)"}</p>
                  </div>
                  <Desplegable
                    aria-label={`Campo para la columna ${columna || i + 1}`}
                    value={mapeo[i] ?? ""}
                    onChange={(e) => setMapeo((actual) => actual.map((d, j) => (j === i ? e.target.value || null : d)))}
                  >
                    <option value="">No importar</option>
                    {analisis.destinos.map((d) => (
                      <option key={d.clave} value={d.clave} disabled={mapeo.includes(d.clave) && mapeo[i] !== d.clave}>
                        {d.etiqueta}{d.requerido ? " *" : ""}
                      </option>
                    ))}
                  </Desplegable>
                </li>
              ))}
            </ul>
            {faltan.length ? <p className="text-sm text-rel-danger">Falta relacionar: {faltan.map((d) => d.etiqueta).join(", ")}.</p> : null}
          </div>
        ) : null}

        {paso === "revision" && resultado ? (
          <div className="space-y-4">
            <p role="status" className="text-sm font-bold text-rel-dark">
              {resultado.con_error === 0
                ? `Las ${resultado.total} filas están listas para importar.`
                : `${resultado.con_error} de ${resultado.total} filas tienen errores. Corrígelas y vuelve a cargar el archivo: no se importa ninguna.`}
            </p>
            {resultado.con_error > 0 ? (
              <>
                <ul aria-label="Errores por fila" className="max-h-72 space-y-2 overflow-y-auto">
                  {resultado.errores.map((e) => (
                    <li key={e.fila} className="rounded-rel-card border border-rel-danger/40 bg-rel-danger-subtle p-3 text-sm">
                      <p className="break-words font-bold text-rel-dark">Fila {e.fila}{e.titulo ? ` · ${e.titulo}` : ""}</p>
                      {e.mensajes.map((m) => <p key={m} className="break-words text-rel-danger">{m}</p>)}
                    </li>
                  ))}
                </ul>
                <Button type="button" variant="relOutline" className="w-full sm:w-auto" onClick={descargarErrores}>
                  <Download aria-hidden="true" />Descargar errores
                </Button>
              </>
            ) : null}
          </div>
        ) : null}

        {paso === "listo" && resultado ? (
          <div className="space-y-3">
            <p role="status" className="text-sm font-bold text-rel-dark">Se crearon {resultado.creadas.length} registros.</p>
            <ul className="max-h-72 space-y-1 overflow-y-auto text-sm">
              {resultado.creadas.map((c) => <li key={c.clave} className="break-words"><span className="font-bold">{c.clave}</span> · {c.titulo}</li>)}
            </ul>
          </div>
        ) : null}

        {ocupado ? <p role="status" className="text-sm text-rel-muted">Procesando…</p> : null}
        {error ? <p role="alert" className="rounded-rel-card border border-rel-danger/40 bg-rel-danger-subtle p-3 text-sm text-rel-danger">{error}</p> : null}

        <DialogFooter className="gap-2">
          {paso === "columnas" || paso === "revision" ? (
            <Button type="button" variant="relOutline" disabled={ocupado} onClick={() => { setError(null); setPaso(paso === "revision" ? "columnas" : "archivo"); }}>Atrás</Button>
          ) : null}
          {paso === "columnas" ? (
            <Button type="button" variant="rel" disabled={ocupado || faltan.length > 0} onClick={revisar}>Revisar filas</Button>
          ) : null}
          {paso === "revision" && resultado?.con_error === 0 ? (
            <Button type="button" variant="rel" disabled={ocupado} onClick={confirmar}>Importar {resultado.total} filas</Button>
          ) : null}
          {paso === "listo" ? <Button type="button" variant="rel" onClick={alCerrar}>Cerrar</Button> : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
