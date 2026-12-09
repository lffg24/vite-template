// Plan de trabajo: el mismo trabajo visto como cronograma o como acciones.
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlarmClock, CheckCircle2, ListChecks, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { Aviso } from "@/shared/ui/Aviso";
import { CronogramaAnual, type FilaCronograma } from "@/shared/ui/CronogramaAnual";
import { Desplegable } from "@/shared/ui/Desplegable";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { ListaEvidencias } from "@/shared/ui/ListaEvidencias";
import { PageHeader } from "@/shared/ui/PageHeader";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { Pestanas } from "@/shared/ui/Pestanas";
import { BarraProgreso } from "@/shared/ui/Progreso";
import { VistaTareas, type ColumnaTablero, type TareaVista } from "@/shared/ui/tablero";

type Actividad = FilaCronograma & { responsable: string; estandar: string };

const ACTIVIDADES: Actividad[] = [
  { id: "a1", titulo: "Inducción y reinducción", responsable: "Talento humano", estandar: "1.2.2", meses: { 0: "hecha", 6: "hecha" } },
  { id: "a2", titulo: "Reunión mensual del COPASST", responsable: "COPASST", estandar: "1.1.6", meses: { 0: "hecha", 1: "hecha", 2: "hecha", 3: "hecha", 4: "hecha", 5: "hecha", 6: "hecha", 7: "hecha", 8: "hecha", 9: "hecha", 10: "atrasada", 11: "programada" } },
  { id: "a3", titulo: "Actualizar la matriz de peligros", responsable: "Profesional SG-SST", estandar: "4.1.2", meses: { 2: "hecha", 11: "programada" } },
  { id: "a4", titulo: "Mediciones ambientales", responsable: "Profesional SG-SST", estandar: "4.1.4", meses: { 8: "atrasada" } },
  { id: "a5", titulo: "Inspecciones de seguridad", responsable: "COPASST", estandar: "4.2.4", meses: { 2: "hecha", 5: "hecha", 8: "hecha", 11: "programada" } },
  { id: "a6", titulo: "Simulacro de evacuación", responsable: "Brigada", estandar: "5.1.1", meses: { 9: "hecha" } },
  { id: "a7", titulo: "Auditoría anual", responsable: "Auditor interno", estandar: "6.1.2", meses: { 10: "atrasada" } },
  { id: "a8", titulo: "Revisión por la alta dirección", responsable: "Representante legal", estandar: "6.1.3", meses: { 11: "programada" } },
];

const COLUMNAS: ColumnaTablero[] = [
  { id: "por_hacer", titulo: "Por hacer", tono: "neutro" },
  { id: "en_curso", titulo: "En curso", tono: "info" },
  { id: "verificar", titulo: "Por verificar", tono: "atencion", descripcion: "Verifica alguien distinto de quien ejecutó" },
  { id: "cerrada", titulo: "Cerrada", tono: "exito" },
];

const ACCIONES: TareaVista[] = [
  { id: "t1", clave: "AC-01", titulo: "Convocar elección del COPASST", columna: "en_curso", prioridad: "critica", vence: "2026-12-03", responsables: [{ id: "p1", nombre: "Talento Humano" }], etiquetas: [{ texto: "1.1.6", tono: "marca" }] },
  { id: "t2", clave: "AC-02", titulo: "Contratar mediciones de ruido", columna: "por_hacer", prioridad: "alta", vence: "2026-12-18", responsables: [{ id: "p2", nombre: "Profesional Sst" }], etiquetas: [{ texto: "4.1.4", tono: "marca" }], adjuntos: 1 },
  { id: "t3", clave: "AC-03", titulo: "Reponer extintores de la planta", columna: "verificar", prioridad: "alta", vence: "2026-12-12", responsables: [{ id: "p3", nombre: "Brigada Uno" }], etiquetas: [{ texto: "Inspección", tono: "info" }], adjuntos: 3 },
  { id: "t4", clave: "AC-04", titulo: "Divulgar la política firmada", columna: "cerrada", prioridad: "media", responsables: [{ id: "p2", nombre: "Profesional Sst" }], etiquetas: [{ texto: "2.1.1", tono: "marca" }] },
  { id: "t5", clave: "AC-05", titulo: "Investigar casi accidente en bodega", columna: "por_hacer", prioridad: "media", vence: "2027-01-08", responsables: [{ id: "p4", nombre: "Jefe Bodega" }], etiquetas: [{ texto: "Evento", tono: "atencion" }] },
];

type Vista = "cronograma" | "acciones";
const aviso = (titulo: string) => toast({ title: titulo, description: "Es una maqueta: no se guarda nada." });

export default function PlanTrabajoSgsstPage() {
  const [parametros, setParametros] = useSearchParams();
  const vista = (parametros.get("vista") === "acciones" ? "acciones" : "cronograma") as Vista;
  const [responsable, setResponsable] = useState("todos");
  const [abierta, setAbierta] = useState<Actividad | null>(null);
  const [acciones, setAcciones] = useState(ACCIONES);

  const responsables = [...new Set(ACTIVIDADES.map((a) => a.responsable))];
  const filas = ACTIVIDADES.filter((a) => responsable === "todos" || a.responsable === responsable).map((a) => ({
    ...a,
    detalle: `${a.responsable} · estándar ${a.estandar}`,
  }));
  const marcas = ACTIVIDADES.flatMap((a) => Object.values(a.meses));
  const hechas = marcas.filter((m) => m === "hecha").length;
  const atrasadas = marcas.filter((m) => m === "atrasada").length;

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo="Plan anual 2026"
        titulo="Plan de trabajo"
        descripcion="Actividades por mes y las acciones que salen de hallazgos, eventos y la autoevaluación."
        accion={
          <Button type="button" variant="rel" onClick={() => aviso("Nueva actividad")}>
            <Plus aria-hidden="true" />
            Nueva actividad
          </Button>
        }
      />

      <Aviso tono="atencion" titulo="El plan 2027 está en borrador" acciones={<Button type="button" variant="relOutline" onClick={() => aviso("Solicitar firma")}>Pedir firma</Button>}>
        Falta la aprobación del representante legal. La norma pide formularlo en diciembre.
      </Aviso>

      <div className="grid gap-4 sm:grid-cols-3">
        <IndicadorKpi etiqueta="Cumplimiento del plan" valor={`${Math.round((hechas / marcas.length) * 100)} %`} contexto={`${hechas} de ${marcas.length} ejecuciones`} icono={CheckCircle2} tono="exito" visual={<BarraProgreso valor={hechas / marcas.length} etiqueta="Cumplimiento del plan" />} />
        <IndicadorKpi etiqueta="Ejecuciones atrasadas" valor={atrasadas} contexto="según el cronograma" icono={AlarmClock} tono="peligro" />
        <IndicadorKpi etiqueta="Acciones abiertas" valor={acciones.filter((a) => a.columna !== "cerrada").length} contexto={`de ${acciones.length}`} icono={ListChecks} tono="info" />
      </div>

      <Pestanas<Vista>
        etiqueta="Vista del plan"
        valor={vista}
        alCambiar={(v) => setParametros(v === "acciones" ? { vista: v } : {}, { replace: true })}
        pestanas={[
          { id: "cronograma", nombre: "Cronograma", cuenta: ACTIVIDADES.length },
          { id: "acciones", nombre: "Acciones", cuenta: acciones.length },
        ]}
      >
        <div className="space-y-4 pt-4">
          {vista === "cronograma" ? (
            <>
              <Desplegable aria-label="Filtrar por responsable" value={responsable} onChange={(e) => setResponsable(e.target.value)} className="w-full sm:w-64">
                <option value="todos">Todos los responsables</option>
                {responsables.map((r) => <option key={r} value={r}>{r}</option>)}
              </Desplegable>
              <CronogramaAnual etiqueta="Cronograma del plan anual 2026" filas={filas} mesActual={11} alAbrir={(id) => setAbierta(ACTIVIDADES.find((a) => a.id === id) ?? null)} />
            </>
          ) : (
            <VistaTareas
              columnas={COLUMNAS}
              tareas={acciones}
              nombreElemento="acciones"
              claveMemoria="abril360.maqueta-sgsst.acciones"
              alSolicitarMovimiento={(tarea, destino) => {
                if (destino.id === "cerrada" && tarea.columna !== "verificar") {
                  toast({ title: "Primero se verifica", description: "Una acción no se cierra sin comprobar que sirvió." });
                  return;
                }
                setAcciones((previas) => previas.map((a) => (a.id === tarea.id ? { ...a, columna: destino.id } : a)));
              }}
              detalle={(tarea) => ({
                descripcion: "Origen, causa, evidencia y verificación de eficacia de la acción.",
                campos: [
                  { etiqueta: "Origen", valor: tarea.etiquetas?.[0]?.texto ?? "Sin origen" },
                  { etiqueta: "Responsable", valor: tarea.responsables?.[0]?.nombre ?? "Sin asignar" },
                ],
                actividad: [{ id: "h1", autor: "Sistema", texto: "creó la acción desde la autoevaluación", cuando: "2 dic" }],
              })}
            />
          )}
        </div>
      </Pestanas>

      <PanelLateral
        abierto={abierta !== null}
        alCerrar={() => setAbierta(null)}
        antetitulo={abierta ? `Estándar ${abierta.estandar}` : undefined}
        titulo={abierta?.titulo ?? "Actividad"}
        descripcion={abierta ? `Responsable: ${abierta.responsable}` : undefined}
        acciones={<Button type="button" variant="rel" onClick={() => aviso("Ejecución registrada")}>Registrar ejecución</Button>}
      >
        <ListaEvidencias
          evidencias={[
            { id: "acta", nombre: "Acta o registro de la ejecución", estado: "falta" },
            { id: "asistencia", nombre: "Lista de asistencia", estado: "vigente", detalle: "Tomada del módulo de Capacitación" },
          ]}
          alAdjuntar={() => aviso("Adjuntar soporte")}
          alVer={() => aviso("Abrir soporte")}
        />
      </PanelLateral>
    </div>
  );
}
