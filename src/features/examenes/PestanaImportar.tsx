// Importar el registro de exámenes desde Excel o CSV.
//
// Primero se ve exactamente qué va a pasar; nada se guarda hasta confirmar. Las
// personas se cruzan por cédula con los colaboradores: quien no esté cargado se
// rechaza, porque los colaboradores se cargan en su propio módulo.
import { useState } from "react";
import { CheckCircle2, FileSpreadsheet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  analizarExamenes, aplicarExamenes, type ResultadoFila, type VistaPreviaExamenes,
} from "@/services/examenesService";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { Pill } from "@/shared/ui/Pill";
import { TablaDatos } from "@/shared/ui/TablaDatos";

import { fechaCorta } from "./formato";

const RESULTADO: Record<ResultadoFila, { texto: string; tono: "exito" | "neutro" | "atencion" | "peligro" }> = {
  CREA: { texto: "Se creará", tono: "exito" },
  EXISTE: { texto: "Ya estaba", tono: "neutro" },
  SIN_COLABORADOR: { texto: "No es colaborador", tono: "atencion" },
  RECHAZADA: { texto: "Con error", tono: "peligro" },
  DUPLICADA: { texto: "Repetida", tono: "atencion" },
};

export function PestanaImportar({ alImportado }: { alImportado: () => void }) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState<VistaPreviaExamenes | null>(null);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [hecho, setHecho] = useState<{ creadas: number; omitidas: number } | null>(null);

  const elegir = async (f: File | undefined) => {
    setHecho(null);
    setPrevia(null);
    setError("");
    setArchivo(f ?? null);
    if (!f) return;
    setOcupado(true);
    try {
      setPrevia(await analizarExamenes(f));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  const aplicar = async () => {
    if (!archivo) return;
    setOcupado(true);
    setError("");
    try {
      setHecho(await aplicarExamenes(archivo));
      setPrevia(null);
      setArchivo(null);
      alImportado();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  const r = previa?.resumen;
  return (
    <div className="space-y-4">
      <Caja>
        <div className="flex items-start gap-3">
          <FileSpreadsheet aria-hidden="true" className="mt-1 size-5 shrink-0 text-rel-primary" />
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <h3 className="text-base font-semibold text-rel-dark">Cargar un registro de exámenes</h3>
              <p className="text-sm text-rel-muted">
                Excel (.xlsx) o CSV, hasta 5 MB y 1.000 filas. Necesita las columnas «C.C.» y «Fecha examen»; se reconocen también «Fecha de vencimiento», «Restricciones», «Tipo de examen» y «Se enviaron las recomendaciones». El título y los encabezados en dos filas no estorban.
              </p>
            </div>
            <label htmlFor="examenes-archivo" className="block text-sm font-medium text-rel-dark">Archivo</label>
            <Input
              id="examenes-archivo"
              type="file"
              accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(e) => void elegir(e.target.files?.[0])}
            />
          </div>
        </div>
      </Caja>

      {ocupado && !previa ? <p role="status" className="text-sm text-rel-muted">Leyendo el archivo…</p> : null}
      {error ? <Aviso tono="peligro">{error}</Aviso> : null}
      {hecho ? (
        <Aviso tono="exito" titulo="Importación terminada">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 aria-hidden="true" className="size-4" />
            Se registraron {hecho.creadas} evaluaciones{hecho.omitidas ? ` y se omitieron ${hecho.omitidas} que ya estaban o tenían errores` : ""}.
          </span>
        </Aviso>
      ) : null}

      {previa && r ? (
        <>
          <section aria-label="Resultado del análisis" className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {(Object.keys(RESULTADO) as ResultadoFila[]).map((k) => (
              <Caja key={k} papel="fila">
                <p className="text-2xl font-bold tabular-nums text-rel-dark">{r[k]}</p>
                <p className="text-xs text-rel-muted">{RESULTADO[k].texto}</p>
              </Caja>
            ))}
          </section>

          {previa.cedulas_sin_colaborador.length ? (
            <Aviso tono="atencion" titulo={previa.cedulas_sin_colaborador.length === 1 ? "1 cédula no está en Colaboradores" : `${previa.cedulas_sin_colaborador.length} cédulas no están en Colaboradores`}>
              Cárgalas primero en el módulo de Colaboradores (carga masiva) y vuelve a subir este archivo: las que ya están registradas no se duplican. Cédulas: {previa.cedulas_sin_colaborador.slice(0, 15).join(", ")}
              {previa.cedulas_sin_colaborador.length > 15 ? "…" : ""}
            </Aviso>
          ) : null}

          <TablaDatos
            etiquetaTabla="Filas del archivo"
            etiquetaElemento="filas"
            filas={previa.filas}
            claveFila={(f) => String(f.fila)}
            tamanoPaginaInicial={10}
            cabecera={previa.truncada ? <p className="text-sm text-rel-muted">Se muestran las primeras 200 filas, las que necesitan atención primero.</p> : undefined}
            columnas={[
              { clave: "fila", titulo: "Fila", celda: (f) => f.fila },
              { clave: "cedula", titulo: "Cédula", movil: "titular", celda: (f) => f.cedula },
              { clave: "colaborador", titulo: "Colaborador", celda: (f) => f.colaborador ?? "—" },
              { clave: "fecha", titulo: "Fecha del examen", celda: (f) => fechaCorta(f.fecha_examen) },
              {
                clave: "resultado", titulo: "Resultado",
                celda: (f) => (
                  <>
                    <Pill tono={RESULTADO[f.resultado].tono}>{RESULTADO[f.resultado].texto}</Pill>
                    {f.error ? <p className="mt-1 text-xs text-rel-muted">{f.error}</p> : null}
                  </>
                ),
              },
            ]}
          />

          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="rel" disabled={ocupado || r.CREA === 0} onClick={() => void aplicar()}>
              Importar {r.CREA} evaluaciones
            </Button>
            <p className="text-sm text-rel-muted">Se guardan todas o ninguna. Lo demás se omite y puedes corregirlo en el archivo.</p>
          </div>
        </>
      ) : null}
    </div>
  );
}
