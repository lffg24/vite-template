// Maqueta del motor de indicadores (core): ficha técnica, meta, serie y cierre del periodo. Cifras de ejemplo.
import { useState } from "react";
import { AlertTriangle, CheckCircle2, CircleHelp, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { Aviso } from "@/shared/ui/Aviso";
import { CampoTexto } from "@/shared/ui/CampoTexto";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { PageHeader } from "@/shared/ui/PageHeader";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { LineaTemporal, TarjetaIndicador } from "@/shared/ui/reporte";

type Estado = "cumple" | "fuera" | "sin_dato";
type Indicador = {
  id: string; nombre: string; grupo: "Resultado" | "Proceso"; formula: string; fuente: string;
  origen: "Calculado" | "Declarado"; periodo: "Mensual" | "Anual"; unidad: string;
  meta: number; mejor: "menos" | "mas"; serie: (number | null)[];
};

const MESES = ["jul", "ago", "sep", "oct", "nov", "dic"];
const es = (v: number) => v.toLocaleString("es-CO", { maximumFractionDigits: 2 });
const INDICADORES: Indicador[] = [
  { id: "freq", nombre: "Frecuencia de accidentalidad", grupo: "Resultado", formula: "Accidentes del mes ÷ trabajadores del mes × 100", fuente: "Casos y número de trabajadores", origen: "Calculado", periodo: "Mensual", unidad: "", meta: 1, mejor: "menos", serie: [2.1, 0, 1.4, 0, 1.3, 0.7] },
  { id: "sev", nombre: "Severidad de accidentalidad", grupo: "Resultado", formula: "Días de incapacidad y cargados del mes ÷ trabajadores del mes × 100", fuente: "Casos y número de trabajadores", origen: "Calculado", periodo: "Mensual", unidad: "", meta: 5, mejor: "menos", serie: [8.4, 0, 3.5, 0, 9.1, 6.3] },
  { id: "aus", nombre: "Ausentismo por causa médica", grupo: "Resultado", formula: "Días de ausencia por incapacidad ÷ días de trabajo programados × 100", fuente: "Se digita al cerrar el mes", origen: "Declarado", periodo: "Mensual", unidad: "%", meta: 3, mejor: "menos", serie: [2.4, 2.9, 2.2, 1.8, 2.0, null] },
  { id: "plan", nombre: "Cumplimiento del plan de trabajo", grupo: "Proceso", formula: "Actividades ejecutadas ÷ programadas × 100", fuente: "Programas y cronogramas", origen: "Calculado", periodo: "Mensual", unidad: "%", meta: 90, mejor: "mas", serie: [78, 82, 85, 91, 88, 93] },
];

const ultimo = (i: Indicador) => i.serie[i.serie.length - 1];
const estadoDe = (i: Indicador): Estado => {
  const v = ultimo(i);
  if (v === null) return "sin_dato";
  return (i.mejor === "menos" ? v <= i.meta : v >= i.meta) ? "cumple" : "fuera";
};
const ROTULO = { cumple: { tono: "exito", texto: "En meta" }, fuera: { tono: "peligro", texto: "Fuera de meta" }, sin_dato: { tono: "atencion", texto: "Falta el dato" } } as const;
const cifra = (i: Indicador, v: number | null) => (v === null ? "—" : `${es(v)}${i.unidad}`);

export default function IndicadoresPage() {
  const [filtro, setFiltro] = useState<"todos" | Estado>("todos");
  const [abiertoId, setAbiertoId] = useState<string | null>(null);
  const [analisis, setAnalisis] = useState("");
  const abierto = INDICADORES.find((i) => i.id === abiertoId) ?? null;
  const cuenta = (e: Estado) => INDICADORES.filter((i) => estadoDe(i) === e).length;
  const visibles = INDICADORES.filter((i) => filtro === "todos" || estadoDe(i) === filtro);

  return (
    <div className="space-y-5">
      <PageHeader antetitulo="Verificar" titulo="Indicadores" illustration="sgsstIndicadores" ambiente="esquina"
        descripcion="Cada cifra con su ficha, su meta y de dónde sale. El periodo cerrado queda sellado." />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-3">
        <IndicadorKpi etiqueta="Fuera de meta" valor={cuenta("fuera")} contexto="Diciembre" icono={AlertTriangle} tono="atencion" />
        <IndicadorKpi etiqueta="En meta" valor={cuenta("cumple")} contexto={`de ${INDICADORES.length} indicadores`} icono={CheckCircle2} />
        <IndicadorKpi etiqueta="Falta el dato" valor={cuenta("sin_dato")} contexto="Sin dato no es cero" icono={CircleHelp} />
      </div>

      <FiltroChips<"todos" | Estado> etiqueta="Filtrar por estado" valor={filtro} alCambiar={setFiltro}
        opciones={[{ valor: "todos", etiqueta: "Todos", cuenta: INDICADORES.length }, { valor: "fuera", etiqueta: "Fuera de meta", cuenta: cuenta("fuera"), tono: "peligro" }, { valor: "sin_dato", etiqueta: "Falta el dato", cuenta: cuenta("sin_dato"), tono: "atencion" }]} />

      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-3">
        {visibles.map((i) => (
          <li key={i.id}>
            <TarjetaIndicador nombre={i.nombre} estado={ROTULO[estadoDe(i)]} valor={cifra(i, ultimo(i))}
              referencia={`meta ${i.mejor === "menos" ? "máx." : "mín."} ${cifra(i, i.meta)}`}
              serie={i.serie} meta={i.meta} etiquetaSerie={`${i.nombre}, julio a diciembre`} formatear={es}
              pie={`${i.grupo} · ${i.origen} · ${i.periodo}`} alAbrir={() => { setAnalisis(""); setAbiertoId(i.id); }} />
          </li>
        ))}
      </ul>

      <PanelLateral abierto={abierto !== null} alCerrar={() => setAbiertoId(null)} antetitulo="Ficha del indicador" titulo={abierto?.nombre ?? ""} ancho="lg"
        acciones={abierto ? <Button type="button" variant="rel" disabled={ultimo(abierto) === null || analisis.trim().length < 3}
          onClick={() => { setAbiertoId(null); toast({ title: "Diciembre cerrado", description: "Es una maqueta: no se guarda nada." }); }}>
          <Lock aria-hidden="true" className="h-4 w-4" />Cerrar diciembre</Button> : null}>
        {abierto ? (
          <div className="space-y-5">
            <LineaTemporal sinMuestra etiqueta={`Serie de ${abierto.nombre}`} dominio={[0, Math.max(abierto.meta, ...abierto.serie.map((v) => v ?? 0)) * 1.15]}
              marcas={[0, abierto.meta]} formatear={es} puntos={abierto.serie.map((v, n) => ({ clave: MESES[n], etiqueta: MESES[n], valor: v, n: v === null ? 0 : 1 }))} />
            <dl className="grid gap-3 sm:grid-cols-2">
              {[["Cómo se calcula", abierto.formula], ["De dónde sale", abierto.fuente], ["Meta", `${abierto.mejor === "menos" ? "Máximo" : "Mínimo"} ${cifra(abierto, abierto.meta)}`], ["Quién responde", "Profesional SG-SST"], ["Quién la recibe", "Gerencia y COPASST"], ["Cada cuánto", abierto.periodo]].map(([t, v]) => (
                <div key={t}><dt className="text-xs font-semibold text-rel-muted">{t}</dt><dd className="text-sm text-rel-dark">{v}</dd></div>
              ))}
            </dl>
            {estadoDe(abierto) === "fuera" ? (
              <Aviso tono="atencion" titulo="Fuera de meta">
                Puedes abrir una acción desde aquí; no se crea sola.
                <Button type="button" variant="relOutline" className="mt-2 block" onClick={() => toast({ title: "Abrir acción", description: "Quedaría enlazada a este indicador." })}>Abrir acción</Button>
              </Aviso>
            ) : null}
            {estadoDe(abierto) === "sin_dato" ? <Aviso tono="info" titulo="Falta el dato de diciembre">Sin él no se puede cerrar el mes.</Aviso> : (
              <CampoTexto id="analisis" etiqueta="Análisis del mes" valor={analisis} alCambiar={setAnalisis} maxCaracteres={800} ayuda="Qué explica la cifra. Queda junto al periodo sellado." />
            )}
          </div>
        ) : null}
      </PanelLateral>
    </div>
  );
}
