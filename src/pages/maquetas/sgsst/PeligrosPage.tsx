// Matriz de peligros y controles. Maqueta: datos de ejemplo, nada se guarda.
// El método de valoración y su cálculo viven en `valoracion.ts`.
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

import { CLASIFICACION } from "./clasificacion";
import { EMPRESA } from "./modelo";
import { GTC45, nivelesDelCruce, valorar, type NivelRiesgo } from "./valoracion";

const METODO = GTC45;
const BANDAS = METODO.probabilidad.map((b) => b.nombre);
const CONSECUENCIAS = METODO.consecuencia;
const CENTROS = ["Planta principal", "Bodega norte"];
const PROCESOS = ["Producción", "Mantenimiento", "Logística", "Administración"];
const CLASES = Object.keys(CLASIFICACION);
const VINCULACIONES = ["Propios", "Contratistas", "Propios y contratistas", "Visitantes o residentes"];
const JERARQUIA = ["Eliminación", "Sustitución", "Control de ingeniería", "Control administrativo", "Elemento de protección"];

const ASPECTO: Record<NivelRiesgo, { tono: TonoNivel; pill: TonoPill }> = {
  I: { tono: "critico", pill: "peligro" },
  II: { tono: "alto", pill: "peligro" },
  III: { tono: "medio", pill: "atencion" },
  IV: { tono: "bajo", pill: "exito" },
};
const NIVELES = METODO.niveles.map((n) => n.nivel);

type Control = { tipo: string; descripcion: string; responsable: string; fecha: string; hecho: boolean };
type Peligro = {
  id: string;
  centro: string;
  proceso: string;
  zona: string;
  actividad: string;
  tarea: string;
  rutinaria: boolean;
  clase: string;
  detalleClase: string;
  descripcion: string;
  efectos: string;
  peorConsecuencia: string;
  vinculacion: string;
  cargos: string;
  expuestos: number;
  enFuente: string;
  enMedio: string;
  enPersona: string;
  hayRequisito: boolean;
  requisitoLegal: string;
  cancerigeno: boolean;
  altoRiesgo: boolean;
  deficiencia: number;
  exposicion: number;
  consecuencia: number;
  controles: Control[];
};

const valoracionDe = (p: Peligro) => valorar(METODO, p.deficiencia, p.exposicion, p.consecuencia);

const c = (tipo: string, descripcion: string, hecho = false, responsable = "Jefe de planta", fecha = "2027-03-31"): Control => ({ tipo, descripcion, responsable, fecha, hecho });

const VACIO: Peligro = {
  id: "", centro: CENTROS[0], proceso: PROCESOS[0], zona: "", actividad: "", tarea: "", rutinaria: true, clase: CLASES[0], detalleClase: CLASIFICACION[CLASES[0]][0], descripcion: "", efectos: "", peorConsecuencia: "", vinculacion: VINCULACIONES[0],
  cargos: "", expuestos: 1, enFuente: "", enMedio: "", enPersona: "", hayRequisito: false, requisitoLegal: "", cancerigeno: false, altoRiesgo: false,
  deficiencia: 2, exposicion: 2, consecuencia: 25, controles: [],
};

const ejemplo = (datos: Partial<Peligro>): Peligro => ({
  ...VACIO,
  peorConsecuencia: datos.efectos ?? "",
  hayRequisito: Boolean(datos.requisitoLegal),
  ...datos,
});

const INICIALES: Peligro[] = [
  ejemplo({ id: "1", proceso: "Producción", actividad: "Alimentar la prensa", clase: "Condiciones de seguridad", detalleClase: "Mecánico", descripcion: "Atrapamiento de manos en el punto de operación", efectos: "Amputación", cargos: "Operario de prensa", expuestos: 6, enFuente: "Guarda fija parcial", enPersona: "Capacitación en el puesto", deficiencia: 6, exposicion: 4, consecuencia: 60, controles: [c("Control de ingeniería", "Doble mando y cortina de luz"), c("Control administrativo", "Bloqueo y etiquetado", true)] }),
  ejemplo({ id: "2", proceso: "Producción", actividad: "Empaque manual", clase: "Biomecánico", detalleClase: "Movimiento repetitivo", descripcion: "Movimientos repetitivos de miembro superior", efectos: "Síndrome del túnel carpiano", cargos: "Empacador", expuestos: 14, deficiencia: 2, exposicion: 4, consecuencia: 25, controles: [c("Control administrativo", "Pausas y rotación", true)] }),
  ejemplo({ id: "3", proceso: "Mantenimiento", actividad: "Cambio de luminarias", tarea: "Subir a la escalera", rutinaria: false, vinculacion: "Contratistas", clase: "Condiciones de seguridad", detalleClase: "Trabajo en alturas", descripcion: "Caída a más de 1,5 m", efectos: "Fracturas o muerte", cargos: "Técnico", expuestos: 3, requisitoLegal: "Reglamento de trabajo en alturas", deficiencia: 6, exposicion: 2, consecuencia: 100, controles: [c("Elemento de protección", "Arnés y línea de vida", true), c("Control administrativo", "Permiso de trabajo")] }),
  ejemplo({ id: "4", proceso: "Mantenimiento", actividad: "Intervenir tableros", rutinaria: false, clase: "Condiciones de seguridad", detalleClase: "Eléctrico", descripcion: "Contacto con partes energizadas", efectos: "Electrocución", cargos: "Electricista", expuestos: 2, requisitoLegal: "RETIE", deficiencia: 2, exposicion: 2, consecuencia: 100 }),
  ejemplo({ id: "5", centro: CENTROS[1], proceso: "Logística", actividad: "Cargue de camiones", clase: "Biomecánico", detalleClase: "Manipulación manual de cargas", descripcion: "Levantamiento de cargas pesadas", efectos: "Lesión lumbar", cargos: "Auxiliar de bodega", expuestos: 9, deficiencia: 6, exposicion: 3, consecuencia: 25, controles: [c("Control de ingeniería", "Transpaleta eléctrica")] }),
  ejemplo({ id: "6", centro: CENTROS[1], proceso: "Logística", actividad: "Tránsito en bodega", clase: "Condiciones de seguridad", detalleClase: "Accidentes de tránsito", descripcion: "Choque entre montacargas y peatones", efectos: "Golpes y fracturas", cargos: "Toda la bodega", expuestos: 18, enMedio: "Espejos en los cruces", deficiencia: 2, exposicion: 3, consecuencia: 60, controles: [c("Control administrativo", "Senderos demarcados", true)] }),
  ejemplo({ id: "7", proceso: "Administración", actividad: "Trabajo en computador", clase: "Biomecánico", detalleClase: "Postura", descripcion: "Postura sedente prolongada", efectos: "Molestias musculares", cargos: "Administrativos", expuestos: 11, enPersona: "Pausas activas", deficiencia: 2, exposicion: 3, consecuencia: 10, controles: [c("Control administrativo", "Revisión de puestos", true)] }),
  ejemplo({ id: "8", proceso: "Administración", actividad: "Circulación en oficinas", clase: "Condiciones de seguridad", detalleClase: "Locativo", descripcion: "Tropiezo con cables", efectos: "Golpes leves", cargos: "Administrativos", expuestos: 11, enMedio: "Cables canalizados", deficiencia: 0, exposicion: 2, consecuencia: 10 }),
];

type Filtro = "todos" | NivelRiesgo;

export default function PeligrosPage() {
  const [peligros, setPeligros] = useState(INICIALES);
  const [centro, setCentro] = useState("");
  const [proceso, setProceso] = useState("");
  const [nivel, setNivel] = useState<Filtro>("todos");
  const [celda, setCelda] = useState("");
  const [editando, setEditando] = useState<Peligro | null>(null);

  const delAlcance = peligros.filter((p) => (!centro || p.centro === centro) && (!proceso || p.proceso === proceso));
  // Con deficiencia baja no hay probabilidad: esos no entran al mapa.
  const enCelda = (p: Peligro, f: number, col: number) => valoracionDe(p).nombreProbabilidad === BANDAS[f] && p.consecuencia === CONSECUENCIAS[col].valor;
  const visibles = delAlcance.filter((p) => {
    if (nivel !== "todos" && valoracionDe(p).nivel !== nivel) return false;
    if (!celda) return true;
    const [f, col] = celda.split("-").map(Number);
    return enCelda(p, f, col);
  });
  const fueraDelMapa = delAlcance.filter((p) => !p.deficiencia).length;
  const porSuspender = delAlcance.filter((p) => valoracionDe(p).suspender).length;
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
          <span className="text-xs font-normal text-rel-muted">{p.clase}{p.detalleClase ? ` (${p.detalleClase.toLowerCase()})` : ""} · {p.efectos}{p.cancerigeno ? " · Prioritario: cancerígeno" : ""}</span>
        </Button>
      ),
    },
    { clave: "proceso", titulo: "Proceso y actividad", valor: (p) => p.proceso, celda: (p) => <span className="text-sm">{p.proceso}<span className="block text-xs text-rel-muted">{p.actividad}{p.tarea ? `: ${p.tarea.toLowerCase()}` : ""}{p.rutinaria ? "" : " (no rutinaria)"}</span></span> },
    { clave: "expuestos", titulo: "Expuestos", celda: (p) => (
        <span className="text-sm">
          {p.cargos} ({p.expuestos})
          {p.vinculacion === VINCULACIONES[0] ? null : <span className="block text-xs text-rel-muted">{p.vinculacion}</span>}
        </span>
      ) },
    {
      clave: "nivel",
      titulo: "Nivel de riesgo",
      valor: (p) => valoracionDe(p).riesgo ?? 0,
      celda: (p) => {
        const v = valoracionDe(p);
        return (
          <div className="flex flex-col items-start gap-0.5">
            <Pill tono={ASPECTO[v.nivel].pill}>{`Nivel ${v.nivel}`}</Pill>
            <span className="text-xs tabular-nums text-rel-muted">{v.riesgo === null ? "No puntúa" : `Valor ${v.riesgo}`}</span>
          </div>
        );
      },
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
          La versión 2 sigue vigente desde el 14 de marzo de 2026. Método: {METODO.nombre}. Revisión anual pendiente.
          <span className="basis-full text-xs text-rel-muted">
            Elabora: responsable del SG-SST. Participan: vigía o COPASST y personal del área. Informada al COPASST: pendiente.
          </span>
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
            filas={BANDAS}
            columnas={CONSECUENCIAS.map((x) => x.nombre)}
            elegida={celda}
            alElegir={setCelda}
            celda={(f, col) => {
              const aqui = delAlcance.filter((p) => enCelda(p, f, col));
              const posibles = nivelesDelCruce(METODO, BANDAS[f], CONSECUENCIAS[col].valor);
              // El color es el peor nivel presente; si no hay nada, el peor posible.
              const peor = NIVELES.find((n) => aqui.some((p) => valoracionDe(p).nivel === n)) ?? posibles[0];
              return { cuenta: aqui.length, tono: ASPECTO[peor].tono, nivel: aqui.length ? peor : posibles.join(" o ") };
            }}
            leyenda={NIVELES.map((n) => ({ nivel: `Nivel ${n}`, tono: ASPECTO[n].tono }))}
          />
          {fueraDelMapa ? (
            <p className="mt-2 text-xs text-rel-muted">
              Fuera del mapa: {fueraDelMapa} con deficiencia baja, que van directo al nivel IV.
            </p>
          ) : null}
        </Caja>
        <Caja papel="panel" className="space-y-3 xl:col-span-5">
          <h2 className="text-sm font-bold text-rel-dark">Qué atender primero</h2>
          <p className="text-2xl font-black tabular-nums text-rel-dark">
            {porSuspender}
            <span className="text-sm font-semibold text-rel-muted"> con actividades por suspender (valor de {METODO.suspenderDesde} o más)</span>
          </p>
          <p className="text-2xl font-black tabular-nums text-rel-dark">
            {sinControl}
            <span className="text-sm font-semibold text-rel-muted"> de {delAlcance.length} peligros sin ningún control</span>
          </p>
          <p className="text-2xl font-black tabular-nums text-rel-dark">
            {pendientes}
            <span className="text-sm font-semibold text-rel-muted"> controles por ejecutar</span>
          </p>
          <ul className="space-y-1 text-sm text-rel-dark">
            {METODO.niveles.map((n) => (
              <li key={n.nivel}>
                <span className="font-semibold">Nivel {n.nivel}, {n.aceptabilidad.toLowerCase()}:</span> {n.exige}
              </li>
            ))}
          </ul>
        </Caja>
      </div>

      <FiltroChips<Filtro>
        etiqueta="Nivel de riesgo"
        valor={nivel}
        alCambiar={setNivel}
        opciones={[{ valor: "todos", etiqueta: "Todos" }, ...NIVELES.map((n) => ({ valor: n, etiqueta: `Nivel ${n}` }))]}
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
  const v = valoracionDe(p);

  const lista = (id: "centro" | "proceso" | "detalleClase" | "vinculacion", etiqueta: string, opciones: string[]) => (
    <Campo id={id} etiqueta={etiqueta} obligatorio>
      <Desplegable id={id} value={p[id]} onChange={(e) => poner(id, e.target.value)}>
        {opciones.map((o) => <option key={o}>{o}</option>)}
      </Desplegable>
    </Campo>
  );
  type DeTexto = "zona" | "actividad" | "tarea" | "peorConsecuencia" | "descripcion" | "efectos" | "cargos" | "enFuente" | "enMedio" | "enPersona" | "requisitoLegal";
  const texto = (id: DeTexto, etiqueta: string, obligatorio = true, ayuda?: string) => (
    <Campo id={id} etiqueta={etiqueta} obligatorio={obligatorio} ayuda={ayuda}>
      <Input id={id} maxLength={300} value={p[id]} onChange={(e) => poner(id, e.target.value)} />
    </Campo>
  );
  const siNo = (id: "rutinaria" | "hayRequisito" | "cancerigeno" | "altoRiesgo", etiqueta: string, ayuda?: string) => (
    <Campo id={id} etiqueta={etiqueta} obligatorio ayuda={ayuda}>
      <Desplegable id={id} value={p[id] ? "si" : "no"} onChange={(e) => poner(id, e.target.value === "si")}>
        <option value="si">Sí</option>
        <option value="no">No</option>
      </Desplegable>
    </Campo>
  );
  const escala = (id: "deficiencia" | "exposicion" | "consecuencia", etiqueta: string) => (
    <Campo id={id} etiqueta={etiqueta} obligatorio ayuda={METODO[id].find((o) => o.valor === p[id])?.ayuda}>
      <Desplegable id={id} value={String(p[id])} onChange={(e) => poner(id, Number(e.target.value))}>
        {METODO[id].map((o) => <option key={o.valor} value={o.valor}>{o.valor ? `${o.nombre} (${o.valor})` : o.nombre}</option>)}
      </Desplegable>
    </Campo>
  );

  return (
    <PanelEdicion
      abierto
      titulo={p.id ? "Editar peligro" : "Nuevo peligro"}
      descripcion="Se guarda en el borrador; la versión vigente no cambia hasta aprobarlo."
      completo={Boolean(p.actividad.trim() && p.descripcion.trim() && p.efectos.trim() && p.peorConsecuencia.trim() && p.cargos.trim() && p.expuestos > 0)}
      alCerrar={alCerrar}
      alGuardar={async () => alGuardar(p)}
      alGuardado={alCerrar}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {lista("centro", "Centro de trabajo", CENTROS)}
        {lista("proceso", "Proceso", PROCESOS)}
      </div>
      {texto("zona", "Zona o lugar", false)}
      {texto("actividad", "Actividad")}
      {texto("tarea", "Tarea", false)}
      {siNo("rutinaria", "¿Es una actividad rutinaria?", "Planificada y repetible dentro del proceso.")}
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Campo id="clase" etiqueta="Clasificación del peligro" obligatorio>
          <Desplegable id="clase" value={p.clase} onChange={(e) => setP((x) => ({ ...x, clase: e.target.value, detalleClase: CLASIFICACION[e.target.value][0] }))}>
            {CLASES.map((o) => <option key={o}>{o}</option>)}
          </Desplegable>
        </Campo>
        {lista("detalleClase", "Tipo", CLASIFICACION[p.clase])}
      </div>
      {p.clase === "Psicosocial" ? (
        <Aviso tono="info" titulo="El riesgo psicosocial se evalúa en su propio módulo">Aquí solo queda registrado en la matriz.</Aviso>
      ) : null}
      {texto("descripcion", "Qué puede pasar")}
      {texto("efectos", "Efectos posibles")}
      {texto("peorConsecuencia", "Peor consecuencia")}
      <div className="grid gap-4 sm:grid-cols-2">
        {lista("vinculacion", "Tipo de expuestos", VINCULACIONES)}
        {texto("cargos", "Cargos o grupo")}
        <Campo id="expuestos" etiqueta="Número de expuestos" obligatorio>
          <Input id="expuestos" type="number" min={1} value={p.expuestos} onChange={(e) => poner("expuestos", Number(e.target.value))} />
        </Campo>
      </div>

      <section className="space-y-3">
        <h3 className="text-sm font-bold text-rel-dark">Controles que ya existen</h3>
        {texto("enFuente", "En la fuente", false)}
        {texto("enMedio", "En el medio", false)}
        {texto("enPersona", "En la persona", false)}
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-bold text-rel-dark">Valoración ({METODO.nombre})</h3>
        {escala("deficiencia", "Nivel de deficiencia")}
        <div className="grid items-start gap-4 sm:grid-cols-2">
          {escala("exposicion", "Nivel de exposición")}
          {escala("consecuencia", "Nivel de consecuencia")}
        </div>
        <Aviso tono={v.nivel === "I" || v.nivel === "II" ? "peligro" : v.nivel === "III" ? "atencion" : "info"} titulo={`Nivel ${v.nivel}: ${v.aceptabilidad.toLowerCase()}`}>
          {v.riesgo === null ? "La deficiencia baja no puntúa. " : `Probabilidad ${v.probabilidad} (${v.nombreProbabilidad?.toLowerCase()}) × consecuencia ${p.consecuencia} = ${v.riesgo}. `}
          {v.exige}
          {v.suspender && v.nivel !== "I" ? " Con este valor se suspenden las actividades." : ""}
        </Aviso>
      </section>

      <div className="grid items-start gap-4 sm:grid-cols-2">
        {siNo("cancerigeno", "¿Hay un agente que pueda causar cáncer?", "Se prioriza sin importar la dosis.")}
        {siNo("altoRiesgo", "¿Es actividad de alto riesgo?", "Las del Decreto 2090 de 2003.")}
      </div>
      {siNo("hayRequisito", "¿Hay un requisito legal específico?")}
      {p.hayRequisito ? texto("requisitoLegal", "Cuál requisito", false) : null}

      <section className="space-y-3">
        <h3 className="text-sm font-bold text-rel-dark">Controles por implementar, del más al menos eficaz</h3>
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
