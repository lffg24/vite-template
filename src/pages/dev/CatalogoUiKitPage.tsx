import { Marca } from "@/components/brand/Marca";
// src/pages/dev/CatalogoUiKitPage.tsx · /ui-kit
//
// El catálogo VIVO del UI kit de ABRIL-360. No es una captura ni una maqueta:
// cada muestra es la pieza real, importada de `shared/ui`, con sus estados. Si
// una pieza cambia, el catálogo cambia con ella, y si deja de compilar, el
// catálogo lo dice antes que cualquier pantalla.
//
// ## Para qué sirve
//
// 1. **Diseño** aprueba aquí una pieza una vez, no pantalla por pantalla.
// 2. **Quien desarrolla** (persona, Codex o Claude) busca aquí QUÉ pieza usar
//    antes de escribir una nueva. Si existe, se usa; si no, se crea y se suma
//    aquí. Ver `docs/design/GUIA_UI_KIT.md`.
// 3. **Las ilustraciones** se leen del registro, no de una lista a mano: una
//    escena nueva aparece sola.
//
// ## Dónde vive
//
// Detrás de `import.meta.env.DEV` o de `VITE_UI_KIT=1` (ver `App.tsx`). No
// lleva datos de nadie ni llama a ningún servicio; el gate es para que una
// herramienta interna no sea una ruta pública del producto.
//
// ## Regla del archivo
//
// Aquí se MUESTRA, no se inventa. Ninguna muestra define un estilo propio: si
// algo hace falta que no está en el kit, el hueco es el hallazgo.

import { CargaModulo } from "@/shared/ui/CargaModulo";
import { VistaPreviaDispositivo } from "@/shared/ui/VistaPreviaDispositivo";
import { GrupoSeccionesPlegables } from "@/shared/ui/SeccionPlegable";
import { BotonVolver } from "@/shared/ui/BotonVolver";
import { ScoreRail } from "@/shared/ui/ScoreRail";
import { FocusProgress, FocusQuestion } from "@/shared/ui/FocusExperience";
import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Info,
  Lock,
  PlayCircle,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { Ambiente, SuperficieAmbiente, type ComposicionAmbiente } from "@/shared/ui/ambiente";
import { Seleccion } from "@/shared/ui/Seleccion";
import { SeleccionVarios } from "@/shared/ui/SeleccionVarios";
import {
  EsqueletoAterrizaje,
  EsqueletoCurso,
  EsqueletoDetalle,
  EsqueletoFormulario,
  EsqueletoLeccion,
  EsqueletoPaginaLista,
  EsqueletoTablero,
} from "@/shared/ui/EsqueletoPantalla";
import { Ayuda } from "@/shared/ui/Ayuda";
import { AzulejoIcono, type TonoAzulejo } from "@/shared/ui/AzulejoIcono";
import { Aviso } from "@/shared/ui/Aviso";
import { BotonAccion } from "@/shared/ui/BotonAccion";
import { Caja } from "@/shared/ui/Caja";
import { Campo } from "@/shared/ui/Campo";
import { Casilla } from "@/shared/ui/Casilla";
import { DatePicker } from "@/shared/ui/DatePicker";
import { Desplegable } from "@/shared/ui/Desplegable";
import { DialogoCasa } from "@/shared/ui/DialogoCasa";
import { DialogoConfirmacion, type TonoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import { CampoTexto } from "@/shared/ui/CampoTexto";
import { EntradaClave } from "@/shared/ui/EntradaClave";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { Esqueleto, EsqueletoTexto } from "@/shared/ui/Esqueleto";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { DialogoCargaMasiva } from "@/shared/ui/DialogoCargaMasiva";
import { GrupoDeCampos } from "@/shared/ui/GrupoDeCampos";
import { NumeroQueCuenta } from "@/shared/ui/NumeroQueCuenta";
import { OpcionesExcluyentes } from "@/shared/ui/OpcionesExcluyentes";
import { OpcionesSegmentadas } from "@/shared/ui/OpcionesSegmentadas";
import { formatearDia } from "@/shared/formato/fecha";
import { OpcionesMultiples } from "@/shared/ui/OpcionesMultiples";
import { PageHeader } from "@/shared/ui/PageHeader";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { PasosCurso } from "@/shared/ui/PasosCurso";
import { Pestanas } from "@/shared/ui/Pestanas";
import type { JSONContent } from "@tiptap/react";
import { CampoEnLinea } from "@/shared/ui/CampoEnLinea";
import { SeleccionEnLinea } from "@/shared/ui/SeleccionEnLinea";
import { EtiquetasEnLinea } from "@/shared/ui/EtiquetasEnLinea";
import { AsistenteImportacion } from "@/shared/ui/AsistenteImportacion";
import { CreacionRapida } from "@/shared/ui/CreacionRapida";
import { MenuOpciones } from "@/shared/ui/MenuOpciones";
import { TextoEnriquecidoEnLinea } from "@/shared/ui/TextoEnriquecidoEnLinea";
import { VistaEnlace } from "@/shared/ui/VistaEnlace";
import { Pill, type TonoPill } from "@/shared/ui/Pill";
import { CabeceraParticipante } from "@/shared/ui/CabeceraParticipante";
import { LogoEmpresa } from "@/shared/ui/LogoEmpresa";
import { SelectorEmpresa } from "@/shared/ui/SelectorEmpresa";
import { AnilloProgreso, BarraProgreso } from "@/shared/ui/Progreso";
import { SeccionPlegable } from "@/shared/ui/SeccionPlegable";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import { CronogramaAnual } from "@/shared/ui/CronogramaAnual";
import { FilaCumplimiento, FilaRequisitoGestionado } from "@/shared/ui/FilaCumplimiento";
import { ListaEvidencias } from "@/shared/ui/ListaEvidencias";
import { ListaEnlaces } from "@/shared/ui/ListaEnlaces";
import { MapaCalor } from "@/shared/ui/MapaCalor";
import { EditorDocumento } from "@/shared/ui/EditorDocumento";
import { EncabezadoDocumento } from "@/shared/ui/EncabezadoDocumento";
import { FlujoFirmas } from "@/shared/ui/FlujoFirmas";
import { PanelFirma } from "@/shared/ui/PanelFirma";
import { SeccionesDocumento, type SeccionDocumento } from "@/shared/ui/SeccionesDocumento";
import { BuscadorListado } from "@/shared/ui/BuscadorListado";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";
import {
  BarraFiltros,
  BarrasClasificadas,
  ComposicionBarra,
  DatosDeGrafica,
  FiltrosActivos,
  formatearCifra,
  HallazgoClave,
  Histograma,
  LineaTemporal,
  Mancuerna,
  MiniTendencia,
  TarjetaIndicador,
} from "@/shared/ui/reporte";
import { CifraDelCuadro } from "@/shared/ui/cuadro/CifraDelCuadro";
import { CuadroDeMando } from "@/shared/ui/cuadro/CuadroDeMando";
import { EditorCuadro } from "@/shared/ui/cuadro/EditorCuadro";
import type { CifraCalculada, FichaMetrica } from "@/services/tablerosService";
import DemoTablero from "@/pages/dev/DemoTablero";
import { Illustration, IllustrationSurface } from "@/shared/ui/illustration";
import {
  illustrationRegistry,
  type IllustrationName,
} from "@/shared/ui/illustration/illustration.registry";

// ---------------------------------------------------------------------------
// Andamiaje del catálogo
// ---------------------------------------------------------------------------

const COMPOSICIONES_AMBIENTE: ComposicionAmbiente[] = ["esquina", "ola", "orbita", "puntos", "hojas"];

const SECCIONES = [
  { id: "fundamentos", nombre: "Fundamentos" },
  { id: "acciones", nombre: "Acciones" },
  { id: "carga-modulo", nombre: "Carga de módulos" },
  { id: "edicion-compacta", nombre: "Edición y preview" },
  { id: "focus", nombre: "Focus Experience" },
  { id: "formularios", nombre: "Formularios" },
  { id: "estado", nombre: "Estado y avisos" },
  { id: "contenedores", nombre: "Contenedores" },
  { id: "navegacion", nombre: "Navegación" },
  { id: "datos", nombre: "Datos" },
  { id: "reportes", nombre: "Reportes y tableros" },
  { id: "progreso", nombre: "Progreso" },
  { id: "tareas", nombre: "Tareas y tableros" },
  { id: "superposiciones", nombre: "Superposiciones" },
  { id: "confirmaciones", nombre: "Confirmaciones" },
  { id: "ilustraciones", nombre: "Ilustraciones" },
  { id: "ambiente", nombre: "Ambiente" },
  { id: "iconos", nombre: "Iconos" },
] as const;

/** El texto de apoyo admite `código` entre comillas invertidas. */
function ConCodigo({ texto }: { texto: string }) {
  return (
    <>
      {texto.split("`").map((trozo, i) =>
        i % 2 === 1 ? (
          <code key={i} className="rounded-rel-control bg-rel-neutral-subtle px-1 text-[0.85em]">
            {trozo}
          </code>
        ) : (
          trozo
        )
      )}
    </>
  );
}

function Seccion({
  id,
  titulo,
  descripcion,
  children,
}: {
  id: string;
  titulo: string;
  descripcion: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="scroll-mt-24 border-t border-rel-border pt-10">
      <h2 id={`${id}-t`} className="font-rel-heading text-2xl font-black">
        {titulo}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-rel-muted">
        <ConCodigo texto={descripcion} />
      </p>
      <div className="mt-6 space-y-8">{children}</div>
    </section>
  );
}

/** Una pieza con su nombre, su archivo y lo que decide quien la elige. */
function Pieza({
  nombre,
  archivo,
  cuando,
  children,
}: {
  nombre: string;
  archivo: string;
  cuando: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className="font-rel-heading text-base font-bold">{nombre}</h3>
        <code className="rounded-rel-control bg-rel-neutral-subtle px-2 py-0.5 text-xs text-rel-muted">
          {archivo}
        </code>
      </div>
      <p className="mt-1 max-w-2xl text-sm text-rel-muted">
        <ConCodigo texto={cuando} />
      </p>
      <div className="mt-3 rounded-rel-card border border-rel-border bg-rel-surface p-5">{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Datos de muestra (ejemplos, no datos de nadie)
// ---------------------------------------------------------------------------

const COLORES = [
  ["rel-primary", "bg-rel-primary", "Acción de marca, foco, selección"],
  ["rel-accent", "bg-rel-accent", "Botón principal"],
  ["rel-accent-subtle", "bg-rel-accent-subtle", "Fondo de marca suave"],
  ["rel-dark", "bg-rel-dark", "Texto principal"],
  ["rel-muted", "bg-rel-muted", "Texto secundario"],
  ["rel-border", "bg-rel-border", "Bordes"],
  ["rel-canvas", "bg-rel-canvas", "Fondo de página"],
  ["rel-surface", "bg-rel-surface", "Superficie de caja"],
  ["rel-success", "bg-rel-success", "Éxito (semántico)"],
  ["rel-warning", "bg-rel-warning", "Atención (semántico)"],
  ["rel-danger", "bg-rel-danger", "Error (semántico)"],
  ["rel-info", "bg-rel-info", "Información (semántico)"],
] as const;

const TONOS_PILL: TonoPill[] = ["exito", "atencion", "peligro", "neutro", "info", "marca"];
const TONOS_AZULEJO: TonoAzulejo[] = ["marca", "exito", "atencion", "peligro", "info", "neutro"];

type FilaMuestra = { id: string; curso: string; avance: number; estado: "Al día" | "Vence pronto" };
const FILAS: FilaMuestra[] = [
  { id: "1", curso: "Inducción en SST", avance: 100, estado: "Al día" },
  { id: "2", curso: "Trabajo en alturas", avance: 40, estado: "Vence pronto" },
  { id: "3", curso: "Manejo de extintores", avance: 75, estado: "Al día" },
];
const COLUMNAS: ColumnaTabla<FilaMuestra>[] = [
  { clave: "curso", titulo: "Curso", ordenable: true, celda: (f) => f.curso, valor: (f) => f.curso, movil: "titular" },
  { clave: "avance", titulo: "Avance", alineacion: "derecha", ordenable: true, celda: (f) => `${f.avance} %`, valor: (f) => f.avance },
  {
    clave: "estado",
    titulo: "Estado",
    celda: (f) => <Pill tono={f.estado === "Al día" ? "exito" : "atencion"}>{f.estado}</Pill>,
    valor: (f) => f.estado,
    movil: "pie",
  },
];

const ICONOS = [
  [Search, "Buscar"], [Plus, "Crear"], [Trash2, "Eliminar"], [Download, "Descargar"], [Upload, "Subir"],
  [Bell, "Avisos"], [Settings, "Ajustes"], [Users, "Personas"], [BookOpen, "Lecciones"], [FileText, "Documento"],
  [PlayCircle, "Video"], [Award, "Constancia"], [Clock, "Duración"], [Lock, "Bloqueado"], [ShieldCheck, "Evidencia"],
  [CheckCircle2, "Correcto"], [AlertTriangle, "Atención"], [XCircle, "Error"], [Info, "Información"],
] as const;

const SOMBRAS = [
  { clase: "rounded-rel-control shadow-rel-soft", nombre: "control · suave" },
  { clase: "rounded-rel-card shadow-rel-card", nombre: "tarjeta · tarjeta" },
  { clase: "rounded-rel-panel shadow-rel-floating", nombre: "panel · flotante" },
] as const;

const ENTIDADES = [
  "Alcaldía de Soacha", "Alcaldía de Bogotá", "Ecopetrol", "Gobernación de Cundinamarca", "Transmilenio S.A.",
  "Hospital San Rafael", "Universidad Nacional", "SENA", "ICBF", "Policía Nacional", "Ministerio de Trabajo",
  "Cámara de Comercio de Bogotá",
].map((n, i) => ({ valor: `e${i}`, etiqueta: n, descripcion: `NIT 90${i}.123.456` }));

const FORMAS = [
  ["curso", "Curso del participante", <EsqueletoCurso key="c" />],
  ["leccion", "Lección", <EsqueletoLeccion key="l" />],
  ["aterrizaje", "Portada de un enlace", <EsqueletoAterrizaje key="a" />],
  ["lista", "Pantalla con listado", <EsqueletoPaginaLista key="p" filas={4} />],
  ["detalle", "Detalle", <EsqueletoDetalle key="d" />],
  ["formulario", "Formulario", <EsqueletoFormulario key="f" campos={3} />],
  ["tablero", "Tablero", <EsqueletoTablero key="t" />],
] as const;

const DURACIONES = ["duration-press", "duration-exit", "duration-enter", "duration-context"] as const;

// ---------------------------------------------------------------------------
// La página
// ---------------------------------------------------------------------------

function EjemploImportacion() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <Button type="button" variant="relOutline" onClick={() => setAbierto(true)}>Abrir asistente de ejemplo</Button>
      <AsistenteImportacion
        abierto={abierto}
        alCerrar={() => setAbierto(false)}
        titulo="Importar registros"
        plantilla={{ nombre: "plantilla.csv", filas: [["Resumen", "Prioridad"]] }}
        alImportar={() => undefined}
        analizar={async () => ({
          columnas: ["Resumen", "Prioridad", "Notas internas"],
          muestra: [["Actualizar matriz", "Alta", "no va"]],
          total: 2,
          destinos: [{ clave: "titulo", etiqueta: "Resumen", requerido: true }, { clave: "prioridad", etiqueta: "Prioridad", requerido: false }],
          mapeo_sugerido: ["titulo", "prioridad", null],
        })}
        importar={async () => ({
          total: 2, correctas: 1, con_error: 1, importado: false, creadas: [],
          errores: [{ fila: 3, titulo: "Visita de campo", mensajes: ["Prioridad «Urgente»: usa Baja, Media, Alta o Crítica."] }],
        })}
      />
    </>
  );
}

function EjemploEdicionEnLinea() {
  const [resumen, setResumen] = useState("Revisar la matriz de peligros");
  const [vence, setVence] = useState("2026-12-30");
  const [persona, setPersona] = useState("7");
  const [correos, setCorreos] = useState<string[]>(["compras@cliente.com"]);
  const [normas, setNormas] = useState<string[]>(["ISO 45001"]);
  const [texto, setTexto] = useState<JSONContent | null>({
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Visita de campo y levantamiento de la matriz." }] }],
  });
  return (
    <div className="grid max-w-md gap-4">
      <CampoEnLinea etiqueta="Resumen" valor={resumen} obligatorio alGuardar={(v) => setResumen(v)} />
      <CampoEnLinea etiqueta="Fecha de vencimiento" tipo="fecha" valor={vence} alGuardar={(v) => setVence(v)} />
      <SeleccionEnLinea
        etiqueta="Persona asignada"
        opciones={[{ valor: "7", etiqueta: "Luis Freitez" }, { valor: "9", etiqueta: "Ana Pérez" }]}
        valor={persona}
        textoSinValor="Sin asignar"
        alGuardar={(v) => setPersona(v ?? "")}
      />
      <EtiquetasEnLinea
        etiqueta="Correos del cliente"
        valores={correos}
        alGuardar={setCorreos}
        validar={(v) => (/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v) ? null : `«${v}» no parece un correo.`)}
        normalizar={(v) => v.trim().toLowerCase()}
        placeholder="correo@cliente.com"
      />
      <EtiquetasEnLinea etiqueta="Normas" valores={normas} opciones={["ISO 9001", "ISO 14001", "ISO 45001"]} alGuardar={setNormas} />
      <TextoEnriquecidoEnLinea etiqueta="Descripción" valor={texto} alGuardar={setTexto} vacio="Agrega una descripción…" />
    </div>
  );
}

function EjemploSecciones() {
  const [secciones, setSecciones] = useState<SeccionDocumento[]>([
    { id: "s1", titulo: "Objetivo", obligatoria: true, contenido: { type: "doc", content: [{ type: "paragraph" }] } },
    { id: "s2", titulo: "Alcance", obligatoria: false, contenido: { type: "doc", content: [{ type: "paragraph" }] } },
  ]);
  return <SeccionesDocumento secciones={secciones} alCambiar={setSecciones} />;
}

/** Alta de ejemplo: guarda en falso para ver el estado y el cierre. */
function EjemploSeleccionDelegada() {
  const [busqueda, setBusqueda] = useState("");
  const [valor, setValor] = useState("");
  const opciones = [
    { valor: "op", etiqueta: "Operaciones", descripcion: "Atención y operación" },
    { valor: "ca", etiqueta: "Calidad", descripcion: "Mejora del servicio" },
  ];
  const filtradas = opciones.filter(o => `${o.etiqueta} ${o.descripcion}`.toLocaleLowerCase().includes(busqueda.toLocaleLowerCase()));
  const elegida = opciones.find(o => o.valor === valor);
  return <Seleccion aria-label="Ejemplo de búsqueda delegada" buscable valor={valor} alCambiar={setValor}
    alBuscar={setBusqueda} longitudMaximaBusqueda={80}
    etiquetaSeleccionada={elegida?.etiqueta} opciones={filtradas} />;
}

function EjemploSeleccionVarios() {
  const [lista, setLista] = useState(["Guardas de seguridad", "Pausas activas", "Ninguno específico"]);
  const [elegidos, setElegidos] = useState<string[]>([]);
  return (
    <div className="max-w-md">
      <Campo id="k-varios" etiqueta="Controles existentes en la fuente">
        <SeleccionVarios
          id="k-varios"
          etiqueta="Controles existentes en la fuente"
          opciones={lista}
          valores={elegidos}
          alCambiar={setElegidos}
          registrarNuevo={{
            etiqueta: "Registrar nuevo control",
            alElegir: (b) => {
              const v = b || "Control nuevo";
              setLista((l) => (l.includes(v) ? l : [...l, v]));
              setElegidos((e) => [...e, v]);
            },
          }}
        />
      </Campo>
    </div>
  );
}

function EjemploPanelEdicion() {
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  return (
    <>
      <Button type="button" variant="relOutline" onClick={() => setAbierto(true)}>
        Abrir panel de edición
      </Button>
      {abierto ? (
        <PanelEdicion abierto titulo="Nuevo registro" completo={Boolean(nombre.trim())} alCerrar={() => setAbierto(false)} alGuardar={async () => {}} alGuardado={() => setAbierto(false)}>
          <Campo id="ejemplo-edicion-nombre" etiqueta="Nombre" obligatorio>
            <Input id="ejemplo-edicion-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </Campo>
        </PanelEdicion>
      ) : null}
    </>
  );
}

/** El panel es modal: en el catálogo se abre con un botón. */
function EjemploPanelFirma() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <Button type="button" variant="relOutline" onClick={() => setAbierto(true)}>
        Abrir panel de firma
      </Button>
      {abierto ? (
        <PanelFirma abierto alCerrar={() => setAbierto(false)} documento={{ codigo: "SST-PR-001", titulo: "Documento de ejemplo", version: "1" }} rol="Aprobó" acuerdo="Texto del acuerdo de firma." alPedirCodigo={() => {}} alFirmar={() => setAbierto(false)} />
      ) : null}
    </>
  );
}

const METRICA_DEMO: FichaMetrica = { clave: "demo.cumplimiento", nombre: "Cumplimiento del plan", descripcion: "Actividades hechas frente a las que ya debían estar.", grupo: "Ejemplo", unidad: "porcentaje", formas: ["valor", "serie", "desglose"], ruta: null, sentido: "mas_es_mejor" };
const CIFRAS_DEMO: CifraCalculada[] = [
  { id: "a", tipo: "kpi", titulo: null, ancho: 1, meta: { valor: 90, sentido: "minimo" }, metrica: METRICA_DEMO, anio: 2026, estado: "ok", valor: 82.5, n: 40, contexto: "33 hechas de 40" },
  { id: "b", tipo: "kpi", titulo: null, ancho: 1, meta: null, metrica: { ...METRICA_DEMO, nombre: "Casos abiertos", unidad: "conteo" }, anio: 2026, estado: "sin_permiso" },
  { id: "c", tipo: "composicion", titulo: "Estado de las actividades", ancho: 2, meta: null, metrica: METRICA_DEMO, anio: 2026, estado: "ok", valor: 82.5, n: 40,
    desglose: [{ clave: "h", etiqueta: "Hechas", valor: 33, tono: "exito" }, { clave: "a", etiqueta: "Atrasadas", valor: 7, tono: "peligro" }] },
  { id: "d", tipo: "tendencia", titulo: "Evolución", ancho: 2, meta: null, metrica: METRICA_DEMO, anio: 2026, estado: "sin_datos", valor: null, n: 0 },
];
function DemoEditorCuadro() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <Button type="button" variant="outline" onClick={() => setAbierto(true)}>Abrir el editor de ejemplo</Button>
      {abierto ? (
        <EditorCuadro
          definicion={{ version: 1, widgets: [{ id: "a", tipo: "kpi", metrica: METRICA_DEMO.clave, titulo: null, ancho: 1, meta: null }] }}
          metricas={[METRICA_DEMO]} personalizado={false} alGuardar={async () => undefined} alCerrar={() => setAbierto(false)}
        />
      ) : null}
    </>
  );
}

export default function CatalogoUiKitPage() {
  const [scoreFocus, setScoreFocus] = useState<number | null>(null);
  const [confirmacion, setConfirmacion] = useState<TonoConfirmacion | null>(null);
  const [pestana, setPestana] = useState<string>("uno");
  const [filtro, setFiltro] = useState<string>("todos");
  const [cargaAbierta, setCargaAbierta] = useState(false);
  const [unica, setUnica] = useState("b");
  const [multiple, setMultiple] = useState<string[]>(["a"]);
  const [marcada, setMarcada] = useState(true);
  const [fecha, setFecha] = useState("");
  const [dialogo, setDialogo] = useState(false);
  const [lateral, setLateral] = useState(false);
  const [repeticion, setRepeticion] = useState(0);
  const [consulta, setConsulta] = useState("");
  const [entidad, setEntidad] = useState<string>("");
  const [forma, setForma] = useState<string>("curso");
  const [avisoAbierto, setAvisoAbierto] = useState(true);

  const escenas = (Object.keys(illustrationRegistry) as IllustrationName[]).filter((n) =>
    n.toLowerCase().includes(consulta.trim().toLowerCase())
  );

  return (
    <div className="rel-scope min-h-dvh bg-rel-canvas font-rel-body text-rel-dark">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-8 grid-cols-[minmax(0,1fr)] sm:px-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:px-8">
        <nav aria-label="Secciones del catálogo" className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-rel-muted">UI kit</p>
          <ul className="mt-3 flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
            {SECCIONES.map((s) => (
              <li key={s.id} className="shrink-0">
                <a
                  href={`#${s.id}`}
                  className="block rounded-rel-control px-3 py-2 text-sm font-semibold text-rel-dark hover:bg-rel-surface focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rel-primary"
                >
                  {s.nombre}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <main className="min-w-0 space-y-12">
          <header>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-rel-accent-ink">
              ABRIL-360 · Gestión Inteligente
            </p>
            <h1 className="mt-2 font-rel-heading text-4xl font-black leading-tight">Catálogo del UI kit</h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-rel-muted">
              Cada muestra es la pieza real. Antes de escribir una caja, un botón o un estado vacío, búscalo aquí: si
              existe, se usa. Si no existe, se crea en <code>shared/ui</code> y se suma a esta página.
            </p>
          </header>

          <Seccion
            id="fundamentos"
            titulo="Fundamentos"
            descripcion="Color, tipografía, esquinas, relieve y movimiento. Todo sale de tokens: ningún valor suelto."
          >
            <Pieza
              nombre="Color"
              archivo="src/index.css · --color-rel-*"
              cuando="Marca y semántica son familias distintas: el verde de éxito no es el turquesa de marca."
            >
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {COLORES.map(([token, clase, uso]) => (
                  <li key={token} className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={cn("h-10 w-10 shrink-0 rounded-rel-control border border-rel-border", clase)}
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{token}</span>
                      <span className="block text-xs text-rel-muted">{uso}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Pieza>
            <Pieza
              nombre="Tipografía"
              archivo="font-rel-heading · font-rel-body"
              cuando="Títulos en la fuente de encabezado; cuerpo en la de lectura. Nunca un tamaño suelto."
            >
              <p className="font-rel-heading text-4xl font-black">Título de página</p>
              <p className="mt-2 font-rel-heading text-2xl font-bold">Título de sección</p>
              <p className="mt-2 text-base">Texto de lectura a 16 px con interlineado cómodo.</p>
              <p className="mt-2 text-sm text-rel-muted">Texto de apoyo.</p>
              <p className="mt-2 text-xs font-bold uppercase tracking-[0.12em] text-rel-muted">Etiqueta de grupo</p>
            </Pieza>
            <Pieza
              nombre="Esquinas y relieve"
              archivo="esquinas rel · relieves rel"
              cuando="Tres esquinas (control, tarjeta, panel) y tres relieves (suave, tarjeta, flotante)."
            >
              <div className="flex flex-wrap gap-4">
                {SOMBRAS.map((s) => (
                  <div
                    key={s.clase}
                    className={cn("grid h-20 w-40 place-items-center bg-rel-surface text-center text-xs text-rel-muted", s.clase)}
                  >
                    {s.nombre}
                  </div>
                ))}
              </div>
            </Pieza>
            <Pieza
              nombre="Movimiento"
              archivo="--motion-* · duration-press|exit|enter|context"
              cuando="Pulsar 90 ms · salir 130 ms · entrar 220 ms · cambiar de contexto 280 ms. Curva de salida suave; rebote solo en la confirmación."
            >
              <div className="flex flex-wrap gap-3">
                {DURACIONES.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={cn(
                      "min-h-11 rounded-rel-control border border-rel-border bg-rel-surface px-4 text-sm font-semibold",
                      "transition-[background-color,scale] ease-rel-out hover:bg-rel-accent-subtle active:scale-95 motion-reduce:transition-none",
                      d
                    )}
                  >
                    {d.replace("duration-", "")}
                  </button>
                ))}
              </div>
            </Pieza>
          </Seccion>

          <Seccion
            id="acciones"
            titulo="Acciones"
            descripcion="Un solo botón principal por pantalla. El control mide 44 px; la acción de móvil, 56."
          >
            <Pieza
              nombre="Button"
              archivo="components/ui/button.tsx"
              cuando="El botón base. Las variantes `rel` son las del producto; `default`, `outline`… son las heredadas de Psicosocial. El relleno es turquesa profundo con texto blanco (4,6:1): relieve, brillo al pasar el cursor, se levanta 1 px y se hunde al pulsar."
            >
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="rel">Principal</Button>
                <Button variant="relDanger">Eliminar</Button>
                <Button variant="relOutline">Secundario</Button>
                <Button variant="link">Enlace</Button>
                <Button variant="rel" disabled>
                  Deshabilitado
                </Button>
                <Button variant="rel" size="icon" aria-label="Crear">
                  <Plus className="h-5 w-5" aria-hidden="true" />
                </Button>
              </div>
            </Pieza>
            <Pieza nombre="BotonVolver" archivo="shared/ui/BotonVolver.tsx" cuando="Regreso jerárquico antes de PageHeader, alineado con el contenido. Destino explícito; no usar margen negativo ni variante fantasma.">
              <BotonVolver a="/ui-kit#acciones">Volver al catálogo</BotonVolver>
            </Pieza>
            <Pieza
              nombre="BotonAccion"
              archivo="shared/ui/BotonAccion.tsx"
              cuando="La acción principal de una pantalla del participante: ancho completo, 56 px, para el pulgar."
            >
              <div className="max-w-sm space-y-3">
                <BotonAccion>Continuar</BotonAccion>
                <BotonAccion variante="secundaria">Volver al curso</BotonAccion>
              </div>
            </Pieza>
          </Seccion>

          <Seccion
            id="formularios"
            titulo="Formularios"
            descripcion="`Campo` pone etiqueta, ayuda y error; el control va dentro. Una pregunta por campo."
          >
            <Pieza
              nombre="Campo + Input"
              archivo="shared/ui/Campo.tsx"
              cuando="Cualquier dato de una línea. El error sale en texto, no solo en color."
            >
              <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
                <Campo id="k-nombre" etiqueta="Nombre completo" obligatorio ayuda="Como aparece en tu documento.">
                  <Input defaultValue="María Fernanda Ospina" />
                </Campo>
                <Campo id="k-correo" etiqueta="Correo" error="Escribe un correo válido, por ejemplo nombre@empresa.com">
                  <Input defaultValue="maria@" />
                </Campo>
              </div>
            </Pieza>
            <Pieza nombre="CampoTexto" archivo="shared/ui/CampoTexto.tsx"
              cuando="Texto multilínea con ayuda, contador Unicode y límite accesible.">
              <MuestraCampoTexto />
            </Pieza>
            <Pieza
              nombre="Desplegable · DatePicker · EntradaClave"
              archivo="shared/ui/Desplegable.tsx · DatePicker.tsx · EntradaClave.tsx"
              cuando="Lista corta, fecha y contraseña con ojo."
            >
              <div className="grid max-w-3xl gap-4 sm:grid-cols-3">
                <Campo id="k-sel" etiqueta="Tipo de documento">
                  <Desplegable defaultValue="CC">
                    <option value="CC">Cédula de ciudadanía</option>
                    <option value="CE">Cédula de extranjería</option>
                  </Desplegable>
                </Campo>
                <DatePicker label="Fecha" value={fecha} onChange={setFecha} />
                <Campo id="k-clave" etiqueta="Contraseña">
                  <EntradaClave defaultValue="clave-de-ejemplo" />
                </Campo>
              </div>
            </Pieza>
            <Pieza
              nombre="Seleccion (lista desplegable con búsqueda)"
              archivo="shared/ui/Seleccion.tsx"
              cuando="Muchas opciones: escribes y se acota (también por la descripción, p. ej. el NIT). Con alBuscar, el consumidor busca en el servidor y entrega opciones ya filtradas; no se filtran dos veces. longitudMaximaBusqueda limita la entrada. registrarNuevo permite crear lo que falta sin salir."
            >
              <div className="max-w-sm">
                <Campo id="k-entidad" etiqueta="Entidad contratante">
                  <Seleccion opciones={ENTIDADES} valor={entidad} alCambiar={setEntidad} placeholder="Busca una entidad" />
                </Campo>
              </div>
              <div className="mt-4 max-w-sm"><p className="mb-2 text-sm text-rel-muted">Búsqueda delegada (demostración local, sin solicitudes externas)</p><EjemploSeleccionDelegada /></div>
            </Pieza>
            <Pieza
              nombre="SeleccionVarios (varios valores de una lista, con «Registrar nuevo»)"
              archivo="shared/ui/SeleccionVarios.tsx"
              cuando="Un campo que admite varios valores de una lista larga (controles, cargos, efectos). Lo elegido queda como fichas que se quitan. Con «registrarNuevo», la primera fila de la lista crea el valor que falta sin salir de la pantalla; `Seleccion` ofrece lo mismo para un solo valor."
            >
              <EjemploSeleccionVarios />
            </Pieza>
            <Pieza
              nombre="Casilla"
              archivo="shared/ui/Casilla.tsx"
              cuando="Una afirmación que la persona confirma. Etiqueta y descripción son parte del objetivo táctil."
            >
              <Casilla
                marcada={marcada}
                alCambiar={setMarcada}
                etiqueta="He visto el video completo"
                descripcion="Con esto queda registrada tu participación."
              />
            </Pieza>
            <Pieza
              nombre="DialogoCargaMasiva"
              archivo="shared/ui/DialogoCargaMasiva.tsx"
              cuando="Cargar muchos registros desde Excel o CSV: descarga del formato, columnas, subida con validación de extensión y tamaño, y vista previa del servidor en el cuerpo."
            >
              <Button type="button" variant="outline" onClick={() => setCargaAbierta(true)}>Abrir la carga masiva</Button>
              <DialogoCargaMasiva
                abierto={cargaAbierta}
                alCerrar={() => setCargaAbierta(false)}
                antetitulo="Ejemplo"
                titulo="Cargar registros"
                descripcion="Así se ve una carga masiva."
                escena="checklist"
                plantilla={{ href: "/templates/plantilla_carga_examenes_medicos.xlsx", nombre: "formato.xlsx" }}
                columnas={[{ nombre: "C.C.", obligatoria: true, ayuda: "Cédula sin puntos." }, { nombre: "IPS", ayuda: "Opcional." }]}
                limites="Hasta 1.000 filas y 5 MB"
                alElegir={() => undefined}
              />
            </Pieza>
            <Pieza
              nombre="GrupoDeCampos"
              archivo="shared/ui/GrupoDeCampos.tsx"
              cuando="Dentro de un panel ancho: reúne por asunto los campos de un registro y los reparte en dos columnas, sin huecos."
            >
              <GrupoDeCampos titulo="Quién y con qué" apoyo="Un grupo por asunto.">
                <div className="rounded-rel-control border border-rel-border px-3 py-2 text-sm">Responsable</div>
                <div className="rounded-rel-control border border-rel-border px-3 py-2 text-sm">Recursos</div>
              </GrupoDeCampos>
            </Pieza>
            <Pieza
              nombre="OpcionesSegmentadas"
              archivo="shared/ui/OpcionesSegmentadas.tsx"
              cuando="Responder eligiendo una de 2 a 4 opciones cortas en listas de chequeo y formularios. Ocupa el ancho en columnas iguales."
            >
              <OpcionesSegmentadas
                leyenda={`Las salidas están despejadas (revisión del ${formatearDia("2026-12-18")})`}
                valor={unica}
                alCambiar={setUnica}
                opciones={[
                  { valor: "a", etiqueta: "Cumple", tono: "exito" },
                  { valor: "b", etiqueta: "No cumple", tono: "peligro" },
                ]}
              />
            </Pieza>
            <Pieza
              nombre="OpcionesExcluyentes · OpcionesMultiples"
              archivo="shared/ui/Opciones*.tsx"
              cuando="Elegir una (radio) o varias (casillas) entre pocas. Más de 7 opciones: un Desplegable."
            >
              <div className="grid gap-6 lg:grid-cols-2">
                <OpcionesExcluyentes
                  nombre="k-unica"
                  leyenda="¿Qué haces primero?"
                  valor={unica}
                  alCambiar={setUnica}
                  opciones={[
                    { valor: "a", titulo: "Ignorarlo", descripcion: "" },
                    { valor: "b", titulo: "Reportarlo", descripcion: "" },
                  ]}
                />
                <OpcionesMultiples
                  nombre="k-multi"
                  leyenda="Elementos de protección"
                  ayuda="Marca todas las que apliquen."
                  valores={multiple}
                  alCambiar={setMultiple}
                  opciones={[
                    { valor: "a", titulo: "Casco" },
                    { valor: "b", titulo: "Guantes" },
                    { valor: "c", titulo: "Gafas" },
                  ]}
                />
              </div>
            </Pieza>
          </Seccion>

          <Seccion
            id="estado"
            titulo="Estado y avisos"
            descripcion="Lo que el sistema le dice a la persona: qué pasó, qué sigue, y cómo se arregla."
          >
            <Pieza
              nombre="Aviso flotante (toast)"
              archivo="components/ui/toaster.tsx · hooks/use-toast"
              cuando="Confirma lo que acaba de pasar sin cortar el trabajo («Guardado»). Flota arriba al centro, con una barra que muestra cuánto falta: éxito 4 s, información 5 s, atención 7 s, error 9 s (más si el texto es largo; 10 s o más si trae un botón). Se detiene con el cursor o el foco encima y, en el móvil, se quita deslizándolo hacia arriba. Pulsa para verlos."
            >
              <div className="flex flex-wrap gap-3">
                <Button variant="relOutline" onClick={() => toast({ variant: "success", title: "Cambios guardados", description: "El curso quedó publicado." })}>Éxito</Button>
                <Button variant="relOutline" onClick={() => toast({ title: "Enlace copiado", description: "Ya puedes compartirlo por WhatsApp." })}>Información</Button>
                <Button variant="relOutline" onClick={() => toast({ variant: "warning", title: "Vence en 5 días", description: "Renueva la formación." })}>Atención</Button>
                <Button variant="relOutline" onClick={() => toast({ variant: "destructive", title: "No pudimos guardar", description: "Revisa tu conexión e inténtalo otra vez." })}>Error</Button>
                <Button variant="relOutline" onClick={() => toast({ variant: "success", title: "Se guardó", duration: 2500 })}>Solo título (2,5 s)</Button>
              </div>
            </Pieza>
            <Pieza
              nombre="Esqueletos con la forma de la pantalla"
              archivo="shared/ui/EsqueletoPantalla.tsx"
              cuando="Mientras carga, se dibuja la rejilla real de la pantalla (titular, tarjetas, filas) para que al llegar el contenido nada se mueva. Elige una forma."
            >
              <FiltroChips
                etiqueta="Forma"
                valor={forma}
                alCambiar={setForma}
                className="mb-5"
                opciones={FORMAS.map(([valor, etiqueta]) => ({ valor, etiqueta }))}
              />
              <div className="rounded-rel-card border border-dashed border-rel-border-strong bg-rel-canvas p-4 sm:p-6">
                {FORMAS.find(([v]) => v === forma)?.[2]}
              </div>
            </Pieza>
            <Pieza
              nombre="Pill"
              archivo="shared/ui/Pill.tsx"
              cuando="El estado de una fila o tarjeta. Seis tonos: cuatro semánticos, neutro y marca."
            >
              <div className="flex flex-wrap gap-2">
                {TONOS_PILL.map((t) => (
                  <Pill key={t} tono={t}>
                    {t}
                  </Pill>
                ))}
              </div>
            </Pieza>
            <Pieza
              nombre="SelectorEmpresa"
              archivo="shared/ui/SelectorEmpresa.tsx"
              cuando="Pasar de una empresa a otra dentro de un módulo core. Solo se pinta si hay otra empresa a la que pasar; la lista sale del servidor."
            >
              <div className="max-w-xs rounded-rel-card bg-rel-dark p-4">
                <SelectorEmpresa
                  activa={{ id: "a", nombre: "Aeropuertos del Oriente" }}
                  opciones={[
                    { id: "a", nombre: "Aeropuertos del Oriente", esPropia: true, modulos: ["CX", "SG_SST"] },
                    { id: "b", nombre: "Logística Andina", esPropia: false, modulos: ["SG_SST"] },
                    { id: "c", nombre: "Frutas del Llano", esPropia: false, modulos: ["CAPACITACIONES"] },
                  ]}
                  alElegir={() => undefined}
                />
              </div>
            </Pieza>
            <Pieza nombre="CabeceraParticipante" archivo="shared/ui/CabeceraParticipante.tsx"
              cuando="Recorridos públicos de CX y Capacitaciones. Marca horizontal del cliente con respaldo ABRIL360 y contexto sin navegación administrativa.">
              <CabeceraParticipante contexto="Encuesta" marcaEmpresa={{ nombre: "Empresa sin logo", logos: {} }} />
            </Pieza>
            <Pieza
              nombre="LogoEmpresa"
              archivo="shared/ui/LogoEmpresa.tsx"
              cuando="El logo de una empresa en el menú, el selector, constancias y páginas públicas. Elige la variante, pone una ficha blanca si el fondo es oscuro y no hay logo para él, y cae a las iniciales si falta o no carga."
            >
              <div className="flex flex-wrap items-center gap-4">
                <LogoEmpresa nombre="Aeropuertos del Oriente" tamano="lg" />
                <LogoEmpresa nombre="Empresa sin logo" respaldo={<Marca className="h-8" />} prioridad />
                <div className="rounded-rel-control bg-rel-dark p-3">
                  <LogoEmpresa nombre="Frutas del Llano" fondo="oscuro" tamano="lg" />
                </div>
              </div>
            </Pieza>
            <Pieza
              nombre="Aviso"
              archivo="shared/ui/Aviso.tsx"
              cuando="Un mensaje que merece parar la lectura. Dice qué pasó y qué hacer, sin disculparse."
            >
              <div className="space-y-3">
                <Aviso tono="exito" titulo="Asistencia registrada">
                  Tu empresa verá el registro en su matriz.
                </Aviso>
                <Aviso tono="info" titulo="Tu avance se guarda solo">
                  Puedes seguir otro día.
                </Aviso>
                <Aviso tono="atencion" titulo="Vence en 5 días">
                  Renueva la formación antes del 30.
                </Aviso>
                <Aviso tono="peligro" titulo="No pudimos enviar tus respuestas">
                  Revisa tu conexión e inténtalo otra vez.
                </Aviso>
                {avisoAbierto ? (
                  <Aviso tono="info" titulo="Este aviso se puede descartar" alCerrar={() => setAvisoAbierto(false)}>
                    Útil para novedades; un error no debería poder cerrarse.
                  </Aviso>
                ) : (
                  <Button variant="relOutline" onClick={() => setAvisoAbierto(true)}>
                    Mostrar de nuevo
                  </Button>
                )}
              </div>
            </Pieza>
            <Pieza
              nombre="EstadoVacio"
              archivo="shared/ui/EstadoVacio.tsx"
              cuando="Una lista sin nada. Dice por qué está vacía y ofrece el siguiente paso. Con ilustración solo fuera de tablas densas."
            >
              <EstadoVacio
                titulo="Aún no hay capacitaciones"
                descripcion="Crea la primera para asignarla a tu equipo."
                escena="checklist"
                accion={<Button variant="rel">Crear capacitación</Button>}
              />
            </Pieza>
            <Pieza
              nombre="Esqueleto"
              archivo="shared/ui/Esqueleto.tsx"
              cuando="Carga de una lista o tarjeta con forma conocida. No se pinta antes de 300 ms."
            >
              <div className="max-w-md space-y-3">
                <Esqueleto className="h-6 w-2/3" />
                <EsqueletoTexto lineas={3} />
              </div>
            </Pieza>
            <Pieza
              nombre="FiltroChips"
              archivo="shared/ui/FiltroChips.tsx"
              cuando="Filtrar una lista por estado, con cuenta. Es un grupo de botones con `aria-pressed`."
            >
              <FiltroChips
                etiqueta="Estado"
                valor={filtro}
                alCambiar={setFiltro}
                opciones={[
                  { valor: "todos", etiqueta: "Todos", cuenta: 12 },
                  { valor: "activos", etiqueta: "Activos", cuenta: 9, tono: "exito" },
                  { valor: "vencidos", etiqueta: "Vencidos", cuenta: 3, tono: "peligro" },
                ]}
              />
            </Pieza>
            <Pieza
              nombre="Ayuda"
              archivo="shared/ui/Ayuda.tsx"
              cuando="Una explicación que no debe ocupar sitio hasta que se pide."
            >
              <p className="flex items-center gap-2 text-sm">
                Intensidad horaria <Ayuda>Horas de formación que certifica la constancia.</Ayuda>
              </p>
            </Pieza>
          </Seccion>

          <Seccion
            id="contenedores"
            titulo="Contenedores"
            descripcion="`Caja` es la pieza más repetida: tres papeles, cuatro tonos, y una versión que responde al puntero."
          >
            <Pieza
              nombre="Caja"
              archivo="shared/ui/Caja.tsx"
              cuando="El papel decide esquina, relieve y aire juntos: `panel` se levanta, `caja` vive dentro de un panel, `fila` es de lista."
            >
              <div className="grid gap-4 md:grid-cols-3">
                <Caja papel="panel">
                  <p className="font-semibold">panel</p>
                  <p className="text-sm text-rel-muted">Una sección de la página.</p>
                </Caja>
                <Caja papel="caja" tono="hundida">
                  <p className="font-semibold">caja · hundida</p>
                  <p className="text-sm text-rel-muted">Dentro de un panel.</p>
                </Caja>
                <Caja papel="fila" tono="discontinua">
                  <p className="font-semibold">fila · discontinua</p>
                  <p className="text-sm text-rel-muted">Un hueco por llenar.</p>
                </Caja>
              </div>
            </Pieza>
            <Pieza
              nombre="Caja viva"
              archivo="shared/ui/Caja.tsx · viva"
              cuando="Solo si la caja ES la acción. Sube 8 px y la sombra crece; nunca escala. Pásale el puntero."
            >
              <Caja viva papel="panel" className="max-w-xs">
                <p className="font-semibold">Inducción en SST</p>
                <p className="text-sm text-rel-muted">Se levanta al pasar el puntero.</p>
              </Caja>
            </Pieza>
            <Pieza
              nombre="PageHeader"
              archivo="shared/ui/PageHeader.tsx"
              cuando="El encabezado de toda pantalla de administración. Una acción principal como máximo."
            >
              <PageHeader
                antetitulo="Capacitaciones"
                titulo="Cursos"
                descripcion="Crea y publica los cursos de tu empresa."
                icono={BookOpen}
                accion={
                  <Button variant="rel">
                    <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                    Nuevo curso
                  </Button>
                }
              />
            </Pieza>
            <Pieza
              nombre="IndicadorKpi"
              archivo="shared/ui/IndicadorKpi.tsx"
              cuando="Una cifra que es el punto de la pantalla. No se usa para decorar."
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <IndicadorKpi etiqueta="Cumplimiento" valor="86 %" contexto="+4 pts este mes" icono={ShieldCheck} tono="exito" />
                <IndicadorKpi etiqueta="Por vencer" valor="12" contexto="próximos 30 días" icono={Clock} tono="atencion" />
                <IndicadorKpi etiqueta="Personas" valor="248" icono={Users} />
              </div>
            </Pieza>
            <Pieza
              nombre="AzulejoIcono"
              archivo="shared/ui/AzulejoIcono.tsx"
              cuando="Un icono con su fondo de color. El tono dice lo mismo que el icono, no lo contradice."
            >
              <div className="flex flex-wrap gap-3">
                {TONOS_AZULEJO.map((t) => (
                  <AzulejoIcono key={t} icono={Award} tono={t} />
                ))}
              </div>
            </Pieza>
            <Pieza
              nombre="SeccionPlegable"
              archivo="shared/ui/SeccionPlegable.tsx"
              cuando="Un bloque largo que no todos abren. Plegado sigue montado: no se pierde lo escrito."
            >
              <SeccionPlegable titulo="Datos del curso" descripcion="Nombre, categoría y duración." abiertaPorDefecto={false}>
                <p className="text-sm text-rel-muted">El contenido anima su altura y, cerrado, no se puede enfocar.</p>
              </SeccionPlegable>
            </Pieza>
            <Pieza
              nombre="CampoEnLinea"
              archivo="shared/ui/CampoEnLinea.tsx"
              cuando="Un dato que se edita donde se lee: clic, escribir, Enter guarda y Escape cancela. Si guardar falla, el campo sigue abierto con lo escrito."
            >
              <EjemploEdicionEnLinea />
            </Pieza>
            <Pieza
              nombre="SeleccionEnLinea"
              archivo="shared/ui/SeleccionEnLinea.tsx"
              cuando="Elegir una opción de una lista y que se guarde al elegir (persona asignada, servicio, cliente). Ver el ejemplo de arriba."
            >
              <p className="text-sm text-rel-muted">Se muestra junto a CampoEnLinea en el ejemplo anterior.</p>
            </Pieza>
            <Pieza
              nombre="EtiquetasEnLinea"
              archivo="shared/ui/EtiquetasEnLinea.tsx"
              cuando="Varios valores cortos como etiquetas (correos de contacto, opciones múltiples): se agregan con Enter o coma, se pegan en lista y se quitan con ×. Ver el ejemplo de edición en línea."
            >
              <p className="text-sm text-rel-muted">Se muestra en el ejemplo de edición en línea, con correos y con opciones.</p>
            </Pieza>
            <Pieza
              nombre="TextoEnriquecidoEnLinea"
              archivo="shared/ui/TextoEnriquecidoEnLinea.tsx"
              cuando="Un texto largo con formato (títulos, listas, tablas) que se edita donde se lee, con Guardar y Cancelar. Reutiliza el editor de documentos."
            >
              <p className="text-sm text-rel-muted">Se muestra en el ejemplo de edición en línea, la descripción.</p>
            </Pieza>
            <Pieza
              nombre="AsistenteImportacion"
              archivo="shared/ui/AsistenteImportacion.tsx"
              cuando="Cargar muchos registros desde CSV: relacionar columnas, ver los errores por fila antes de guardar y descargarlos. Todo o nada."
            >
              <EjemploImportacion />
            </Pieza>
            <Pieza
              nombre="CreacionRapida"
              archivo="shared/ui/CreacionRapida.tsx"
              cuando="Crear varias cosas seguidas escribiendo el nombre y pulsando Enter, sin abrir un formulario."
            >
              <CreacionRapida etiqueta="subtarea" alCrear={async () => undefined} alCerrar={() => undefined} />
            </Pieza>
            <Pieza
              nombre="MenuOpciones"
              archivo="shared/ui/MenuOpciones.tsx"
              cuando="El «⋯» de un bloque: filtros que se marcan y acciones sueltas, sin sumar botones a la cabecera."
            >
              <MenuOpciones etiqueta="Opciones de ejemplo" filtros={[{ id: "a", texto: "Ocultar finalizadas", marcado: false, alCambiar: () => undefined }]} />
            </Pieza>
            <Pieza
              nombre="VistaEnlace"
              archivo="shared/ui/VistaEnlace.tsx"
              cuando="Una URL como lo que es (carpeta, hoja, documento) con «Abrir» y vista previa de Google bajo demanda."
            >
              <VistaEnlace url="https://drive.google.com/drive/folders/1PZYu8t7kyJ5SbU9iMyFN6pwsr9_biHGE?usp=sharing" />
            </Pieza>
          </Seccion>

          <Seccion id="navegacion" titulo="Navegación" descripcion="Moverse entre vistas de una misma pantalla.">
            <Pieza
              nombre="Pestanas"
              archivo="shared/ui/Pestanas.tsx"
              cuando="Vistas hermanas de un mismo objeto. La raya se desliza entre pestañas (280 ms)."
            >
              <Pestanas
                etiqueta="Vistas de ejemplo"
                valor={pestana}
                alCambiar={setPestana}
                pestanas={[
                  { id: "uno", nombre: "Resumen" },
                  { id: "dos", nombre: "Personas", cuenta: 24 },
                  { id: "tres", nombre: "Evidencias" },
                ]}
              >
                <p className="pt-4 text-sm text-rel-muted">Contenido de «{pestana}».</p>
              </Pestanas>
            </Pieza>
          </Seccion>

          <Seccion id="datos" titulo="Datos" descripcion="Tablas: la única forma aprobada de listar registros.">
            <Pieza
              nombre="CronogramaAnual"
              archivo="shared/ui/CronogramaAnual.tsx"
              cuando="Un año por meses: plan de trabajo, programa de capacitación, mantenimiento. En pantalla estrecha pasa a tarjetas."
            >
              <CronogramaAnual etiqueta="Ejemplo de cronograma" mesActual={5} alAbrir={() => {}} filas={[{ id: "s", titulo: "Simulacro", detalle: "Brigada", meses: { 2: "hecha", 5: "atrasada", 10: "programada" } }]} />
            </Pieza>
            <Pieza
              nombre="ListaEvidencias"
              archivo="shared/ui/ListaEvidencias.tsx"
              cuando="Lo que un requisito espera como soporte frente a lo cargado, con su vigencia."
            >
              <ListaEvidencias alAdjuntar={() => {}} alVer={() => {}} evidencias={[{ id: "1", nombre: "Política firmada", estado: "vigente" }, { id: "2", nombre: "Acta de divulgación", estado: "por_vencer", detalle: "Vence en 20 días" }, { id: "3", nombre: "Informe de mediciones", estado: "falta" }]} />
            </Pieza>
            <Pieza
              nombre="FilaCumplimiento"
              archivo="shared/ui/FilaCumplimiento.tsx"
              cuando="Un requisito del mapa. Definiciones, políticas y designaciones se marcan (distingue lo declarado de lo demostrado); matrices, inspecciones y demás se muestran sin check, con FilaRequisitoGestionado."
            >
              <FilaCumplimiento codigo="2.1.1" titulo="Política de SST" seDemuestraCon="Política firmada y divulgada" estado="listo_sin_soporte" alMarcar={() => {}} alGestionarSoporte={() => {}} />
              <FilaRequisitoGestionado codigo="4.2.4" titulo="Inspecciones con el COPASST" seDemuestraCon="Inspección firmada y hallazgos" comoSeGestiona="Inspección o verificación" />
            </Pieza>
            <Pieza
              nombre="ListaEnlaces"
              archivo="shared/ui/ListaEnlaces.tsx"
              cuando="Respaldos registrados: direcciones externas (abre en otra pestaña) o documentos del propio sistema (abre dentro de la plataforma, con su estado de hoy); permite retirar. Para archivos con vencimiento, ListaEvidencias."
            >
              <ListaEnlaces enlaces={[{ id: "1", titulo: "Carpeta de actas", url: "https://example.com/actas", detalle: "Agregado el 3 mar 2026" }]} alRetirar={() => {}} />
            </Pieza>
            <Pieza
              nombre="MapaCalor"
              archivo="shared/ui/MapaCalor.tsx"
              cuando="Dos escalas cruzadas (probabilidad y consecuencia) con cuántos registros caen en cada cruce. El nivel de cada celda lo decide quien la usa."
            >
              <MapaCalor
                ejeFilas="Probabilidad"
                ejeColumnas="Consecuencia"
                filas={["Alta", "Baja"]}
                columnas={["Leve", "Grave"]}
                celda={(f, c) => (f === 0 && c === 1 ? { cuenta: 3, tono: "critico", nivel: "Crítico" } : { cuenta: f + c, tono: "medio", nivel: "Medio" })}
                alElegir={() => {}}
                leyenda={[{ tono: "medio", nivel: "Medio" }, { tono: "critico", nivel: "Crítico" }]}
              />
            </Pieza>
            <Pieza
              nombre="EncabezadoDocumento"
              archivo="shared/ui/EncabezadoDocumento.tsx"
              cuando="La cabecera calculada de todo documento controlado: código, versión, vigencia y estado."
            >
              <EncabezadoDocumento empresa="Empresa de ejemplo" tipo="Procedimiento" titulo="Inspecciones de seguridad" codigo="SST-PR-001" version="2" estado="vigente" vigencia="15 ene 2026" />
            </Pieza>
            <Pieza
              nombre="EditorDocumento"
              archivo="shared/ui/EditorDocumento.tsx"
              cuando="Redactar una sección de un documento controlado, con tablas y datos automáticos. Guarda JSON, no HTML."
            >
              <EditorDocumento etiqueta="Ejemplo de editor" valor={{ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Escribe aquí." }] }] }} datos={[{ clave: "razon_social", etiqueta: "Razón social", valor: "Empresa de ejemplo" }]} />
            </Pieza>
            <Pieza
              nombre="FlujoFirmas"
              archivo="shared/ui/FlujoFirmas.tsx"
              cuando="Quién elaboró, revisó y aprobó, y a quién le toca."
            >
              <FlujoFirmas alFirmar={() => {}} pasos={[{ id: "1", rol: "Elaboró", persona: "Persona de ejemplo", cargo: "Profesional SG-SST", estado: "firmado", fecha: "28 nov 2026" }, { id: "2", rol: "Aprobó", persona: "Otra persona", cargo: "Representante legal", estado: "turno" }]} />
            </Pieza>
            <Pieza
              nombre="PanelFirma"
              archivo="shared/ui/PanelFirma.tsx"
              cuando="Firmar una versión exacta: acuerdo de firma y código de un solo uso. Se monta solo mientras se firma."
            >
              <EjemploPanelFirma />
            </Pieza>
            <Pieza
              nombre="SeccionesDocumento"
              archivo="shared/ui/SeccionesDocumento.tsx"
              cuando="El cuerpo de un documento controlado: índice que se reordena y una sección abierta a la vez."
            >
              <EjemploSecciones />
            </Pieza>
            <Pieza
              nombre="BuscadorListado"
              archivo="shared/ui/BuscadorListado.tsx"
              cuando="Buscar en un listado paginado por el servidor. Va en la cabecera de TablaDatos."
            >
              <BuscadorListado etiqueta="Buscar curso" alBuscar={() => {}} estado={{ soloActivos: true, alCambiar: () => {} }} />
            </Pieza>
            <Pieza
              nombre="ErrorDeCarga"
              archivo="shared/ui/ErrorDeCarga.tsx"
              cuando="Un listado o una lista de opciones no cargó: motivo y reintento."
            >
              <ErrorDeCarga mensaje="El servidor no respondió." reintentar={() => {}} />
            </Pieza>
            <Pieza
              nombre="TablaDatos"
              archivo="shared/ui/TablaDatos.tsx"
              cuando="Ordenar, paginar y pasar a tarjetas en móvil. Sin ilustraciones dentro; el vacío sí puede llevarla."
            >
              <TablaDatos
                filas={FILAS}
                columnas={COLUMNAS}
                claveFila={(f) => f.id}
                etiquetaTabla="Cursos de ejemplo"
                etiquetaElemento="cursos"
                ordenInicial={{ clave: "curso" }}
              />
            </Pieza>
          </Seccion>

          <Seccion
            id="reportes"
            titulo="Reportes y tableros"
            descripcion="Orden de lectura: filtros, cifras que importan, tendencia y composición, hallazgos con evidencia y, al final, las tablas."
          >
            <Pieza
              nombre="BarraFiltros · FiltrosActivos"
              archivo="shared/ui/reporte/FiltrosReporte.tsx"
              cuando="Tres filtros a la vista, el resto en un panel y cada filtro activo como ficha que se quita."
            >
              <div className="grid gap-3">
                <BarraFiltros activosAvanzados={1} avanzados={<p className="text-sm">Filtros secundarios.</p>}>
                  <label className="grid gap-1 text-xs font-semibold text-rel-muted">
                    Período
                    <Desplegable>
                      <option>Todo el período</option>
                    </Desplegable>
                  </label>
                </BarraFiltros>
                <FiltrosActivos fichas={[{ clave: "sede", etiqueta: "Sede: Norte", alQuitar: () => {} }]} alLimpiar={() => {}} />
              </div>
            </Pieza>
            <Pieza
              nombre="IndicadorKpi con variación"
              archivo="shared/ui/IndicadorKpi.tsx"
              cuando="La cifra, su muestra y cuánto cambió frente a una referencia nombrada. Cuatro tarjetas como mucho."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <IndicadorKpi
                  etiqueta="NPS relacional"
                  valor="+22,86"
                  contexto="n=70 respuestas"
                  variacion={{ texto: "+8,00 puntos frente al periodo anterior", sentido: "sube", favorable: true }}
                  accion={{ etiqueta: "Cómo se calcula", alActivar: () => {} }}
                />
                <IndicadorKpi etiqueta="CSAT" valor="Sin datos" contexto="Muestra insuficiente: n=3, mínimo 5" />
              </div>
            </Pieza>
            <Pieza
              nombre="LineaTemporal"
              archivo="shared/ui/reporte/LineaTemporal.tsx"
              cuando="Evolución sobre escala fija. El periodo sin muestra corta la línea."
            >
              <LineaTemporal
                etiqueta="Evolución de ejemplo"
                dominio={[-100, 100]}
                formatear={(v) => formatearCifra(v, { signo: true, decimales: 0 })}
                puntos={[
                  { clave: "1", etiqueta: "ago", valor: -20, n: 18 },
                  { clave: "2", etiqueta: "sep", valor: 18, n: 31 },
                  { clave: "3", etiqueta: "oct", valor: null, n: 2 },
                  { clave: "4", etiqueta: "nov", valor: 43, n: 30 },
                ]}
              />
            </Pieza>
            <Pieza
              nombre="MiniTendencia"
              archivo="shared/ui/reporte/MiniTendencia.tsx"
              cuando="La forma de una serie dentro de una tarjeta, con la meta punteada. Sin ejes."
            >
              <div className="max-w-xs">
                <MiniTendencia etiqueta="Frecuencia de ejemplo" valores={[2.1, 1.4, null, 1.9, 0.8]} meta={1} />
              </div>
            </Pieza>
            <Pieza
              nombre="TarjetaIndicador"
              archivo="shared/ui/reporte/TarjetaIndicador.tsx"
              cuando="Rejilla de indicadores con meta: estado, cifra, tendencia y un clic a la ficha."
            >
              <div className="max-w-xs">
                <TarjetaIndicador nombre="Frecuencia de ejemplo" estado={{ texto: "En meta", tono: "exito" }} valor="0,7" referencia="meta máx. 1" serie={[2.1, 1.4, null, 0.7]} meta={1} etiquetaSerie="Frecuencia de ejemplo" pie="Resultado · Calculado" alAbrir={() => {}} />
              </div>
            </Pieza>
            <Pieza
              nombre="CuadroDeMando"
              archivo="shared/ui/cuadro/CuadroDeMando.tsx"
              cuando="Un tablero de cifras parametrizable: la rejilla recibe cifras ya calculadas por el servidor y las coloca."
            >
              <CuadroDeMando cifras={CIFRAS_DEMO} etiqueta="las cifras de ejemplo" />
            </Pieza>
            <Pieza
              nombre="CifraDelCuadro"
              archivo="shared/ui/cuadro/CifraDelCuadro.tsx"
              cuando="Una sola cifra de un cuadro, dibujada según su tipo (kpi, tendencia, composición o ranking). Dice sin permiso, error y sin datos con dibujo."
            >
              <CifraDelCuadro cifra={CIFRAS_DEMO[0]} />
            </Pieza>
            <Pieza
              nombre="EditorCuadro"
              archivo="shared/ui/cuadro/EditorCuadro.tsx"
              cuando="El panel para que cada empresa arme su tablero: elegir cifras del catálogo, tipo, ancho, meta y orden."
            >
              <DemoEditorCuadro />
            </Pieza>
            <div className="grid min-w-0 gap-4 lg:grid-cols-2">
              <Pieza
                nombre="ComposicionBarra"
                archivo="shared/ui/reporte/ComposicionBarra.tsx"
                cuando="Partes de un total, con cantidad y porcentaje. En vez de dona."
              >
                <ComposicionBarra
                  etiqueta="Composición de ejemplo"
                  segmentos={[
                    { clave: "p", etiqueta: "Promotores", valor: 36, tono: "exito" },
                    { clave: "s", etiqueta: "Pasivos", valor: 14, tono: "neutro" },
                    { clave: "d", etiqueta: "Detractores", valor: 20, tono: "peligro" },
                  ]}
                />
                <div className="mt-5">
                  <ComposicionBarra compacta etiqueta="Composición compacta de ejemplo" segmentos={[
                    { clave: "positivo", etiqueta: "Positivo", valor: 12, tono: "exito" },
                    { clave: "negativo", etiqueta: "Negativo", valor: 5, tono: "peligro" },
                    { clave: "neutro", etiqueta: "Neutro", valor: 3, tono: "neutro" },
                  ]} />
                </div>
              </Pieza>
              <Pieza
                nombre="Histograma"
                archivo="shared/ui/reporte/Histograma.tsx"
                cuando="Cuántas respuestas cayeron en cada punto de una escala."
              >
                <Histograma
                  etiqueta="Distribución de ejemplo"
                  barras={[3, 6, 11, 17, 22].map((valor, i) => ({ clave: String(i + 1), etiqueta: String(i + 1), valor }))}
                />
              </Pieza>
            </div>
            <Pieza
              nombre="BarrasClasificadas"
              archivo="shared/ui/reporte/BarrasClasificadas.tsx"
              cuando="Comparar segmentos de una dimensión sobre la misma escala; la fila puede filtrar."
            >
              <BarrasClasificadas
                etiqueta="Sedes de ejemplo"
                dominio={[-100, 100]}
                formatear={(v) => formatearCifra(v, { signo: true })}
                alElegir={() => {}}
                filas={[
                  { clave: "a", nombre: "Terminal de carga", valor: -15, detalle: "n=20 respuestas", tono: "peligro" },
                  { clave: "b", nombre: "Terminal de pasajeros", valor: 26, detalle: "n=50 respuestas" },
                  { clave: "c", nombre: "Sede nueva", valor: null, detalle: "Muestra insuficiente: n=2" },
                ]}
              />
              <div className="mt-5 max-w-sm">
                <BarrasClasificadas compacta etiqueta="Temas en panel estrecho" dominio={[0, 100]} formatear={v => `${v} %`}
                  porPagina={2} etiquetaElemento="temas"
                  filas={[
                    { clave: "atencion", nombre: "Atención del personal", valor: 60, detalle: "12 de 20 comentarios" },
                    { clave: "aseo", nombre: "Aseo", valor: 35, detalle: "7 de 20 comentarios" },
                    { clave: "demora", nombre: "Demoras", valor: 20, detalle: "4 de 20 comentarios" },
                  ]}
                />
              </div>
            </Pieza>
            <Pieza
              nombre="Mancuerna"
              archivo="shared/ui/reporte/Mancuerna.tsx"
              cuando="Dos o tres grupos por concepto; la distancia entre marcas es la brecha."
            >
              <Mancuerna
                etiqueta="Factores de ejemplo"
                dominio={[1, 5]}
                formatear={(v) => formatearCifra(v)}
                series={[
                  { clave: "p", nombre: "Promotores", tono: "exito" },
                  { clave: "d", nombre: "Detractores", tono: "peligro" },
                ]}
                filas={[{ clave: "1", nombre: "Limpieza", resumen: "Brecha 2,82", puntos: { p: { valor: 4.42, n: 18 }, d: { valor: 1.6, n: 10 } } }]}
              />
            </Pieza>
            <Pieza
              nombre="HallazgoClave · DatosDeGrafica"
              archivo="shared/ui/reporte/HallazgoClave.tsx"
              cuando="Una frase con su evidencia (shared/ui/reporte/DatosDeGrafica.tsx guarda la tabla que la respalda)."
            >
              <HallazgoClave icono={ShieldCheck} titulo="Limpieza es donde más se separan los grupos" accion={{ etiqueta: "Ver la evidencia", alActivar: () => {} }}>
                Promotores 4,42 frente a detractores 1,60. Es una asociación, no prueba de causa.
              </HallazgoClave>
              <HallazgoClave compacto icono={ShieldCheck} titulo="El mismo hallazgo, como fila de un panel" accion={{ etiqueta: "Ver la evidencia", alActivar: () => {} }}>
                Varios caben en una lista sin una caja por cada uno.
              </HallazgoClave>
              <DatosDeGrafica>
                <p className="text-sm text-rel-muted">Aquí va un `TablaDatos` con `pieSoloSiExcede`.</p>
              </DatosDeGrafica>
            </Pieza>
          </Seccion>

          <Seccion id="carga-modulo" titulo="Carga de módulos" descripcion="Espera global con identidad, actividad y movimiento reducido. Sin porcentajes ni duración inventados.">
            <Pieza nombre="CargaModulo" archivo="shared/ui/CargaModulo.tsx" cuando="Suspense de rutas; la carga de datos conserva sus esqueletos específicos."><CargaModulo compacta /></Pieza>
          </Seccion>
          <Seccion id="edicion-compacta" titulo="Edición compacta y preview" descripcion="Apertura exclusiva sin perder formularios y viewport real para simular componentes compartidos.">
            <Pieza nombre="GrupoSeccionesPlegables" archivo="shared/ui/SeccionPlegable.tsx" cuando="Una pregunta abierta a la vez, conservando el borrador y el foco de teclado.">
              <GrupoSeccionesPlegables inicial="uno"><div className="space-y-3"><SeccionPlegable idGrupo="uno" titulo="Pregunta uno"><p>Editor de la primera pregunta.</p></SeccionPlegable><SeccionPlegable idGrupo="dos" titulo="Pregunta dos"><p>Al abrir esta se cierra la primera.</p></SeccionPlegable></div></GrupoSeccionesPlegables>
            </Pieza>
            <Pieza nombre="VistaPreviaDispositivo" archivo="shared/ui/VistaPreviaDispositivo.tsx" cuando="Renderizar componentes reales dentro de 390 px, con su propio scroll y media queries."><VistaPreviaDispositivo alto={260}><CargaModulo compacta /></VistaPreviaDispositivo></Pieza>
          </Seccion>
          <Seccion id="focus" titulo="Focus Experience · piloto" descripcion="Escalas neutrales por ancho del contenedor, progreso de respuestas y motion con movimiento reducido. Dos bandas requieren validación de usabilidad antes de adopción general.">
            <Pieza nombre="ScoreRail" archivo="shared/ui/ScoreRail.tsx" cuando="Escala numérica controlada; sin preselección ni clasificación de la opinión.">
              <FocusQuestion><h3 id="focus-demo" className="mb-4 font-rel-heading text-xl font-semibold">¿Qué tan probable es que recomiendes el servicio?</h3>
                <ScoreRail nombre="focus-demo" labelledBy="focus-demo" valores={Array.from({length: 11}, (_, i) => i)} valor={scoreFocus} alCambiar={setScoreFocus} minimo="Nada probable" maximo="Muy probable" />
              </FocusQuestion>
            </Pieza>
            <Pieza nombre="FocusProgress · FocusQuestion" archivo="shared/ui/FocusExperience.tsx" cuando="Separa posición de preguntas respondidas; entrada suave sin duplicar contenido interactivo.">
              <FocusProgress actual={0} total={4} respondidas={scoreFocus === null ? 0 : 1} />
            </Pieza>
          </Seccion>
          <Seccion id="progreso" titulo="Progreso" descripcion="Dónde voy y cómo voy. Tres piezas, cada una con su pregunta.">
            <Pieza
              nombre="BarraProgreso · AnilloProgreso"
              archivo="shared/ui/Progreso.tsx"
              cuando="«Cuánto»: un porcentaje continuo."
            >
              <div className="flex flex-wrap items-center gap-8">
                <AnilloProgreso valor={0.6} etiqueta="Avance de ejemplo" tamano={96} />
                <BarraProgreso valor={0.6} etiqueta="Avance de ejemplo" mostrarPorcentaje className="w-64" />
              </div>
            </Pieza>
            <Pieza
              nombre="PasosCurso"
              archivo="shared/ui/PasosCurso.tsx"
              cuando="«Cuántos y cuál»: una raya por paso, con su estado también en texto."
            >
              <PasosCurso
                etiqueta="Partes de la lección"
                className="max-w-md"
                pasos={["hecho", "hecho", "actual", "pendiente", "pendiente"]}
              />
            </Pieza>
            <Pieza
              nombre="NumeroQueCuenta"
              archivo="shared/ui/NumeroQueCuenta.tsx"
              cuando="UNA cifra que es el resultado de lo que la persona acaba de hacer. Respeta movimiento reducido."
            >
              <div className="flex items-center gap-4">
                <p key={repeticion} className="font-rel-heading text-4xl font-black tabular-nums">
                  <NumeroQueCuenta valor={86} sufijo=" %" />
                </p>
                <Button variant="relOutline" onClick={() => setRepeticion((r) => r + 1)}>
                  Repetir
                </Button>
              </div>
            </Pieza>
          </Seccion>

          <Seccion
            id="tareas"
            titulo="Tareas y tableros"
            descripcion="Lista, tablero y detalle sobre un modelo común (`TareaVista`). Se adapta el dominio una vez y se recibe todo. Arrastra una tarjeta, ábrela, cambia de vista; mover a un estado que cierra una decisión pide motivo."
          >
            <Pieza
              nombre="VistaTareas · Tablero · ListaTareas · PanelTarea · DialogoTransicion"
              archivo="shared/ui/tablero/"
              cuando="Para Licitaciones y para cualquier gestor de tareas. Datos de ejemplo con la forma de Licitaciones; la receta de adaptación está en `pages/dev/DemoTablero.tsx`."
            >
              <DemoTablero />
            </Pieza>
          </Seccion>

          <Seccion
            id="superposiciones"
            titulo="Superposiciones"
            descripcion="Diálogo para decidir; panel lateral para llenar un formulario sin perder el contexto."
          >
            <Pieza
              nombre="PanelEdicion"
              archivo="shared/ui/PanelEdicion.tsx"
              cuando="Crear o editar un registro: guardar una vez, no cerrar a medias y mostrar el motivo del servidor."
            >
              <EjemploPanelEdicion />
            </Pieza>
            <Pieza
              nombre="DialogoCasa · PanelLateral"
              archivo="shared/ui/DialogoCasa.tsx · PanelLateral.tsx"
              cuando="Diálogo: una decisión corta. Panel: crear o editar algo con varios campos."
            >
              <div className="flex flex-wrap gap-3">
                <Button variant="relOutline" onClick={() => setDialogo(true)}>
                  Abrir diálogo
                </Button>
                <Button variant="relOutline" onClick={() => setLateral(true)}>
                  Abrir panel lateral
                </Button>
              </div>
              <DialogoCasa
                abierto={dialogo}
                alCerrar={() => setDialogo(false)}
                titulo="¿Archivar este curso?"
                descripcion="Dejará de aparecer en las asignaciones nuevas."
                tono="aviso"
                acciones={
                  <>
                    <Button variant="relOutline" onClick={() => setDialogo(false)}>
                      Cancelar
                    </Button>
                    <Button variant="rel" onClick={() => setDialogo(false)}>
                      Archivar
                    </Button>
                  </>
                }
              />
              <PanelLateral
                abierto={lateral}
                alCerrar={() => setLateral(false)}
                titulo="Nuevo curso"
                descripcion="Datos básicos."
                acciones={
                  <Button variant="rel" onClick={() => setLateral(false)}>
                    Guardar
                  </Button>
                }
              >
                <Campo id="k-curso" etiqueta="Nombre del curso">
                  <Input />
                </Campo>
              </PanelLateral>
            </Pieza>
          </Seccion>

          <Seccion
            id="confirmaciones"
            titulo="Confirmaciones"
            descripcion="La pregunta «¿seguro?» antes de una acción que cambia algo. El tono dice la gravedad; en móvil sube como hoja, en escritorio es una tarjeta centrada."
          >
            <Pieza
              nombre="DialogoConfirmacion"
              archivo="shared/ui/DialogoConfirmacion.tsx"
              cuando="Cerrar, revocar, anular, desactivar, publicar. Peligro si no se puede deshacer; atención si tiene consecuencias; neutro si es reversible."
            >
              <div className="flex flex-wrap gap-3">
                <Button variant="relOutline" onClick={() => setConfirmacion("peligro")}>Peligro</Button>
                <Button variant="relOutline" onClick={() => setConfirmacion("atencion")}>Atención</Button>
                <Button variant="relOutline" onClick={() => setConfirmacion("neutro")}>Neutro</Button>
              </div>
              <DialogoConfirmacion
                abierto={confirmacion !== null}
                alCerrar={() => setConfirmacion(null)}
                tono={confirmacion ?? "atencion"}
                titulo={confirmacion === "peligro" ? "¿Revocar este enlace?" : confirmacion === "neutro" ? "Activar punto" : "¿Cerrar la asignación?"}
                descripcion="Deja de admitir inscripciones nuevas. Quien ya empezó puede terminar, y los enlaces repartidos siguen vivos hasta que se revoquen."
                etiquetaConfirmar={confirmacion === "peligro" ? "Revocar enlace" : "Confirmar"}
                alConfirmar={() => setConfirmacion(null)}
              />
            </Pieza>
          </Seccion>


          <Seccion
            id="ambiente"
            titulo="Ambiente"
            descripcion="ABRIL Ambient: la capa decorativa detrás del contenido. Formas sin fondo ni texto, que se adaptan al tema. Solo en cabeceras de entrada, pantallas de bienvenida y carga; nunca en tablas, matrices ni formularios densos."
          >
            <Pieza
              nombre="Ambiente / SuperficieAmbiente"
              archivo="shared/ui/ambiente/Ambiente.tsx · shared/ui/ambiente/formas.tsx"
              cuando="Eliges una composición por NOMBRE; la posición y el tamaño responsive viven en el registro. `sutil` para superficies con texto, `media` para cabeceras y entradas. Tamaño real: redimensiona la ventana para ver el comportamiento móvil."
            >
              <div className="grid gap-4 md:grid-cols-2">
                {COMPOSICIONES_AMBIENTE.map((c) => (
                  <div key={c} className="space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-rel-muted">{c}</p>
                    <SuperficieAmbiente composicion={c} intensidad="media" className="min-h-40 rounded-rel-card border border-rel-border bg-rel-surface p-5">
                      <p className="font-rel-heading text-lg font-bold">Título de la superficie</p>
                      <p className="mt-1 max-w-xs text-sm text-rel-muted">El texto va por encima y conserva su contraste.</p>
                    </SuperficieAmbiente>
                  </div>
                ))}
              </div>
            </Pieza>
            <Pieza
              nombre="Sobre superficie oscura"
              archivo="shared/ui/ambiente/Ambiente.tsx · sobreOscuro"
              cuando="La cabecera institucional es oscura aunque el tema sea claro: `sobreOscuro` cambia los cuatro tonos a su versión oscura."
            >
              <div className="relative isolate overflow-hidden rounded-rel-card bg-rel-dark p-6 text-white">
                <Ambiente composicion="orbita" intensidad="media" sobreOscuro />
                <p className="font-rel-heading text-xl font-black">Cabecera institucional</p>
                <p className="mt-1 max-w-sm text-sm text-white/75">Anillos recortados por el borde, sin scroll horizontal en móvil.</p>
              </div>
            </Pieza>
          </Seccion>
          <Seccion
            id="ilustraciones"
            titulo="Ilustraciones"
            descripcion="Se piden por nombre al registro, nunca por ruta. Solo con intención: ayudan a entender un estado, no rellenan."
          >
            <div>
              <label htmlFor="k-buscar" className="text-sm font-semibold">
                Buscar por nombre
              </label>
              <Input
                id="k-buscar"
                value={consulta}
                onChange={(e) => setConsulta(e.target.value)}
                placeholder="Ej.: evaluation, certificate…"
                className="mt-1 max-w-sm"
              />
              <p className="mt-2 text-xs text-rel-muted" aria-live="polite">
                {escenas.length} de {Object.keys(illustrationRegistry).length} escenas
              </p>
            </div>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {escenas.map((n) => (
                <li key={n}>
                  <Caja papel="caja" aire="ajustado" className="h-full">
                    <IllustrationSurface tone="lavender" className="aspect-square p-2">
                      <Illustration name={n} size="full" decorative className="h-full" />
                    </IllustrationSurface>
                    <p className="mt-2 break-all text-xs font-semibold">{n}</p>
                    <p className="text-[11px] text-rel-muted">{illustrationRegistry[n].variant}</p>
                  </Caja>
                </li>
              ))}
            </ul>
          </Seccion>

          <Seccion
            id="iconos"
            titulo="Iconos"
            descripcion="Una sola librería (Lucide). Decorativo: aria-hidden. Informativo: con nombre accesible. El color lo da el significado, no el gusto."
          >
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
              {ICONOS.map(([Icono, nombre]) => (
                <li
                  key={nombre}
                  className="flex flex-col items-center gap-2 rounded-rel-card border border-rel-border bg-rel-surface p-4 text-center"
                >
                  <Icono className="h-5 w-5 text-rel-primary" aria-hidden="true" />
                  <span className="text-xs text-rel-muted">{nombre}</span>
                </li>
              ))}
            </ul>
          </Seccion>
        </main>
      </div>
    </div>
  );
}

function MuestraCampoTexto() {
  const [texto, setTexto] = useState("");
  return <CampoTexto id="kit-texto-libre" etiqueta="Comentario opcional" valor={texto} alCambiar={setTexto} maxCaracteres={1000} ayuda="Texto con contador y límite accesible." />;
}
