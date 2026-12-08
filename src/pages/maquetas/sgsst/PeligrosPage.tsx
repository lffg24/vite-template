// Matriz de peligros y controles. Maqueta: datos de ejemplo, nada se guarda.
// Las escalas son un ejemplo de 5×5; la metodología real la elige y la valida el
// profesional, y debe quedar parametrizada.
import { useState } from "react";
import { Download, FileSpreadsheet, Plus, ShieldAlert, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { Campo } from "@/shared/ui/Campo";
import { Desplegable } from "@/shared/ui/Desplegable";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { MapaCalor, type TonoNivel } from "@/shared/ui/MapaCalor";
import { PageHeader } from "@/shared/ui/PageHeader";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";
import { Pill, type TonoPill } from "@/shared/ui/Pill";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";

import { EMPRESA } from "./modelo";

const PROBABILIDAD = ["Muy baja", "Baja", "Media", "Alta", "Muy alta"];
const CONSECUENCIA = ["Leve", "Menor", "Moderada", "Grave", "Mortal"];
const CENTROS = ["Planta principal", "Bodega norte"];
const PROCESOS = ["Producción", "Mantenimiento", "Logística", "Administración"];
const CLASES = ["Biomecánico", "Físico", "Químico", "Mecánico", "Eléctrico", "Psicosocial", "Locativo", "Trabajo en alturas"];
const JERARQUIA = ["Eliminación", "Sustitución", "Control de ingeniería", "Control administrativo", "Elemento de protección"];

type Nivel = "Bajo" | "Medio" | "Alto" | "Crítico";
const NIVELES: Record<Nivel, { tono: TonoNivel; pill: TonoPill; exige: string }> = {
  Bajo: { tono: "bajo", pill: "exito", exige: "Mantener los controles." },
  Medio: { tono: "medio", pill: "atencion", exige: "Mejorar si es viable y justificar." },
  Alto: { tono: "alto", pill: "peligro", exige: "Controlar con plazo definido." },
  Crítico: { tono: "critico", pill: "peligro", exige: "Suspender o intervenir de inmediato." },
};

// Índices de 0 a 4 en ambas escalas.
const nivelDe = (probabilidad: number, consecuencia: number): Nivel => {
  const valor = (probabilidad + 1) * (consecuencia + 1);
  return valor >= 15 ? "Crítico" : valor >= 10 ? "Alto" : valor >= 5 ? "Medio" : "Bajo";
};

type Control = { tipo: string; descripcion: string; responsable: string; fecha: string; hecho: boolean };
type Peligro = {
  id: string;
  centro: string;
  proceso: string;
  actividad: string;
  clase: string;
  descripcion: string;
  efectos: string;
  expuestos: string;
  probabilidad: number;
  consecuencia: number;
  controles: Control[];
};

const c = (tipo: string, descripcion: string, hecho = false, responsable = "Jefe de planta", fecha = "2027-03-31"): Control => ({ tipo, descripcion, responsable, fecha, hecho });

const INICIALES: Peligro[] = [
  { id: "1", centro: CENTROS[0], proceso: "Producción", actividad: "Alimentar la prensa", clase: "Mecánico", descripcion: "Atrapamiento de manos en el punto de operación", efectos: "Amputación", expuestos: "Operario de prensa (6)", probabilidad: 2, consecuencia: 4, controles: [c("Control de ingeniería", "Doble mando y cortina de luz"), c("Control administrativo", "Bloqueo y etiquetado", true)] },
  { id: "2", centro: CENTROS[0], proceso: "Producción", actividad: "Empaque manual", clase: "Biomecánico", descripcion: "Movimientos repetitivos de miembro superior", efectos: "Síndrome del túnel carpiano", expuestos: "Empacador (14)", probabilidad: 3, consecuencia: 2, controles: [c("Control administrativo", "Pausas y rotación", true)] },
  { id: "3", centro: CENTROS[0], proceso: "Mantenimiento", actividad: "Cambio de luminarias", clase: "Trabajo en alturas", descripcion: "Caída a más de 1,5 m", efectos: "Fracturas o muerte", expuestos: "Técnico (3)", probabilidad: 1, consecuencia: 4, controles: [c("Elemento de protección", "Arnés y línea de vida", true), c("Control administrativo", "Permiso de trabajo")] },
  { id: "4", centro: CENTROS[0], proceso: "Mantenimiento", actividad: "Intervenir tableros", clase: "Eléctrico", descripcion: "Contacto con partes energizadas", efectos: "Electrocución", expuestos: "Electricista (2)", probabilidad: 2, consecuencia: 4, controles: [] },
  { id: "5", centro: CENTROS[1], proceso: "Logística", actividad: "Cargue de camiones", clase: "Biomecánico", descripcion: "Levantamiento de cargas pesadas", efectos: "Lesión lumbar", expuestos: "Auxiliar de bodega (9)", probabilidad: 3, consecuencia: 2, controles: [c("Control de ingeniería", "Transpaleta eléctrica")] },
  { id: "6", centro: CENTROS[1], proceso: "Logística", actividad: "Tránsito en bodega", clase: "Locativo", descripcion: "Choque entre montacargas y peatones", efectos: "Golpes y fracturas", expuestos: "Toda la bodega (18)", probabilidad: 2, consecuencia: 3, controles: [c("Control administrativo", "Senderos demarcados", true)] },
  { id: "7", centro: CENTROS[0], proceso: "Administración", actividad: "Trabajo en computador", clase: "Biomecánico", descripcion: "Postura sedente prolongada", efectos: "Molestias musculares", expuestos: "Administrativos (11)", probabilidad: 2, consecuencia: 1, controles: [c("Control administrativo", "Pausas activas", true)] },
];

const VACIO: Peligro = { id: "", centro: CENTROS[0], proceso: PROCESOS[0], actividad: "", clase: CLASES[0], descripcion: "", efectos: "", expuestos: "", probabilidad: 2, consecuencia: 2, controles: [] };

type Filtro = "todos" | Nivel;

export default function PeligrosPage() {
  const [peligros, setPeligros] = useState(INICIALES);
  const [centro, setCentro] = useState("");
  const [proceso, setProceso] = useState("");
  const [nivel, setNivel] = useState<Filtro>("todos");
  const [celda, setCelda] = useState("");
  const [editando, setEditando] = useState<Peligro | null>(null);

  const delAlcance = peligros.filter((p) => (!centro || p.centro === centro) && (!proceso || p.proceso === proceso));
  // La fila 0 del mapa es la probabilidad más alta.
  const enCelda = (p: Peligro, f: number, col: number) => p.probabilidad === 4 - f && p.consecuencia === col;
  const visibles = delAlcance.filter((p) => {
    if (nivel !== "todos" && nivelDe(p.probabilidad, p.consecuencia) !== nivel) return false;
    if (!celda) return true;
    const [f, col] = celda.split("-").map(Number);
    return enCelda(p, f, col);
  });
  const sinControl = delAlcance.filter((p) => !p.controles.length).length;
  const pendientes = delAlcance.flatMap((p) => p.controles).filter((x) => !x.hecho).length;

  const columnas: ColumnaTabla<Peligro>[] = [
    {
      clave: "peligro",
      titulo: "Peligro",
      movil: "titular",
      valor: (p) => p.descripcion,
      celda: (p) => (
        <Button type="button" variant="relGhost" onClick={() => setEditando(p)} className="h-auto min-h-11 flex-col items-start justify-center gap-0 whitespace-normal px-0 py-1 text-left">
          <span className="text-sm font-semibold text-rel-dark">{p.descripcion}</span>
          <span className="text-xs font-normal text-rel-muted">{p.clase} · {p.efectos}</span>
        </Button>
      ),
    },
    { clave: "proceso", titulo: "Proceso y actividad", valor: (p) => p.proceso, celda: (p) => <span className="text-sm">{p.proceso}<span className="block text-xs text-rel-muted">{p.actividad}</span></span> },
    { clave: "expuestos", titulo: "Expuestos", celda: (p) => <span className="text-sm">{p.expuestos}</span> },
    {
      clave: "nivel",
      titulo: "Riesgo",
      valor: (p) => (p.probabilidad + 1) * (p.consecuencia + 1),
      celda: (p) => <Pill tono={NIVELES[nivelDe(p.probabilidad, p.consecuencia)].pill}>{nivelDe(p.probabilidad, p.consecuencia)}</Pill>,
    },
    {
      clave: "controles",
      titulo: "Controles",
      celda: (p) =>
        p.controles.length ? (
          <span className="text-sm tabular-nums">{p.controles.filter((x) => x.hecho).length} de {p.controles.length} hechos</span>
        ) : (
          <Pill tono="atencion">Sin control</Pill>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo={EMPRESA}
        titulo="Peligros y controles"
        descripcion="Qué puede hacer daño, qué tan grave es y qué se está haciendo."
        icono={ShieldAlert}
        accion={
          <Button type="button" variant="rel" onClick={() => setEditando(VACIO)}>
            <Plus aria-hidden="true" />
            Nuevo peligro
          </Button>
        }
      />

      <Caja papel="panel" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-rel-dark">
          <Pill tono="atencion">Borrador de la versión 3</Pill>
          La versión 2 sigue vigente desde el 14 de marzo de 2026. Revisión anual pendiente.
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="relGhost" disabled title="No disponible en la maqueta">
            <FileSpreadsheet aria-hidden="true" />
            Importar Excel
          </Button>
          <Button type="button" variant="relGhost" disabled title="No disponible en la maqueta">
            <Download aria-hidden="true" />
            Exportar
          </Button>
        </div>
      </Caja>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Desplegable aria-label="Centro de trabajo" className="sm:w-64" value={centro} onChange={(e) => { setCentro(e.target.value); setCelda(""); }}>
          <option value="">Todos los centros</option>
          {CENTROS.map((x) => <option key={x}>{x}</option>)}
        </Desplegable>
        <Desplegable aria-label="Proceso" className="sm:w-64" value={proceso} onChange={(e) => { setProceso(e.target.value); setCelda(""); }}>
          <option value="">Todos los procesos</option>
          {PROCESOS.map((x) => <option key={x}>{x}</option>)}
        </Desplegable>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <Caja papel="panel" className="xl:col-span-7">
          <h2 className="mb-2 text-sm font-bold text-rel-dark">Dónde están los riesgos</h2>
          <MapaCalor
            ejeFilas="Probabilidad"
            ejeColumnas="Consecuencia"
            filas={[...PROBABILIDAD].reverse()}
            columnas={CONSECUENCIA}
            elegida={celda}
            alElegir={setCelda}
            celda={(f, col) => {
              const n = nivelDe(4 - f, col);
              return { cuenta: delAlcance.filter((p) => enCelda(p, f, col)).length, tono: NIVELES[n].tono, nivel: n };
            }}
            leyenda={(Object.keys(NIVELES) as Nivel[]).map((n) => ({ nivel: n, tono: NIVELES[n].tono }))}
          />
        </Caja>
        <Caja papel="panel" className="space-y-3 xl:col-span-5">
          <h2 className="text-sm font-bold text-rel-dark">Qué atender primero</h2>
          <p className="text-2xl font-black tabular-nums text-rel-dark">
            {sinControl}
            <span className="text-sm font-semibold text-rel-muted"> de {delAlcance.length} peligros sin ningún control</span>
          </p>
          <p className="text-2xl font-black tabular-nums text-rel-dark">
            {pendientes}
            <span className="text-sm font-semibold text-rel-muted"> controles por ejecutar</span>
          </p>
          <ul className="space-y-1 text-sm text-rel-dark">
            {(Object.keys(NIVELES) as Nivel[]).reverse().map((n) => (
              <li key={n}><span className="font-semibold">{n}:</span> {NIVELES[n].exige}</li>
            ))}
          </ul>
        </Caja>
      </div>

      <FiltroChips<Filtro>
        etiqueta="Nivel de riesgo"
        valor={nivel}
        alCambiar={setNivel}
        opciones={[{ valor: "todos", etiqueta: "Todos" }, ...(Object.keys(NIVELES) as Nivel[]).reverse().map((n) => ({ valor: n, etiqueta: n }))]}
      />
      {celda ? (
        <Aviso tono="info" titulo="Viendo solo el cruce elegido en el mapa" acciones={<Button type="button" variant="relOutline" size="sm" onClick={() => setCelda("")}>Quitar el filtro</Button>}>
          {visibles.length} en este cruce.
        </Aviso>
      ) : null}

      <TablaDatos
        filas={visibles}
        columnas={columnas}
        claveFila={(p) => p.id}
        etiquetaTabla="Matriz de peligros"
        etiquetaElemento="peligros"
        vacio="Ningún peligro coincide con los filtros."
      />

      {editando ? (
        <PanelPeligro
          peligro={editando}
          alCerrar={() => setEditando(null)}
          alGuardar={(p) => setPeligros((lista) => (p.id ? lista.map((x) => (x.id === p.id ? p : x)) : [...lista, { ...p, id: String(lista.length + 1) }]))}
        />
      ) : null}
    </div>
  );
}

function PanelPeligro({ peligro, alCerrar, alGuardar }: { peligro: Peligro; alCerrar: () => void; alGuardar: (p: Peligro) => void }) {
  const [p, setP] = useState(peligro);
  const poner = <K extends keyof Peligro>(clave: K, valor: Peligro[K]) => setP((x) => ({ ...x, [clave]: valor }));
  const ponerControl = (i: number, cambios: Partial<Control>) => poner("controles", p.controles.map((x, n) => (n === i ? { ...x, ...cambios } : x)));
  const nivel = nivelDe(p.probabilidad, p.consecuencia);

  const lista = (id: "centro" | "proceso" | "clase", etiqueta: string, opciones: string[]) => (
    <Campo id={id} etiqueta={etiqueta} obligatorio>
      <Desplegable id={id} value={p[id]} onChange={(e) => poner(id, e.target.value)}>
        {opciones.map((o) => <option key={o}>{o}</option>)}
      </Desplegable>
    </Campo>
  );
  const texto = (id: "actividad" | "descripcion" | "efectos" | "expuestos", etiqueta: string, ayuda?: string) => (
    <Campo id={id} etiqueta={etiqueta} obligatorio ayuda={ayuda}>
      <Input id={id} maxLength={300} value={p[id]} onChange={(e) => poner(id, e.target.value)} />
    </Campo>
  );
  const escala = (id: "probabilidad" | "consecuencia", etiqueta: string, nombres: string[]) => (
    <Campo id={id} etiqueta={etiqueta} obligatorio>
      <Desplegable id={id} value={String(p[id])} onChange={(e) => poner(id, Number(e.target.value))}>
        {nombres.map((n, i) => <option key={n} value={i}>{n}</option>)}
      </Desplegable>
    </Campo>
  );

  return (
    <PanelEdicion
      abierto
      titulo={p.id ? "Editar peligro" : "Nuevo peligro"}
      descripcion="Se guarda en el borrador; la versión vigente no cambia hasta aprobarlo."
      completo={Boolean(p.actividad.trim() && p.descripcion.trim() && p.efectos.trim() && p.expuestos.trim())}
      alCerrar={alCerrar}
      alGuardar={async () => alGuardar(p)}
      alGuardado={alCerrar}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {lista("centro", "Centro de trabajo", CENTROS)}
        {lista("proceso", "Proceso", PROCESOS)}
      </div>
      {texto("actividad", "Actividad")}
      {lista("clase", "Clase de peligro", CLASES)}
      {texto("descripcion", "Qué puede pasar")}
      {texto("efectos", "Efectos posibles")}
      {texto("expuestos", "Quiénes están expuestos", "Cargos y número de personas.")}
      <div className="grid gap-4 sm:grid-cols-2">
        {escala("probabilidad", "Probabilidad", PROBABILIDAD)}
        {escala("consecuencia", "Consecuencia", CONSECUENCIA)}
      </div>
      <Aviso tono="info" titulo={`Riesgo ${nivel.toLowerCase()}`}>{NIVELES[nivel].exige}</Aviso>

      <section className="space-y-3">
        <h3 className="text-sm font-bold text-rel-dark">Controles, del más al menos eficaz</h3>
        {p.controles.map((control, i) => (
          <Caja key={i} papel="fila" aire="ajustado" className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Desplegable aria-label={`Tipo del control ${i + 1}`} value={control.tipo} onChange={(e) => ponerControl(i, { tipo: e.target.value })}>
                {JERARQUIA.map((t) => <option key={t}>{t}</option>)}
              </Desplegable>
              <Desplegable aria-label={`Estado del control ${i + 1}`} value={control.hecho ? "si" : "no"} onChange={(e) => ponerControl(i, { hecho: e.target.value === "si" })}>
                <option value="no">Por ejecutar</option>
                <option value="si">Ejecutado</option>
              </Desplegable>
            </div>
            <Input aria-label={`Descripción del control ${i + 1}`} placeholder="Qué se va a hacer" value={control.descripcion} onChange={(e) => ponerControl(i, { descripcion: e.target.value })} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input aria-label={`Responsable del control ${i + 1}`} placeholder="Responsable" value={control.responsable} onChange={(e) => ponerControl(i, { responsable: e.target.value })} />
              <Input aria-label={`Fecha del control ${i + 1}`} type="date" value={control.fecha} onChange={(e) => ponerControl(i, { fecha: e.target.value })} />
            </div>
            <Button type="button" variant="relGhost" size="sm" onClick={() => poner("controles", p.controles.filter((_, n) => n !== i))} aria-label={`Quitar el control ${i + 1}`}>
              <Trash2 aria-hidden="true" />
              Quitar
            </Button>
          </Caja>
        ))}
        <Button type="button" variant="relOutline" onClick={() => poner("controles", [...p.controles, c("Control administrativo", "", false, "", "")])}>
          <Plus aria-hidden="true" />
          Agregar control
        </Button>
      </section>
    </PanelEdicion>
  );
}
