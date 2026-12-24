// Maqueta del motor de vencimientos (core): qué vence, qué me toca y con cuánta anticipación.
import { useState } from "react";
import { AlarmClock, AlertTriangle, CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import { formatearDia } from "@/shared/formato/fecha";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pestanas } from "@/shared/ui/Pestanas";
import { Pill } from "@/shared/ui/Pill";
import { TablaDatos } from "@/shared/ui/TablaDatos";

type Estado = "vencido" | "por_vencer";
type Item = { id: string; fuente: string; que: string; quien: string; fecha: string; estado: Estado; ruta: string };

const ITEMS: Item[] = [
  { id: "1", fuente: "Exámenes médicos", que: "Examen periódico", quien: "Ana Rojas", fecha: "2026-12-12", estado: "vencido", ruta: "/sgsst/examenes" },
  { id: "2", fuente: "Programas", que: "Mediciones ambientales", quien: "Profesional SG-SST", fecha: "2026-12-15", estado: "vencido", ruta: "/sgsst/programas" },
  { id: "3", fuente: "Formación", que: "Trabajo en alturas", quien: "Carlos Gil", fecha: "2027-01-03", estado: "por_vencer", ruta: "/sgsst/formacion" },
  { id: "4", fuente: "Casos", que: "Investigar incidente en bodega", quien: "Jefe de bodega", fecha: "2027-01-08", estado: "por_vencer", ruta: "/sgsst/casos" },
  { id: "5", fuente: "Exámenes médicos", que: "Examen periódico", quien: "Luis Peña", fecha: "2027-01-19", estado: "por_vencer", ruta: "/sgsst/examenes" },
];
const FUENTES = ["Exámenes médicos", "Formación", "Programas", "Casos"];
const aviso = (titulo: string) => toast({ title: titulo, description: "Es una maqueta: no se guarda nada." });

type Vista = "pendientes" | "ajustes";

export default function VencimientosPage() {
  const [vista, setVista] = useState<Vista>("pendientes");
  const [filtro, setFiltro] = useState<"todos" | Estado>("todos");
  const filas = ITEMS.filter((i) => filtro === "todos" || i.estado === filtro);
  const vencidos = ITEMS.filter((i) => i.estado === "vencido").length;

  return (
    <div className="space-y-5">
      <PageHeader antetitulo="Seguimiento" titulo="Vencimientos" illustration="agenda" ambiente="esquina" descripcion="Lo que venció y lo que viene, reunido de cada módulo. Nada se copia: se consulta en vivo." />

      <div className="grid gap-3 sm:grid-cols-3">
        <IndicadorKpi etiqueta="Vencidos" valor={vencidos} contexto="Requieren acción hoy" icono={AlertTriangle} tono="atencion" />
        <IndicadorKpi etiqueta="Por vencer" valor={ITEMS.length - vencidos} contexto="Dentro de la anticipación de cada fuente" icono={AlarmClock} />
        <IndicadorKpi etiqueta="Fuentes consultadas" valor="4 de 4" contexto="Si una falla, aquí se dice cuál" icono={CircleHelp} />
      </div>

      <Pestanas<Vista> desplazable etiqueta="Vistas de vencimientos" valor={vista} alCambiar={setVista} pestanas={[{ id: "pendientes", nombre: "Pendientes", cuenta: ITEMS.length }, { id: "ajustes", nombre: "Ajustes" }]}>

      {vista === "pendientes" ? (
        <>
          <Aviso tono="info" titulo="Documentos todavía no aparece">No tiene fecha de revisión. Entrará cuando exista.</Aviso>
          <TablaDatos<Item>
            etiquetaTabla="Vencimientos"
            etiquetaElemento="vencimientos"
            vacio="No hay vencimientos en este filtro"
            escenaVacio="agenda"
            filas={filas}
            claveFila={(i) => i.id}
            alActivarFila={(i) => aviso(`Abrir ${i.ruta}`)}
            cabecera={
              <FiltroChips<"todos" | Estado> etiqueta="Filtrar por estado" valor={filtro} alCambiar={setFiltro}
                opciones={[{ valor: "todos", etiqueta: "Todos", cuenta: ITEMS.length }, { valor: "vencido", etiqueta: "Vencidos", cuenta: vencidos, tono: "peligro" }, { valor: "por_vencer", etiqueta: "Por vencer", cuenta: ITEMS.length - vencidos, tono: "atencion" }]} />
            }
            columnas={[
              { clave: "que", titulo: "Qué vence", movil: "titular", celda: (i) => <><span className="font-semibold">{i.que}</span><span className="block text-xs text-rel-muted">{i.fuente}</span></> },
              { clave: "quien", titulo: "A cargo", celda: (i) => i.quien },
              { clave: "fecha", titulo: "Fecha", celda: (i) => <span className="whitespace-nowrap">{formatearDia(i.fecha)}</span> },
              { clave: "estado", titulo: "Estado", celda: (i) => <Pill tono={i.estado === "vencido" ? "peligro" : "atencion"}>{i.estado === "vencido" ? "Vencido" : "Por vencer"}</Pill> },
            ]}
          />
        </>
      ) : (
        <Caja aire="normal">
          <p className="font-semibold">Con cuántos días de anticipación avisar, por empresa</p>
          <ul className="mt-3 space-y-3">
            {FUENTES.map((f) => (
              <li key={f} className="flex flex-wrap items-center justify-between gap-3">
                <span>{f}</span>
                <span className="flex items-center gap-3">
                  <Input type="number" min={1} max={365} defaultValue={30} aria-label={`Días de anticipación de ${f}`} className="w-24" />
                  <Switch defaultChecked aria-label={`Incluir ${f}`} />
                </span>
              </li>
            ))}
          </ul>
          <Button type="button" variant="rel" className="mt-4" onClick={() => aviso("Ajustes guardados")}>Guardar</Button>
        </Caja>
      )}
      </Pestanas>
    </div>
  );
}
