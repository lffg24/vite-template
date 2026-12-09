// Registro de la matriz de peligros por contexto. Maqueta: datos de ejemplo, nada se guarda.
//
// Qué propone, frente al formulario actual:
//   1. Un registro grande, ordenado por los grupos del formato (dónde y qué se hace,
//      peligro, controles existentes, valoración, criterios, intervención).
//   2. Todo campo repetible se ELIGE de una lista de la empresa, con búsqueda; la
//      primera fila es «Registrar nuevo…» y deja crear el valor sin salir.
//   3. «Guardar y agregar otro en este contexto»: proceso, zona, actividad y tarea
//      se piden una vez y se reutilizan para los peligros siguientes.
//   4. La matriz se lee agrupada: proceso › zona › actividad › tarea.
import { useMemo, useState } from "react";
import { Plus, ShieldAlert, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Caja } from "@/shared/ui/Caja";
import { Campo } from "@/shared/ui/Campo";
import { Desplegable } from "@/shared/ui/Desplegable";
import { DialogoCasa } from "@/shared/ui/DialogoCasa";
import { PageHeader } from "@/shared/ui/PageHeader";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { Pill, type TonoPill } from "@/shared/ui/Pill";
import { Seleccion } from "@/shared/ui/Seleccion";
import { SeccionPlegable } from "@/shared/ui/SeccionPlegable";

import { CLASIFICACION } from "./clasificacion";
import { GTC45, valorar, type NivelRiesgo } from "./valoracion";

const TONO: Record<NivelRiesgo, TonoPill> = { I: "peligro", II: "peligro", III: "atencion", IV: "exito" };
const JERARQUIA = ["Eliminación", "Sustitución", "Control de ingeniería", "Control administrativo", "Elemento de protección"];

// Listas de la empresa. En el producto salen del servidor y cada una se administra aquí mismo.
const CATALOGOS_INICIALES: Record<string, string[]> = {
  proceso: ["Producción", "Mantenimiento", "Logística", "Administración"],
  zona: ["Planta de producción", "Bodega", "Oficinas", "Patio de maniobras"],
  actividad: ["Alimentar la prensa", "Empaque manual", "Cambio de luminarias", "Cargue de camiones", "Trabajo en computador"],
  tarea: ["Subir a la escalera", "Apilar cajas", "Digitar", "Atender público"],
  descripcion: ["Atrapamiento en partes móviles", "Movimientos repetitivos de miembros superiores", "Caída desde altura", "Postura prolongada sentado"],
  efectos: ["Amputación", "Alteraciones osteomusculares", "Fracturas, politraumatismos", "Fatiga visual"],
  peor: ["Amputación", "Patología osteomuscular", "Muerte por caída", "Fatiga visual"],
  vinculacion: ["Propios", "Contratistas", "Propios y contratistas", "Visitantes o residentes"],
  cargo: ["Operario de producción", "Auxiliar de bodega", "Técnico de mantenimiento", "Auxiliar administrativo"],
  fuente: ["Guardas de seguridad", "Mantenimiento preventivo", "Ninguno específico"],
  medio: ["Demarcación de zonas", "Iluminación adicional", "Ninguno específico"],
  persona: ["Pausas activas", "Capacitación en el procedimiento", "Ninguno específico"],
  ...Object.fromEntries(JERARQUIA.map((j) => [`j:${j}`, ["Cortina de luz", "Pausas activas", "Capacitación en el procedimiento", "Guantes antideslizantes"]])),
};

const ETIQUETA_NUEVO: Record<string, string> = {
  proceso: "Registrar nuevo proceso o área", zona: "Registrar nueva zona o lugar", actividad: "Registrar nueva actividad", tarea: "Registrar nueva tarea",
  descripcion: "Registrar nuevo peligro", efectos: "Registrar nuevos efectos", peor: "Registrar nueva consecuencia", vinculacion: "Registrar nuevo tipo",
  cargo: "Registrar nuevo cargo", fuente: "Registrar nuevo control", medio: "Registrar nuevo control", persona: "Registrar nuevo control",
};

type Registro = {
  proceso: string; zona: string; actividad: string; tarea: string; rutinaria: boolean;
  clase: string; tipo: string; descripcion: string; efectos: string;
  fuente: string[]; medio: string[]; persona: string[];
  deficiencia: number; exposicion: number; consecuencia: number;
  cargos: string[]; expuestos: number; vinculacion: string; peor: string; requisito: boolean;
  intervencion: Record<string, string[]>;
};
const CLASES = Object.keys(CLASIFICACION);
const NUEVO = (c?: Partial<Registro>): Registro => ({
  proceso: "", zona: "", actividad: "", tarea: "", rutinaria: true, clase: CLASES[0], tipo: "", descripcion: "", efectos: "",
  fuente: [], medio: [], persona: [], deficiencia: 2, exposicion: 2, consecuencia: 10, cargos: [], expuestos: 1, vinculacion: "Propios", peor: "", requisito: false,
  intervencion: {}, ...c,
});
const EJEMPLOS: Registro[] = [
  NUEVO({ proceso: "Producción", zona: "Planta de producción", actividad: "Alimentar la prensa", tarea: "Apilar cajas", clase: "Condiciones de seguridad", tipo: "Mecánico", descripcion: "Atrapamiento en partes móviles", efectos: "Amputación", deficiencia: 6, exposicion: 3, consecuencia: 60, cargos: ["Operario de producción"], expuestos: 6 }),
  NUEVO({ proceso: "Producción", zona: "Planta de producción", actividad: "Alimentar la prensa", tarea: "Apilar cajas", clase: "Biomecánico", tipo: "Movimiento repetitivo", descripcion: "Movimientos repetitivos de miembros superiores", efectos: "Alteraciones osteomusculares", deficiencia: 2, exposicion: 3, consecuencia: 10, cargos: ["Operario de producción"], expuestos: 6 }),
  NUEVO({ proceso: "Administración", zona: "Oficinas", actividad: "Trabajo en computador", tarea: "Digitar", clase: "Biomecánico", tipo: "Postura", descripcion: "Postura prolongada sentado", efectos: "Fatiga visual", deficiencia: 2, exposicion: 4, consecuencia: 10, cargos: ["Auxiliar administrativo"], expuestos: 3 }),
];

/** Elegir de la lista de la empresa, con búsqueda y «Registrar nuevo» al inicio. */
function CampoLista({ id, etiqueta, campo, catalogo, valor, alCambiar, pedirNuevo, ayuda }: {
  id: string; etiqueta: string; campo: string; catalogo: string[]; valor: string; alCambiar: (v: string) => void;
  pedirNuevo: (campo: string, etiqueta: string, sugerido: string, alCrear: (v: string) => void) => void; ayuda?: string;
}) {
  return (
    <Campo id={id} etiqueta={etiqueta} ayuda={ayuda}>
      <Seleccion
        id={id}
        opciones={catalogo.map((v) => ({ valor: v, etiqueta: v }))}
        valor={valor}
        alCambiar={alCambiar}
        placeholder="Busca o elige"
        registrarNuevo={{ etiqueta: ETIQUETA_NUEVO[campo] ?? "Registrar nuevo", alElegir: (b) => pedirNuevo(campo, etiqueta, b, alCambiar) }}
      />
    </Campo>
  );
}

/** Varias opciones de la lista: lo elegido queda como fichas que se quitan. */
function CampoVarios({ id, etiqueta, campo, catalogo, valores, alCambiar, pedirNuevo }: {
  id: string; etiqueta: string; campo: string; catalogo: string[]; valores: string[]; alCambiar: (v: string[]) => void;
  pedirNuevo: (campo: string, etiqueta: string, sugerido: string, alCrear: (v: string) => void) => void;
}) {
  const agregar = (v: string) => !valores.includes(v) && alCambiar([...valores, v]);
  return (
    <Campo id={id} etiqueta={etiqueta}>
      <div className="space-y-2">
        {valores.length ? (
          <ul className="flex flex-wrap gap-1.5" aria-label={`${etiqueta} elegidos`}>
            {valores.map((v) => (
              <li key={v} className="inline-flex min-h-8 items-center gap-1 rounded-rel-control bg-rel-surface-subtle px-2.5 text-xs font-medium text-rel-dark">
                {v}
                <button type="button" aria-label={`Quitar ${v}`} onClick={() => alCambiar(valores.filter((x) => x !== v))} className="rounded p-0.5 text-rel-muted hover:text-rel-dark focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rel-primary">
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <Seleccion
          id={id}
          opciones={catalogo.filter((v) => !valores.includes(v)).map((v) => ({ valor: v, etiqueta: v }))}
          valor=""
          alCambiar={agregar}
          placeholder="Busca o elige para agregar"
          registrarNuevo={{ etiqueta: ETIQUETA_NUEVO[campo] ?? "Registrar nuevo control", alElegir: (b) => pedirNuevo(campo, etiqueta, b, agregar) }}
        />
      </div>
    </Campo>
  );
}

const Grupo = ({ titulo, apoyo, children }: { titulo: string; apoyo?: string; children: React.ReactNode }) => (
  <Caja papel="panel" aire="ajustado" className="space-y-3">
    <div>
      <h3 className="font-rel-heading text-sm font-black uppercase tracking-wide text-rel-accent-ink">{titulo}</h3>
      {apoyo ? <p className="text-xs text-rel-muted">{apoyo}</p> : null}
    </div>
    <div className="grid gap-3 sm:grid-cols-2">{children}</div>
  </Caja>
);

export default function RegistroPeligroPage() {
  const [registros, setRegistros] = useState(EJEMPLOS);
  const [cat, setCat] = useState(CATALOGOS_INICIALES);
  const [form, setForm] = useState<Registro | null>(null);
  const [alta, setAlta] = useState<{ campo: string; etiqueta: string; valor: string; alCrear: (v: string) => void } | null>(null);
  const [abiertoGrupo, setAbiertoGrupo] = useState("");

  const poner = <K extends keyof Registro>(k: K, v: Registro[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const pedirNuevo = (campo: string, etiqueta: string, valor: string, alCrear: (v: string) => void) => setAlta({ campo, etiqueta, valor, alCrear });
  const registrar = () => {
    if (!alta || !alta.valor.trim()) return;
    const v = alta.valor.trim();
    setCat((c) => ({ ...c, [alta.campo]: c[alta.campo].includes(v) ? c[alta.campo] : [...c[alta.campo], v] }));
    alta.alCrear(v);
    setAlta(null);
  };

  const v = form ? valorar(GTC45, form.deficiencia, form.exposicion, form.consecuencia) : null;
  const completo = Boolean(form && form.proceso && form.actividad && form.descripcion && form.efectos && form.peor && form.cargos.length);
  const guardar = (otro: boolean) => {
    if (!form) return;
    setRegistros((r) => [...r, form]);
    setForm(otro ? NUEVO({ proceso: form.proceso, zona: form.zona, actividad: form.actividad, tarea: form.tarea, rutinaria: form.rutinaria }) : null);
  };

  // proceso › zona › actividad › tarea
  const grupos = useMemo(() => {
    const m = new Map<string, Registro[]>();
    registros.forEach((r) => m.set(r.proceso, [...(m.get(r.proceso) ?? []), r]));
    return [...m.entries()];
  }, [registros]);
  const lista = (campo: string) => cat[campo] ?? [];
  const props = { pedirNuevo };

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo="Maqueta · Seguridad y salud"
        titulo="Registro de peligros por contexto"
        descripcion="Cada dato se elige de la lista de la empresa; si no está, se registra ahí mismo. El contexto se pide una vez."
        icono={ShieldAlert}
        illustration="sgsstMatrizPeligros"
        accion={<Button type="button" variant="rel" onClick={() => setForm(NUEVO())}><Plus aria-hidden="true" />Nuevo peligro</Button>}
      />

      <div className="space-y-3">
        {grupos.map(([proceso, filas]) => (
          <SeccionPlegable
            key={proceso}
            titulo={proceso}
            estado={<Pill tono="neutro">{filas.length} {filas.length === 1 ? "peligro" : "peligros"}</Pill>}
            abierta={abiertoGrupo === proceso}
            alAlternar={(a) => setAbiertoGrupo(a ? proceso : "")}
          >
            <ul className="space-y-4">
              {[...new Set(filas.map((f) => `${f.zona} › ${f.actividad}${f.tarea ? ` › ${f.tarea}` : ""}`))].map((ctx) => (
                <li key={ctx}>
                  <p className="text-sm font-bold text-rel-dark">{ctx}</p>
                  <ul className="mt-2 space-y-2">
                    {filas.filter((f) => `${f.zona} › ${f.actividad}${f.tarea ? ` › ${f.tarea}` : ""}` === ctx).map((f, i) => {
                      const r = valorar(GTC45, f.deficiencia, f.exposicion, f.consecuencia);
                      return (
                        <li key={i}>
                          <Caja papel="fila" aire="ajustado" className="flex flex-wrap items-center gap-3">
                            <div className="min-w-56 flex-1">
                              <p className="text-sm font-semibold text-rel-dark">{f.descripcion}</p>
                              <p className="text-xs text-rel-muted">{f.clase}{f.tipo ? ` (${f.tipo.toLowerCase()})` : ""} · {f.cargos.join(", ")} ({f.expuestos})</p>
                            </div>
                            <Pill tono={TONO[r.nivel]}>Nivel {r.nivel} · {r.aceptabilidad}</Pill>
                          </Caja>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ul>
          </SeccionPlegable>
        ))}
      </div>

      {form && v ? (
        <PanelLateral
          abierto
          alCerrar={() => setForm(null)}
          antetitulo="Nuevo peligro"
          titulo="Registrar un peligro"
          descripcion="Un campo por columna del formato. Cada lista se alimenta sola."
          ancho="xl"
          className="lg:max-w-[94%]"
          acciones={
            <>
              <Button type="button" variant="relGhost" onClick={() => setForm(null)}>Cancelar</Button>
              <Button type="button" variant="relOutline" disabled={!completo} onClick={() => guardar(true)}>Guardar y agregar otro en este contexto</Button>
              <Button type="button" variant="rel" disabled={!completo} onClick={() => guardar(false)}>Guardar</Button>
            </>
          }
        >
          <div className="space-y-4">
            <Caja tono="hundida" aire="ajustado" className="flex flex-wrap items-center gap-3" aria-live="polite">
              <span className="text-sm text-rel-muted">Resultado de la valoración</span>
              <Pill tono={TONO[v.nivel]}>Nivel {v.nivel} · {v.aceptabilidad}</Pill>
              <span className="text-sm text-rel-dark">{v.exige}</span>
            </Caja>

            <div className="grid gap-4 xl:grid-cols-2">
              <Grupo titulo="Dónde y qué se hace" apoyo="Se pide una vez y se reutiliza para los peligros de la misma tarea.">
                <CampoLista id="r-proceso" etiqueta="Proceso o área" campo="proceso" catalogo={lista("proceso")} valor={form.proceso} alCambiar={(x) => poner("proceso", x)} {...props} />
                <CampoLista id="r-zona" etiqueta="Zona o lugar de trabajo" campo="zona" catalogo={lista("zona")} valor={form.zona} alCambiar={(x) => poner("zona", x)} {...props} />
                <CampoLista id="r-actividad" etiqueta="Actividad a desarrollar" campo="actividad" catalogo={lista("actividad")} valor={form.actividad} alCambiar={(x) => poner("actividad", x)} {...props} />
                <CampoLista id="r-tarea" etiqueta="Tarea" campo="tarea" catalogo={lista("tarea")} valor={form.tarea} alCambiar={(x) => poner("tarea", x)} {...props} />
                <Campo id="r-rutinaria" etiqueta="¿Actividad rutinaria?">
                  <Desplegable id="r-rutinaria" value={form.rutinaria ? "si" : "no"} onChange={(e) => poner("rutinaria", e.target.value === "si")}>
                    <option value="si">Sí</option><option value="no">No</option>
                  </Desplegable>
                </Campo>
              </Grupo>

              <Grupo titulo="Peligro">
                <Campo id="r-clase" etiqueta="Clasificación">
                  <Desplegable id="r-clase" value={form.clase} onChange={(e) => setForm({ ...form, clase: e.target.value, tipo: "" })}>
                    {CLASES.map((c) => <option key={c}>{c}</option>)}
                  </Desplegable>
                </Campo>
                <Campo id="r-tipo" etiqueta="Tipo">
                  <Desplegable id="r-tipo" value={form.tipo} onChange={(e) => poner("tipo", e.target.value)}>
                    <option value="">Elige un tipo</option>
                    {CLASIFICACION[form.clase].map((t) => <option key={t}>{t}</option>)}
                  </Desplegable>
                </Campo>
                <CampoLista id="r-desc" etiqueta="Descripción del peligro" campo="descripcion" catalogo={lista("descripcion")} valor={form.descripcion} alCambiar={(x) => poner("descripcion", x)} {...props} />
                <CampoLista id="r-efectos" etiqueta="Efectos posibles" campo="efectos" catalogo={lista("efectos")} valor={form.efectos} alCambiar={(x) => poner("efectos", x)} {...props} />
              </Grupo>

              <Grupo titulo="Controles existentes" apoyo="Elige «Ninguno específico» si no hay.">
                <CampoVarios id="r-fuente" etiqueta="En la fuente" campo="fuente" catalogo={lista("fuente")} valores={form.fuente} alCambiar={(x) => poner("fuente", x)} {...props} />
                <CampoVarios id="r-medio" etiqueta="En el medio" campo="medio" catalogo={lista("medio")} valores={form.medio} alCambiar={(x) => poner("medio", x)} {...props} />
                <CampoVarios id="r-persona" etiqueta="En el individuo" campo="persona" catalogo={lista("persona")} valores={form.persona} alCambiar={(x) => poner("persona", x)} {...props} />
              </Grupo>

              <Grupo titulo="Valoración del riesgo" apoyo="El sistema calcula probabilidad, nivel y aceptabilidad.">
                {([["deficiencia", "Nivel de deficiencia", GTC45.deficiencia], ["exposicion", "Nivel de exposición", GTC45.exposicion], ["consecuencia", "Nivel de consecuencia", GTC45.consecuencia]] as const).map(([k, t, ops]) => (
                  <Campo key={k} id={`r-${k}`} etiqueta={t}>
                    <Desplegable id={`r-${k}`} value={String(form[k])} onChange={(e) => poner(k, Number(e.target.value))}>
                      {ops.map((o) => <option key={o.valor} value={o.valor}>{o.nombre}</option>)}
                    </Desplegable>
                  </Campo>
                ))}
              </Grupo>

              <Grupo titulo="Criterios para establecer controles">
                <CampoVarios id="r-cargos" etiqueta="Cargos expuestos" campo="cargo" catalogo={lista("cargo")} valores={form.cargos} alCambiar={(x) => poner("cargos", x)} {...props} />
                <Campo id="r-n" etiqueta="Número de expuestos">
                  <Input id="r-n" type="number" min={1} value={form.expuestos} onChange={(e) => poner("expuestos", Number(e.target.value) || 1)} />
                </Campo>
                <CampoLista id="r-vinc" etiqueta="Tipo de expuestos" campo="vinculacion" catalogo={lista("vinculacion")} valor={form.vinculacion} alCambiar={(x) => poner("vinculacion", x)} {...props} />
                <CampoLista id="r-peor" etiqueta="Peor consecuencia" campo="peor" catalogo={lista("peor")} valor={form.peor} alCambiar={(x) => poner("peor", x)} {...props} />
                <Campo id="r-req" etiqueta="¿Existe requisito legal?">
                  <Desplegable id="r-req" value={form.requisito ? "si" : "no"} onChange={(e) => poner("requisito", e.target.value === "si")}>
                    <option value="no">No</option><option value="si">Sí</option>
                  </Desplegable>
                </Campo>
              </Grupo>

              <Grupo titulo="Medidas de intervención" apoyo="De la biblioteca de controles de la empresa, por nivel de la jerarquía.">
                {JERARQUIA.map((j) => (
                  <CampoVarios key={j} id={`r-j-${j}`} etiqueta={j} campo={`j:${j}`} catalogo={lista(`j:${j}`)} valores={form.intervencion[j] ?? []} alCambiar={(x) => poner("intervencion", { ...form.intervencion, [j]: x })} {...props} />
                ))}
              </Grupo>
            </div>
          </div>
        </PanelLateral>
      ) : null}

      <DialogoCasa
        abierto={Boolean(alta)}
        alCerrar={() => setAlta(null)}
        antetitulo="Registrar nuevo"
        titulo={alta ? alta.etiqueta : ""}
        descripcion="Queda en la lista de la empresa para los próximos registros."
        ancho="sm"
        acciones={
          <>
            <Button type="button" variant="relGhost" onClick={() => setAlta(null)}>Cancelar</Button>
            <Button type="button" variant="rel" disabled={!alta?.valor.trim()} onClick={registrar}>Registrar y elegir</Button>
          </>
        }
      >
        {alta ? (
          <Campo id="r-nuevo" etiqueta="Nombre" obligatorio>
            <Input id="r-nuevo" autoFocus value={alta.valor} onChange={(e) => setAlta({ ...alta, valor: e.target.value })} onKeyDown={(e) => e.key === "Enter" && registrar()} />
          </Campo>
        ) : null}
      </DialogoCasa>
    </div>
  );
}
