// Importar el registro de exámenes desde Excel o CSV, en el modal de cargas masivas.
//
// Primero se ve exactamente qué va a pasar; nada se guarda hasta confirmar. Las
// personas se cruzan por cédula con los colaboradores: quien no esté cargado se
// rechaza, porque los colaboradores se cargan en su propio módulo.
import { useState } from "react";
import { CheckCircle2, Download, FileUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  analizarExamenes, aplicarExamenes, type ResultadoFila, type VistaPreviaExamenes,
} from "@/services/examenesService";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { DialogoCargaMasiva, type ColumnaCarga } from "@/shared/ui/DialogoCargaMasiva";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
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

const FORMATO = { href: "/templates/plantilla_carga_examenes_medicos.xlsx", nombre: "formato_carga_examenes_medicos.xlsx" };

const COLUMNAS: ColumnaCarga[] = [
  { nombre: "C.C.", obligatoria: true, ayuda: "Cédula del colaborador, sin puntos. Debe estar registrada en Colaboradores." },
  { nombre: "Fecha examen", obligatoria: true, ayuda: "Día/mes/año, por ejemplo 25/11/2026. No puede ser futura." },
  { nombre: "Fecha de vencimiento", ayuda: "Si la dejas vacía, se calcula con el perfil de evaluaciones del cargo." },
  { nombre: "Tipo de examen", ayuda: "Ingreso, Periódico o Egreso; puedes añadir el énfasis (osteomuscular, audiometría…)." },
  { nombre: "Restricciones", ayuda: "Solo el concepto: Apto, Apto con restricciones, Apto con recomendaciones o No apto. Nunca diagnósticos." },
  { nombre: "Se enviaron las recomendaciones", ayuda: "SI o NO." },
  { nombre: "IPS", ayuda: "Quién hizo el examen." },
];

export function PestanaImportar({ alImportado }: { alImportado: () => void }) {
  const [abierto, setAbierto] = useState(false);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState<VistaPreviaExamenes | null>(null);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [hecho, setHecho] = useState<{ creadas: number; omitidas: number } | null>(null);

  const cerrar = () => {
    setAbierto(false);
    setArchivo(null);
    setPrevia(null);
    setError("");
  };

  const elegir = async (f: File) => {
    setPrevia(null);
    setError("");
    setArchivo(f);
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
      cerrar();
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
      {hecho ? (
        <Aviso tono="exito" titulo="Importación terminada">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 aria-hidden="true" className="size-4" />
            Se registraron {hecho.creadas} evaluaciones{hecho.omitidas ? ` y se omitieron ${hecho.omitidas} que ya estaban o tenían errores` : ""}.
          </span>
        </Aviso>
      ) : null}

      <Caja>
        <EstadoVacio
          escena="sgsstExamenesMedicos"
          titulo="Carga el registro de exámenes de una sola vez"
          descripcion="Descarga el formato, diligéncialo con la cédula y la fecha de cada examen y súbelo. Antes de guardar verás qué va a pasar con cada fila."
          accion={
            <div className="flex flex-wrap justify-center gap-3">
              <Button type="button" variant="rel" onClick={() => { setHecho(null); setAbierto(true); }}>
                <FileUp aria-hidden="true" />
                Cargar archivo
              </Button>
              <Button asChild variant="outline">
                <a href={FORMATO.href} download={FORMATO.nombre}>
                  <Download aria-hidden="true" />
                  Descargar formato
                </a>
              </Button>
            </div>
          }
        />
      </Caja>

      <DialogoCargaMasiva
        abierto={abierto}
        alCerrar={cerrar}
        antetitulo="Evaluaciones médicas"
        titulo="Cargar exámenes desde Excel"
        descripcion="Primero verás exactamente qué va a pasar. Nada se guarda hasta que lo confirmes."
        escena="sgsstExamenesMedicos"
        plantilla={FORMATO}
        columnas={COLUMNAS}
        limites="Hasta 1.000 filas y 5 MB"
        alElegir={elegir}
        trabajando={ocupado && !previa}
        error={error}
        archivoElegido={archivo?.name ?? null}
        acciones={
          <Button type="button" variant="rel" disabled={ocupado || !r || r.CREA === 0} onClick={() => void aplicar()}>
            {r ? `Importar ${r.CREA} evaluaciones` : "Importar"}
          </Button>
        }
      >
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
                Regístralas primero en Colaboradores y vuelve a subir este archivo: las que ya están registradas no se duplican. Cédulas: {previa.cedulas_sin_colaborador.slice(0, 15).join(", ")}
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
            <p className="text-sm text-rel-muted">Se guardan todas o ninguna de las que se crearán. Lo demás se omite y puedes corregirlo en el archivo.</p>
          </>
        ) : null}
      </DialogoCargaMasiva>
    </div>
  );
}
