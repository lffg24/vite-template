// Maqueta del motor de acciones (core): correctivas, preventivas y de mejora, con verificación de eficacia.
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Plus, SearchCheck, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { useAnchoMenorQue } from "@/hooks/useAnchoMenorQue";
import { formatearDia } from "@/shared/formato/fecha";
import { Aviso } from "@/shared/ui/Aviso";
import { Campo } from "@/shared/ui/Campo";
import { CampoTexto } from "@/shared/ui/CampoTexto";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { OpcionesSegmentadas } from "@/shared/ui/OpcionesSegmentadas";
import { PageHeader } from "@/shared/ui/PageHeader";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { DialogoTransicion, VistaTareas, estaVencida, type ColumnaTablero, type TareaVista } from "@/shared/ui/tablero";

type Paso = "abierta" | "ejecucion" | "verificar" | "cerrada";
type Tipo = "correctiva" | "preventiva" | "mejora";
type Accion = {
  id: string; clave: string; titulo: string; tipo: Tipo; origen: string; paso: Paso;
  responsable: string; vence: string; causa?: string; bitacora: string[];
};

const HOY = new Date(2026, 11, 25);
const COLUMNAS: ColumnaTablero[] = [
  { id: "abierta", titulo: "Por iniciar", tono: "neutro", descripcion: "Definida, sin empezar." },
  { id: "ejecucion", titulo: "En ejecución", tono: "info", descripcion: "Alguien la está haciendo." },
  { id: "verificar", titulo: "Verificar eficacia", tono: "atencion", descripcion: "Hecha: falta comprobar que funcionó." },
  { id: "cerrada", titulo: "Cerrada eficaz", tono: "exito", descripcion: "Comprobada. Ya no cambia." },
];
const SIGUIENTE: Record<Exclude<Paso, "cerrada">, { paso: Paso; boton: string; pide: string }> = {
  abierta: { paso: "ejecucion", boton: "Iniciar", pide: "Qué causó el problema" },
  ejecucion: { paso: "verificar", boton: "Marcar como hecha", pide: "Qué se hizo" },
  verificar: { paso: "cerrada", boton: "Verificar eficacia", pide: "Cómo se comprobó" },
};
const TIPOS: Record<Tipo, string> = { correctiva: "Correctiva", preventiva: "Preventiva", mejora: "De mejora" };

const INICIALES: Accion[] = [
  { id: "1", clave: "AC-014", titulo: "Instalar baranda en el segundo piso de bodega", tipo: "correctiva", origen: "Inspección · Locativa general", paso: "ejecucion", responsable: "Jefe de bodega", vence: "2026-12-18", causa: "La ampliación se entregó sin protección de borde.", bitacora: ["Cotización aprobada"] },
  { id: "2", clave: "AC-015", titulo: "Capacitar en levantamiento de cargas", tipo: "preventiva", origen: "Caso · Accidente 7", paso: "abierta", responsable: "Profesional SG-SST", vence: "2027-01-15", bitacora: [] },
  { id: "3", clave: "AC-011", titulo: "Recargar y reubicar extintores", tipo: "correctiva", origen: "Inspección · Extintores", paso: "verificar", responsable: "Mantenimiento", vence: "2027-01-05", causa: "No había fecha de recarga registrada.", bitacora: ["Recarga con certificado"] },
  { id: "4", clave: "AC-009", titulo: "Señalizar rutas de evacuación", tipo: "mejora", origen: "Mapa · Estándar 5.1.1", paso: "cerrada", responsable: "Brigada", vence: "2026-11-30", causa: "Cambio de distribución.", bitacora: ["Señales instaladas", "Verificado en simulacro"] },
];

const aTarea = (a: Accion): TareaVista<Accion> => ({
  id: a.id, clave: a.clave, titulo: a.titulo, columna: a.paso, vence: a.paso === "cerrada" ? undefined : a.vence,
  etiquetas: [{ texto: TIPOS[a.tipo] }, { texto: a.origen }],
  responsables: [{ id: a.responsable, nombre: a.responsable }], origen: a,
});

export default function AccionesPage() {
  // Se mide el hueco disponible, no la ventana: cuatro columnas no caben junto al menú.
  const [refVista, angosto] = useAnchoMenorQue(860);
  const [acciones, setAcciones] = useState(INICIALES);
  const [mover, setMover] = useState<Accion | null>(null);
  const [texto, setTexto] = useState("");
  const [eficaz, setEficaz] = useState<"si" | "no" | "">("");
  const [nueva, setNueva] = useState(false);
  const [tipoNuevo, setTipoNuevo] = useState<Tipo>("correctiva");

  const abiertas = acciones.filter((a) => a.paso !== "cerrada");
  const vencidas = abiertas.filter((a) => estaVencida(a.vence, HOY)).length;
  const porVerificar = acciones.filter((a) => a.paso === "verificar").length;
  const siguiente = mover && mover.paso !== "cerrada" ? SIGUIENTE[mover.paso] : null;
  const verificando = mover?.paso === "verificar";

  const pedir = (a: Accion) => { setTexto(a.paso === "abierta" ? (a.causa ?? "") : ""); setEficaz(""); setMover(a); };
  const confirmar = () => {
    if (!mover || !siguiente) return;
    const paso: Paso = verificando && eficaz === "no" ? "ejecucion" : siguiente.paso;
    setAcciones((todas) => todas.map((a) => a.id !== mover.id ? a : {
      ...a, paso, causa: a.paso === "abierta" ? texto : a.causa,
      bitacora: [...a.bitacora, verificando && eficaz === "no" ? `No fue eficaz: ${texto}` : texto],
    }));
    setMover(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader antetitulo="Mejora continua" titulo="Acciones" illustration="sgsstPlanCorrectivo" ambiente="esquina"
        descripcion="Correctivas, preventivas y de mejora. Nada se cierra sin comprobar que funcionó." />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-3">
        <IndicadorKpi etiqueta="Vencidas" valor={vencidas} contexto="Abiertas con la fecha cumplida" icono={AlertTriangle} tono="atencion" />
        <IndicadorKpi etiqueta="Por verificar" valor={porVerificar} contexto="Hechas, sin comprobar" icono={SearchCheck} />
        <IndicadorKpi etiqueta="Abiertas" valor={abiertas.length} contexto={`de ${acciones.length} este año`} icono={Wrench} />
      </div>

      <div ref={refVista}>
      <VistaTareas<Accion>
        key={angosto ? "angosto" : "ancho"}
        vistaInicial={angosto ? "lista" : "tablero"}
        nombreElemento="acciones"
        columnas={COLUMNAS}
        tareas={acciones.map(aTarea)}
        acciones={<Button type="button" variant="rel" onClick={() => setNueva(true)}><Plus aria-hidden="true" className="h-4 w-4" />Nueva acción</Button>}
        alSolicitarMovimiento={(t, destino) => {
          const a = t.origen!;
          if (a.paso !== "cerrada" && SIGUIENTE[a.paso].paso === destino.id) pedir(a);
          else toast({ title: "Ese salto no se puede", description: "Las acciones avanzan una etapa a la vez y las cerradas no se reabren." });
        }}
        detalle={(t, abrir) => {
          const a = t.origen!;
          return {
            descripcion: a.causa ? <><strong>Causa:</strong> {a.causa}</> : "Todavía sin análisis de causa: se pide al iniciar.",
            campos: [
              { etiqueta: "Tipo", valor: TIPOS[a.tipo] }, { etiqueta: "Salió de", valor: a.origen },
              { etiqueta: "A cargo", valor: a.responsable }, { etiqueta: "Fecha límite", valor: formatearDia(a.vence) },
            ],
            actividad: a.bitacora.map((b, i) => ({ id: String(i), autor: a.responsable, texto: b, cuando: "" })),
            acciones: a.paso === "cerrada"
              ? <Aviso tono="exito" titulo="Cerrada y verificada">Queda como registro; no se edita.</Aviso>
              : <Button type="button" variant="rel" onClick={() => { abrir(null); pedir(a); }}><CheckCircle2 aria-hidden="true" className="h-4 w-4" />{SIGUIENTE[a.paso].boton}</Button>,
          };
        }}
      />

      </div>

      <DialogoTransicion
        abierto={mover !== null}
        alCerrar={() => setMover(null)}
        titulo={siguiente?.boton ?? ""}
        descripcion={mover?.titulo}
        textoConfirmar={verificando && eficaz === "no" ? "Devolver a ejecución" : "Confirmar"}
        valido={texto.trim().length >= 3 && (!verificando || eficaz !== "")}
        alConfirmar={confirmar}
      >
        {verificando ? (
          <OpcionesSegmentadas<"si" | "no"> leyenda="¿Resolvió el problema?" valor={eficaz || null} alCambiar={setEficaz}
            opciones={[{ valor: "si", etiqueta: "Sí, fue eficaz", tono: "exito" }, { valor: "no", etiqueta: "No", tono: "peligro" }]} />
        ) : null}
        <CampoTexto id="accion-nota" etiqueta={siguiente?.pide ?? ""} valor={texto} alCambiar={setTexto} maxCaracteres={500} />
      </DialogoTransicion>

      <PanelLateral abierto={nueva} alCerrar={() => setNueva(false)} antetitulo="Acción" titulo="Nueva acción"
        descripcion="Solo lo necesario para empezar; la causa se pide al iniciar."
        alEnviar={(e) => { e.preventDefault(); setNueva(false); toast({ title: "Acción creada", description: "Es una maqueta: no se guarda nada." }); }}
        acciones={<><Button type="button" variant="relOutline" onClick={() => setNueva(false)}>Cancelar</Button><Button type="submit" variant="rel">Crear</Button></>}>
        <div className="space-y-4">
          <Campo id="nueva-titulo" etiqueta="Qué hay que hacer" obligatorio><Input required /></Campo>
          <OpcionesSegmentadas<Tipo> leyenda="Tipo" valor={tipoNuevo} alCambiar={setTipoNuevo}
            opciones={[{ valor: "correctiva", etiqueta: "Correctiva" }, { valor: "preventiva", etiqueta: "Preventiva" }, { valor: "mejora", etiqueta: "De mejora" }]} />
          <Campo id="nueva-responsable" etiqueta="A cargo" obligatorio><Input required /></Campo>
          <Campo id="nueva-fecha" etiqueta="Fecha límite" obligatorio><Input type="date" required /></Campo>
        </div>
      </PanelLateral>
    </div>
  );
}
