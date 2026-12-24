// Maqueta del motor de inspecciones (core): lista, ejecución en el celular y plantillas.
import { useState } from "react";
import { AlertTriangle, Check, CheckCircle2, ClipboardList, Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { formatearDia } from "@/shared/formato/fecha";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { OpcionesSegmentadas } from "@/shared/ui/OpcionesSegmentadas";
import { PageHeader } from "@/shared/ui/PageHeader";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { Pestanas } from "@/shared/ui/Pestanas";
import { Pill } from "@/shared/ui/Pill";
import { BarraProgreso } from "@/shared/ui/Progreso";
import { TablaDatos } from "@/shared/ui/TablaDatos";

type Respuesta = "sin" | "cumple" | "no" | "na";
type Inspeccion = { id: string; plantilla: string; lugar: string; fecha: string; estado: "Borrador" | "Enviada" | "Validada"; cumplimiento: number | null; hallazgos: number };
type Plantilla = { id: string; nombre: string; origen: "Plataforma" | "Empresa"; version: number; preguntas: number; numeral: string };

const INSPECCIONES: Inspeccion[] = [
  { id: "i1", plantilla: "Locativa general", lugar: "Planta principal", fecha: "2026-12-18", estado: "Validada", cumplimiento: 92, hallazgos: 2 },
  { id: "i2", plantilla: "Extintores y botiquín", lugar: "Bodega", fecha: "2026-12-20", estado: "Enviada", cumplimiento: 75, hallazgos: 3 },
  { id: "i3", plantilla: "Agua y saneamiento", lugar: "Oficina administrativa", fecha: "2026-12-23", estado: "Borrador", cumplimiento: null, hallazgos: 0 },
];
const PLANTILLAS: Plantilla[] = [
  { id: "p1", nombre: "Locativa general", origen: "Plataforma", version: 1, preguntas: 14, numeral: "4.2.4" },
  { id: "p2", nombre: "Extintores y botiquín", origen: "Plataforma", version: 1, preguntas: 9, numeral: "4.2.4" },
  { id: "p3", nombre: "Agua y saneamiento", origen: "Plataforma", version: 1, preguntas: 8, numeral: "3.1.8" },
  { id: "p4", nombre: "Residuos (bodega)", origen: "Empresa", version: 3, preguntas: 11, numeral: "3.1.9" },
];
const PREGUNTAS = [
  "Los pasillos y salidas están despejados",
  "Los extintores están en su sitio y cargados",
  "La señalización de evacuación es visible",
  "El botiquín está completo",
  "Los cables y tomas están en buen estado",
];
const aviso = (titulo: string) => toast({ title: titulo, description: "Es una maqueta: no se guarda nada." });

type Vista = "inspecciones" | "plantillas";

export default function InspeccionesPage() {
  const [vista, setVista] = useState<Vista>("inspecciones");
  const [ejecutando, setEjecutando] = useState(false);
  const [respuestas, setRespuestas] = useState<Respuesta[]>(PREGUNTAS.map(() => "sin"));
  const [notas, setNotas] = useState<Record<number, string>>({});

  const respondidas = respuestas.filter((r) => r !== "sin").length;
  const base = respuestas.filter((r) => r === "cumple" || r === "no").length;
  const cumplidas = respuestas.filter((r) => r === "cumple").length;
  const sinNota = respuestas.some((r, i) => r === "no" && !notas[i]?.trim());
  const listo = respondidas === PREGUNTAS.length && !sinNota;

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo="Operación"
        titulo="Inspecciones"
        illustration="sgsstCheck"
        ambiente="esquina"
        descripcion="Listas de chequeo por lugar. Cada «No cumple» queda como hallazgo y puede abrir un caso."
        accion={
          <Button type="button" variant="rel" onClick={() => setEjecutando(true)}>
            <Plus aria-hidden="true" />
            Nueva inspección
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <IndicadorKpi etiqueta="Cumplimiento del trimestre" valor="84 %" contexto="n = 2 inspecciones enviadas" icono={CheckCircle2} />
        <IndicadorKpi etiqueta="Hallazgos abiertos" valor="5" contexto="3 sin caso de seguimiento" icono={AlertTriangle} tono="atencion" />
        <IndicadorKpi etiqueta="Borradores" valor="1" contexto="No cuentan en las cifras" icono={ClipboardList} />
      </div>

      <Pestanas<Vista> desplazable
        etiqueta="Vistas de inspecciones"
        valor={vista}
        alCambiar={setVista}
        pestanas={[
          { id: "inspecciones", nombre: "Inspecciones", cuenta: INSPECCIONES.length },
          { id: "plantillas", nombre: "Plantillas", cuenta: PLANTILLAS.length },
        ]}
      >
      {vista === "inspecciones" ? (
        <TablaDatos<Inspeccion>
          etiquetaTabla="Inspecciones"
          etiquetaElemento="inspecciones"
          vacio="Todavía no hay inspecciones"
          escenaVacio="sgsstCheck"
          filas={INSPECCIONES}
          claveFila={(i) => i.id}
          alActivarFila={() => setEjecutando(true)}
          columnas={[
            { clave: "plantilla", titulo: "Inspección", movil: "titular", celda: (i) => <><span className="font-semibold">{i.plantilla}</span><span className="block text-xs text-rel-muted">{i.lugar}</span></> },
            { clave: "fecha", titulo: "Fecha", celda: (i) => <span className="whitespace-nowrap">{formatearDia(i.fecha)}</span> },
            { clave: "cumplimiento", titulo: "Cumplimiento", celda: (i) => (i.cumplimiento === null ? "Sin dato" : `${i.cumplimiento} %`) },
            { clave: "hallazgos", titulo: "Hallazgos", alineacion: "derecha", celda: (i) => i.hallazgos },
            { clave: "estado", titulo: "Estado", celda: (i) => <Pill tono={i.estado === "Validada" ? "exito" : i.estado === "Enviada" ? "info" : "neutro"}>{i.estado}</Pill> },
          ]}
        />
      ) : (
        <TablaDatos<Plantilla>
          etiquetaTabla="Plantillas"
          etiquetaElemento="plantillas"
          vacio="Todavía no hay plantillas"
          escenaVacio="checklist"
          filas={PLANTILLAS}
          claveFila={(p) => p.id}
          columnas={[
            { clave: "nombre", titulo: "Plantilla", movil: "titular", celda: (p) => <><span className="font-semibold">{p.nombre}</span><span className="block text-xs text-rel-muted">Estándar {p.numeral} · {p.preguntas} preguntas</span></> },
            { clave: "origen", titulo: "Origen", celda: (p) => <Pill tono={p.origen === "Empresa" ? "marca" : "neutro"}>{p.origen}</Pill> },
            { clave: "version", titulo: "Versión", alineacion: "derecha", celda: (p) => p.version },
            { clave: "acciones", titulo: "", soloAcciones: true, celda: (p) => <Button type="button" variant="relOutline" onClick={() => aviso(p.origen === "Plataforma" ? "Copiar para adaptar" : "Nueva versión")}>{p.origen === "Plataforma" ? "Copiar para adaptar" : "Nueva versión"}</Button> },
          ]}
        />
      )}
      </Pestanas>

      <PanelLateral
        abierto={ejecutando}
        alCerrar={() => setEjecutando(false)}
        antetitulo="Planta principal · hoy"
        titulo="Locativa general"
        descripcion="Responde cada punto. Puedes guardar y seguir después."
        acciones={
          <>
            <Button type="button" variant="relOutline" onClick={() => aviso("Borrador guardado")}>Guardar borrador</Button>
            <Button type="button" variant="rel" disabled={!listo} onClick={() => aviso("Inspección enviada")}>Enviar</Button>
          </>
        }
      >
        <div className="space-y-4">
          <BarraProgreso valor={Math.round((respondidas / PREGUNTAS.length) * 100)} etiqueta={`${respondidas} de ${PREGUNTAS.length} respondidas`} mostrarPorcentaje />
          <p className="text-sm text-rel-muted">Cumplimiento hasta ahora: <strong>{base === 0 ? "sin dato" : `${Math.round((cumplidas / base) * 100)} %`}</strong> («No aplica» no cuenta)</p>
          {PREGUNTAS.map((texto, i) => (
            <Caja key={texto} aire="ajustado">
              <OpcionesSegmentadas<Respuesta>
                leyenda={`${i + 1}. ${texto}`}
                valor={respuestas[i]}
                alCambiar={(v) => setRespuestas((r) => r.map((x, j) => (j === i ? v : x)))}
                opciones={[{ valor: "cumple", etiqueta: "Cumple", tono: "exito", icono: Check }, { valor: "no", etiqueta: "No cumple", tono: "peligro", icono: X }, { valor: "na", etiqueta: "No aplica", tono: "neutro", icono: Minus }]}
              />
              {respuestas[i] === "no" ? (
                <div className="mt-3 space-y-2">
                  <Textarea aria-label={`Observación del hallazgo ${i + 1}`} placeholder="Qué encontraste (obligatorio)" value={notas[i] ?? ""} onChange={(e) => setNotas((n) => ({ ...n, [i]: e.target.value }))} />
                  <Button type="button" variant="relOutline" onClick={() => aviso("Caso abierto")}>Abrir caso de seguimiento</Button>
                </div>
              ) : null}
            </Caja>
          ))}
          {!listo ? <Aviso tono="info" titulo="Para enviar">Faltan respuestas o la observación de algún «No cumple».</Aviso> : null}
        </div>
      </PanelLateral>
    </div>
  );
}
