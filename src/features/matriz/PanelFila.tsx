// Una fila de la matriz: se edita en el borrador; publicada, se consulta, se
// marca qué controles se hicieron y se ve cómo cambió su nivel.
import { Link } from "react-router-dom";
import { useEffect, useState, type ReactNode } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  guardarFila,
  obtenerCatalogos,
  obtenerHistoria,
  registrarEjecucion,
  registrarValor,
  retirarFila,
  type CampoMatriz,
  type CatalogosMatriz,
  type ControlFila,
  type CuerpoFila,
  type DatosFila,
  type DefinicionMatriz,
  type FilaMatriz,
  type PasoHistoria,
  type PortadaMatriz,
} from "@/services/matrizService";
import { Aviso, type TonoAviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { Campo } from "@/shared/ui/Campo";
import { DatePicker } from "@/shared/ui/DatePicker";
import { Desplegable } from "@/shared/ui/Desplegable";
import { DialogoCasa } from "@/shared/ui/DialogoCasa";
import { DialogoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import { GrupoDeCampos } from "@/shared/ui/GrupoDeCampos";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { Pill } from "@/shared/ui/Pill";
import { Seleccion } from "@/shared/ui/Seleccion";
import { SeleccionVarios } from "@/shared/ui/SeleccionVarios";

import { RegistroRapido, type TipoRegistro } from "./RegistroRapido";
import { tonoDelNivel } from "./niveles";
import { valorar, type Entradas, type Metodo, type Resultado } from "./valoracion";

const AVISO: Record<string, TonoAviso> = { peligro: "peligro", atencion: "atencion" };

export function ResumenValoracion({
  metodo,
  resultado,
  residual = false,
}: {
  metodo: Metodo;
  resultado: Resultado | null;
  /** Cómo quedaría después de los controles: es opcional y no frena la publicación. */
  residual?: boolean;
}) {
  if (!resultado) {
    return residual ? (
      <Aviso tono="info" titulo="Residual sin valorar">No impide guardar ni publicar.</Aviso>
    ) : (
      <Aviso tono="atencion" titulo="Sin valorar">Se puede guardar así en el borrador, pero no publicar.</Aviso>
    );
  }
  const pasos = metodo.pasos
    .map((p) => {
      const dato = resultado.pasos[p.codigo];
      return dato ? `${p.nombre}: ${dato.valor}${dato.banda ? ` (${dato.banda.toLowerCase()})` : ""}` : null;
    })
    .filter(Boolean)
    .join(" · ");
  return (
    <Aviso tono={AVISO[tonoDelNivel(metodo, resultado.nivel).pill] ?? "info"} titulo={`${residual ? "Residual, nivel" : "Nivel"} ${resultado.nivel}: ${resultado.aceptabilidad.toLowerCase()}`}>
      {pasos ? `${pasos}. ` : "No puntúa. "}
      {resultado.exige}
      {resultado.suspender && !residual ? " Con este valor se suspenden las actividades." : ""}
    </Aviso>
  );
}

/** Una lista por escala del método. */
function Escalas({
  prefijo,
  metodo,
  valores,
  alElegir,
}: {
  prefijo: string;
  metodo: Metodo;
  valores: Record<string, number | null>;
  alElegir: (codigo: string, valor: number | null) => void;
}) {
  return metodo.escalas.map((escala) => (
    <Campo key={escala.codigo} id={`${prefijo}-${escala.codigo}`} etiqueta={escala.nombre} ayuda={escala.opciones.find((o) => o.valor === valores[escala.codigo])?.ayuda}>
      <Desplegable id={`${prefijo}-${escala.codigo}`} value={String(valores[escala.codigo] ?? "")} onChange={(e) => alElegir(escala.codigo, e.target.value === "" ? null : Number(e.target.value))}>
        <option value="">Sin valorar</option>
        {escala.opciones.map((o) => <option key={o.valor} value={o.valor}>{o.valor ? `${o.nombre} (${o.valor})` : o.nombre}</option>)}
      </Desplegable>
    </Campo>
  ));
}

const vacia = (portada: PortadaMatriz, centro: string | null): CuerpoFila => ({
  centro_trabajo_id: centro ?? portada.referencias.centros[0]?.id ?? "",
  proceso_id: null,
  area_id: null,
  cargos: [],
  datos: {},
  valoracion: {},
  valoracion_residual: {},
  controles: [],
});

const vacioElegido = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);

/** Qué falta para guardar, con el nombre que la persona ve en pantalla. */
const faltantes = (definicion: DefinicionMatriz, portada: PortadaMatriz, f: CuerpoFila): string[] => {
  const { agrupacion } = portada.configuracion;
  return [
    !f.centro_trabajo_id && "Centro de trabajo",
    agrupacion !== "area" && !f.proceso_id && "Proceso",
    agrupacion !== "proceso" && !f.area_id && "Área",
    ...definicion.campos.filter((c) => c.obligatorio && vacioElegido(f.datos[c.codigo])).map((c) => c.etiqueta.replace(/^¿|\?$/g, "")),
    definicion.exige_cargos && !f.cargos.length && "Cargos expuestos",
    ...f.controles.map((x, i) => !x.descripcion.trim() && `Qué se va a hacer en el control ${i + 1}`),
  ].filter((x): x is string => Boolean(x));
};

/** Las listas de la empresa que no traen el valor ya guardado (texto de antes) lo incluyen. */
const conActuales = (lista: string[], actuales: string[]) => [...lista, ...actuales.filter((v) => !lista.includes(v))];
const comoLista = (v: unknown): string[] => (Array.isArray(v) ? v : typeof v === "string" && v ? [v] : typeof v === "number" ? [String(v)] : []);

const Grupo = GrupoDeCampos;

type AltaNueva = { campo: string; etiqueta: string; valor: string; alCrear: (valor: string) => void };

export function PanelFilaEditable({
  base,
  matrizId,
  portada,
  metodo,
  centroDeLaMatriz,
  fila,
  alCerrar,
  alCambiar,
  alReferencias,
}: {
  base: string;
  matrizId: string;
  portada: PortadaMatriz;
  metodo: Metodo;
  centroDeLaMatriz: string | null;
  fila: FilaMatriz | null;
  alCerrar: () => void;
  alCambiar: () => Promise<unknown>;
  /** Tras registrar un centro, proceso, área o cargo nuevo: vuelve a pedir las listas. */
  alReferencias?: () => Promise<unknown>;
}) {
  const { definicion, referencias, configuracion } = portada;
  const [f, setF] = useState<CuerpoFila>(() =>
    fila
      ? {
          centro_trabajo_id: fila.centro_trabajo_id,
          proceso_id: fila.proceso_id,
          area_id: fila.area_id,
          cargos: fila.cargos,
          datos: fila.datos,
          valoracion: fila.valoracion,
          // Si la empresa dejó de valorarlo, no se vuelve a enviar.
          valoracion_residual: configuracion.riesgo_residual ? fila.valoracion_residual : {},
          controles: fila.controles.map(({ id, jerarquia, descripcion, responsable, fecha }) => ({ id, jerarquia, descripcion, responsable, fecha })),
        }
      : vacia(portada, centroDeLaMatriz),
  );
  const [errorRetiro, setErrorRetiro] = useState("");
  const [confirmando, setConfirmando] = useState(false);
  const [catalogos, setCatalogos] = useState<CatalogosMatriz>({});
  const [alta, setAlta] = useState<AltaNueva | null>(null);
  const [errorAlta, setErrorAlta] = useState("");
  const [registro, setRegistro] = useState<{ tipo: TipoRegistro; valor: string; alCreado: (id: string | number) => void } | null>(null);
  // Cambia al guardar y seguir: vuelve el panel arriba con los datos del contexto.
  const [vuelta, setVuelta] = useState(0);

  useEffect(() => {
    obtenerCatalogos(base).then(setCatalogos, () => setCatalogos({}));
  }, [base]);

  const poner = (datos: DatosFila) => setF((x) => ({ ...x, datos: { ...x.datos, ...datos } }));
  const ponerControl = (i: number, cambios: Partial<ControlFila>) =>
    setF((x) => ({ ...x, controles: x.controles.map((c, n) => (n === i ? { ...c, ...cambios } : c)) }));
  const ponerEntrada = (de: "valoracion" | "valoracion_residual") => (codigo: string, valor: number | null) =>
    setF((x) => ({ ...x, [de]: { ...x[de], [codigo]: valor } }));

  const pedirNuevo = (campo: string, etiqueta: string, valor: string, alCrear: (v: string) => void) => {
    setErrorAlta("");
    setAlta({ campo, etiqueta, valor, alCrear });
  };
  const registrar = async () => {
    if (!alta || !alta.valor.trim()) return;
    try {
      const { valor } = await registrarValor(base, alta.campo, alta.valor.trim());
      setCatalogos((c) => ({ ...c, [alta.campo]: (c[alta.campo] ?? []).includes(valor) ? c[alta.campo] : [...(c[alta.campo] ?? []), valor] }));
      alta.alCrear(valor);
      setAlta(null);
    } catch (e) {
      setErrorAlta((e as Error).message);
    }
  };

  const campo = (c: CampoMatriz) => {
    const valor = f.datos[c.codigo];
    const nuevo = (alCrear: (v: string) => void) => ({
      etiqueta: `Registrar nuevo: ${c.etiqueta.toLowerCase()}`,
      alElegir: (b: string) => pedirNuevo(c.codigo, c.etiqueta, b, alCrear),
    });
    let control;
    if (c.clase === "catalogo") {
      const actual = typeof valor === "string" ? valor : "";
      control = (
        <Seleccion
          id={c.codigo}
          opciones={conActuales(catalogos[c.codigo] ?? [], comoLista(actual)).map((v) => ({ valor: v, etiqueta: v }))}
          valor={actual}
          alCambiar={(v) => poner({ [c.codigo]: v })}
          placeholder="Busca o elige"
          registrarNuevo={nuevo((v) => poner({ [c.codigo]: v }))}
        />
      );
    } else if (c.clase === "catalogo_multiple") {
      const elegidos = comoLista(valor);
      control = (
        <SeleccionVarios
          id={c.codigo}
          etiqueta={c.etiqueta}
          opciones={conActuales(catalogos[c.codigo] ?? [], elegidos)}
          valores={elegidos}
          alCambiar={(v) => poner({ [c.codigo]: v })}
          registrarNuevo={nuevo((v) => poner({ [c.codigo]: [...comoLista(f.datos[c.codigo]), v] }))}
        />
      );
    } else if (c.clase === "si_no") {
      control = (
        <Desplegable id={c.codigo} value={valor === undefined || valor === null ? "" : valor ? "si" : "no"} onChange={(e) => poner({ [c.codigo]: e.target.value === "" ? null : e.target.value === "si" })}>
          <option value="">Elige</option>
          <option value="si">Sí</option>
          <option value="no">No</option>
        </Desplegable>
      );
    } else if (c.clase === "lista" || c.clase === "lista_dependiente") {
      const opciones = c.clase === "lista" ? c.opciones : c.opciones_por_valor[String(f.datos[c.depende_de ?? ""] ?? "")] ?? [];
      control = (
        <Desplegable
          id={c.codigo}
          value={String(valor ?? "")}
          onChange={(e) => {
            // Al cambiar la lista madre, lo que dependía de ella se borra.
            const hijos = Object.fromEntries(definicion.campos.filter((h) => h.depende_de === c.codigo).map((h) => [h.codigo, null]));
            poner({ ...hijos, [c.codigo]: e.target.value || null });
          }}
        >
          <option value="">Elige</option>
          {opciones.map((o) => <option key={o}>{o}</option>)}
        </Desplegable>
      );
    } else if (c.clase === "entero") {
      control = <Input id={c.codigo} type="number" min={1} value={String(valor ?? "")} onChange={(e) => poner({ [c.codigo]: e.target.value === "" ? null : Math.trunc(Number(e.target.value)) })} />;
    } else {
      control = <Input id={c.codigo} maxLength={1000} value={String(valor ?? "")} onChange={(e) => poner({ [c.codigo]: e.target.value })} />;
    }
    return (
      <Campo key={c.codigo} id={c.codigo} etiqueta={c.etiqueta} obligatorio={c.obligatorio}>
        {control}
      </Campo>
    );
  };

  // Lo que vive en Estructura se elige igual que el resto, y si no está se registra aquí mismo.
  const nuevoDe = (tipo: TipoRegistro, etiqueta: string, alCreado: (id: string | number) => void) => ({
    etiqueta: `Registrar nuevo: ${etiqueta.toLowerCase()}`,
    alElegir: (b: string) => setRegistro({ tipo, valor: b, alCreado }),
  });
  const lugar = (id: string, etiqueta: string, valor: string, opciones: { id: string | number; nombre: string }[], alElegir: (v: string) => void, tipo: TipoRegistro, bloqueado = false) => (
    <Campo id={id} etiqueta={etiqueta} obligatorio>
      <Seleccion
        id={id}
        opciones={opciones.map((o) => ({ valor: String(o.id), etiqueta: o.nombre }))}
        valor={valor}
        alCambiar={alElegir}
        deshabilitada={bloqueado}
        placeholder="Busca o elige"
        registrarNuevo={bloqueado ? undefined : nuevoDe(tipo, etiqueta, (nuevo) => alElegir(String(nuevo)))}
      />
    </Campo>
  );
  const creado = (despues: (id: string | number) => void) => async (id: string | number) => {
    await alReferencias?.();
    despues(id);
  };

  const retirar = async () => {
    setErrorRetiro("");
    try {
      setConfirmando(false);
      await retirarFila(base, matrizId, fila!.id);
      await alCambiar();
      alCerrar();
    } catch (e) {
      setErrorRetiro((e as Error).message);
    }
  };

  // Los bloques del formato, en el orden en que el servidor los declara.
  const grupos = [...new Set(definicion.campos.map((c) => c.grupo ?? "Otros datos"))];
  const primero = grupos[0];

  const faltan = faltantes(definicion, portada, f);
  const guardar = () => guardarFila(base, matrizId, fila?.id ?? null, f).then(alCambiar);
  // Dónde y qué se hace (primer bloque) se queda: el siguiente peligro suele ser de la misma tarea.
  const contexto = () => {
    const delContexto = new Set(definicion.campos.filter((c) => (c.grupo ?? "Otros datos") === primero).map((c) => c.codigo));
    setF((x) => ({ ...vacia(portada, centroDeLaMatriz), centro_trabajo_id: x.centro_trabajo_id, proceso_id: x.proceso_id, area_id: x.area_id, datos: Object.fromEntries(Object.entries(x.datos).filter(([k]) => delContexto.has(k))) }));
    setVuelta((n) => n + 1);
  };

  return (
    <>
    <PanelEdicion
      key={vuelta}
      abierto
      ancho="amplio"
      titulo={fila ? "Editar peligro" : "Registrar un peligro"}
      descripcion="Cada dato se elige de la lista de la empresa; si no está, se registra ahí mismo. Se guarda en el borrador; la versión vigente no cambia hasta publicar."
      completo={faltan.length === 0}
      faltan={faltan}
      alCerrar={alCerrar}
      alGuardar={guardar}
      alGuardado={alCerrar}
      guardarYOtro={fila ? undefined : { texto: "Guardar y agregar otro en este contexto", alGuardar: guardar, alOtro: contexto }}
    >
      <ResumenValoracion metodo={metodo} resultado={valorar(metodo, f.valoracion as Entradas)} />

      <div className="grid items-start gap-4 xl:grid-cols-2">
        {grupos.map((g) => (
          <Grupo key={g} titulo={g} apoyo={g === primero ? "Se conserva al usar «Guardar y agregar otro»." : undefined}>
            {g === primero ? (
              <>
                {lugar("centro", "Centro de trabajo", f.centro_trabajo_id, referencias.centros, (v) => setF((x) => ({ ...x, centro_trabajo_id: v })), "centro", centroDeLaMatriz !== null)}
                {configuracion.agrupacion !== "area" ? lugar("proceso", "Proceso", f.proceso_id ?? "", referencias.procesos, (v) => setF((x) => ({ ...x, proceso_id: v || null })), "proceso") : null}
                {configuracion.agrupacion !== "proceso" ? lugar("area", "Área", String(f.area_id ?? ""), referencias.areas, (v) => setF((x) => ({ ...x, area_id: v ? Number(v) : null })), "area") : null}
              </>
            ) : null}
            {definicion.campos.filter((c) => (c.grupo ?? "Otros datos") === g).map(campo)}
          </Grupo>
        ))}

        <Grupo titulo="Personas expuestas">
          <div className="sm:col-span-2">
            <Campo id="cargos-expuestos" etiqueta="Cargos expuestos" ayuda="Salen de los cargos de la empresa; si falta uno, se registra aquí.">
              <SeleccionVarios
                id="cargos-expuestos"
                etiqueta="Cargos expuestos"
                opciones={referencias.cargos.map((c) => c.nombre)}
                valores={f.cargos.map((id) => referencias.cargos.find((c) => c.id === id)?.nombre ?? "").filter(Boolean)}
                alCambiar={(nombres) => setF((x) => ({ ...x, cargos: nombres.map((n) => referencias.cargos.find((c) => c.nombre === n)!.id) }))}
                registrarNuevo={nuevoDe("cargo", "cargo", (id) => setF((x) => ({ ...x, cargos: [...x.cargos, Number(id)] })))}
              />
            </Campo>
          </div>
        </Grupo>

        <Grupo titulo={`Valoración (${metodo.nombre})`} apoyo="El sistema calcula el nivel; no se escribe.">
          <Escalas prefijo="escala" metodo={metodo} valores={f.valoracion} alElegir={ponerEntrada("valoracion")} />
        </Grupo>

        <Caja papel="panel" aire="ajustado" className="space-y-3 xl:col-span-2">
          <div>
            <h3 className="font-rel-heading text-sm font-black uppercase tracking-wide text-rel-accent-ink">Controles por implementar</h3>
            <p className="text-xs text-rel-muted">Del más al menos eficaz. Se eligen de la biblioteca de la empresa.</p>
          </div>
          {f.controles.map((control, i) => (
            <Caja key={control.id ?? `nuevo-${i}`} papel="fila" aire="ajustado" className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
              <Campo id={`tipo-control-${i}`} etiqueta="Tipo de control">
                <Desplegable id={`tipo-control-${i}`} aria-label={`Tipo del control ${i + 1}`} value={control.jerarquia} onChange={(e) => ponerControl(i, { jerarquia: e.target.value })}>
                  {definicion.jerarquia.map((t) => <option key={t}>{t}</option>)}
                </Desplegable>
              </Campo>
              <Campo id={`desc-control-${i}`} etiqueta="Qué se va a hacer" obligatorio>
                <Input id={`desc-control-${i}`} aria-label={`Descripción del control ${i + 1}`} maxLength={500} value={control.descripcion} onChange={(e) => ponerControl(i, { descripcion: e.target.value })} />
              </Campo>
              <Campo id={`resp-control-${i}`} etiqueta="Responsable">
                <Input id={`resp-control-${i}`} aria-label={`Responsable del control ${i + 1}`} maxLength={160} value={control.responsable} onChange={(e) => ponerControl(i, { responsable: e.target.value })} />
              </Campo>
              <Campo id={`fecha-control-${i}`} etiqueta="Fecha prevista">
                <DatePicker id={`fecha-control-${i}`} label="Fecha prevista" hideLabel value={control.fecha ?? ""} onChange={(v) => ponerControl(i, { fecha: v || null })} />
              </Campo>
              <Button type="button" variant="relGhost" aria-label={`Quitar el control ${i + 1}`} onClick={() => setF((x) => ({ ...x, controles: x.controles.filter((_, n) => n !== i) }))}>
                <Trash2 aria-hidden="true" />
                Quitar
              </Button>
            </Caja>
          ))}
          <div className="max-w-md">
            <Seleccion
              aria-label="Agregar un control"
              opciones={(catalogos.control ?? []).map((v) => ({ valor: v, etiqueta: v }))}
              valor=""
              alCambiar={(v) => setF((x) => ({ ...x, controles: [...x.controles, { jerarquia: definicion.jerarquia[0], descripcion: v, responsable: "", fecha: null }] }))}
              placeholder="Agregar un control: busca o registra"
              registrarNuevo={{
                etiqueta: "Registrar nuevo control",
                alElegir: (b) =>
                  pedirNuevo("control", "Control por implementar", b, (v) =>
                    setF((x) => ({ ...x, controles: [...x.controles, { jerarquia: definicion.jerarquia[0], descripcion: v, responsable: "", fecha: null }] })),
                  ),
              }}
            />
          </div>
        </Caja>

        {configuracion.riesgo_residual ? (
          <section className="xl:col-span-2" aria-label="Riesgo residual">
            <Grupo titulo="Riesgo residual: cómo quedaría con los controles">
              <Escalas prefijo="residual" metodo={metodo} valores={f.valoracion_residual} alElegir={ponerEntrada("valoracion_residual")} />
              <div className="sm:col-span-2">
                <ResumenValoracion metodo={metodo} resultado={valorar(metodo, f.valoracion_residual as Entradas)} residual />
              </div>
            </Grupo>
          </section>
        ) : null}
      </div>

      {fila ? (
        <section className="space-y-2">
          {errorRetiro ? <Aviso titulo="No se retiró">{errorRetiro}</Aviso> : null}
          <Button type="button" variant="relGhost" onClick={() => setConfirmando(true)}>
            <Trash2 aria-hidden="true" />
            Quitar esta fila del borrador
          </Button>
          <DialogoConfirmacion
            abierto={confirmando}
            alCerrar={() => setConfirmando(false)}
            tono="peligro"
            titulo="Quitar la fila del borrador"
            descripcion="Las versiones ya publicadas la conservan."
            etiquetaConfirmar="Quitar"
            alConfirmar={() => void retirar()}
          />
        </section>
      ) : null}
    </PanelEdicion>

    {registro ? (
      <RegistroRapido
        tipo={registro.tipo}
        nombreInicial={registro.valor}
        alCerrar={() => setRegistro(null)}
        alCreado={creado(registro.alCreado)}
      />
    ) : null}

    <DialogoCasa
      abierto={Boolean(alta)}
      alCerrar={() => setAlta(null)}
      antetitulo="Registrar nuevo"
      titulo={alta?.etiqueta ?? ""}
      descripcion="Queda en la lista de la empresa para los próximos registros."
      ancho="sm"
      acciones={
        <>
          <Button type="button" variant="relGhost" onClick={() => setAlta(null)}>Cancelar</Button>
          <Button type="button" variant="rel" disabled={!alta?.valor.trim()} onClick={() => void registrar()}>Registrar y elegir</Button>
        </>
      }
    >
      {alta ? (
        <div className="space-y-3">
          {errorAlta ? <Aviso titulo="No se registró">{errorAlta}</Aviso> : null}
          <Campo id="valor-nuevo" etiqueta="Nombre" obligatorio>
            <Input id="valor-nuevo" autoFocus maxLength={500} value={alta.valor} onChange={(e) => setAlta({ ...alta, valor: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void registrar(); } }} />
          </Campo>
        </div>
      ) : null}
    </DialogoCasa>
    </>
  );
}

export function PanelFilaConsulta({
  base,
  matrizId,
  definicion,
  metodo,
  fila,
  puedeSeguir,
  accionesEn,
  alCerrar,
  alCambiar,
}: {
  base: string;
  matrizId: string;
  definicion: DefinicionMatriz;
  metodo: Metodo;
  fila: FilaMatriz;
  /** Registrar ejecuciones: quien elabora, sobre la versión vigente. */
  puedeSeguir: boolean;
  /** Ruta de las acciones de mejora; si llega, cada control puede abrir la suya. */
  accionesEn?: string;
  alCerrar: () => void;
  alCambiar: () => Promise<unknown>;
}) {
  const [historia, setHistoria] = useState<PasoHistoria[]>([]);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState("");

  useEffect(() => {
    obtenerHistoria(base, matrizId, fila.linaje_id).then(setHistoria, (e: Error) => setError(e.message));
  }, [base, matrizId, fila.linaje_id]);

  const marcar = async (controlId: string, ejecutado: boolean) => {
    setOcupado(controlId);
    setError("");
    try {
      await registrarEjecucion(base, matrizId, controlId, ejecutado);
      await alCambiar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado("");
    }
  };

  const texto = (v: unknown) => (typeof v === "boolean" ? (v ? "Sí" : "No") : Array.isArray(v) ? v.join(", ") : String(v));

  return (
    <PanelLateral abierto alCerrar={alCerrar} titulo={String(fila.datos.descripcion ?? "Fila")} descripcion={definicion.nombre}>
      <div className="space-y-5">
        {error ? <Aviso titulo="No se pudo">{error}</Aviso> : null}
        <ResumenValoracion metodo={metodo} resultado={fila.resultado} />
        {fila.resultado_residual ? <ResumenValoracion metodo={metodo} resultado={fila.resultado_residual} residual /> : null}

        <dl className="space-y-2">
          {definicion.campos
            .filter((c) => fila.datos[c.codigo] !== undefined)
            .map((c) => (
              <div key={c.codigo}>
                <dt className="text-xs text-rel-muted">{c.etiqueta}</dt>
                <dd className="text-sm text-rel-dark">{texto(fila.datos[c.codigo])}</dd>
              </div>
            ))}
        </dl>

        <section className="space-y-3">
          <h3 className="text-sm font-bold text-rel-dark">Controles</h3>
          {fila.controles.length ? null : <p className="text-sm text-rel-muted">No se definieron controles.</p>}
          {fila.controles.map((c) => (
            <Caja key={c.id} papel="fila" aire="ajustado" className="space-y-2">
              <p className="text-sm font-semibold text-rel-dark">{c.descripcion}</p>
              <p className="text-xs text-rel-muted">
                {c.jerarquia} · {c.responsable || "Sin responsable"} · {c.fecha ?? "Sin fecha"}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Pill tono={c.ejecucion?.ejecutado ? "exito" : "atencion"}>{c.ejecucion?.ejecutado ? "Ejecutado" : "Por ejecutar"}</Pill>
                {c.ejecucion ? <span className="text-xs text-rel-muted">{c.ejecucion.autor}</span> : null}
                {accionesEn && c.id ? (
                  <Link className="text-sm font-semibold text-rel-primary underline" to={`${accionesEn}?origen=control_${definicion.codigo}&id=${c.id}`}>
                    Abrir acción
                  </Link>
                ) : null}
                {puedeSeguir ? (
                  <Button type="button" variant="relOutline" size="sm" disabled={ocupado === c.id} onClick={() => void marcar(c.id!, !c.ejecucion?.ejecutado)}>
                    {c.ejecucion?.ejecutado ? "Volver a pendiente" : "Marcar ejecutado"}
                  </Button>
                ) : null}
              </div>
            </Caja>
          ))}
          <p className="text-xs text-rel-muted">Ejecutar un control no cambia el nivel: eso se hace valorando de nuevo en otra versión.</p>
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-bold text-rel-dark">Cómo ha cambiado</h3>
          <ul className="space-y-1">
            {historia.map((h) => (
              <li key={h.numero} className="text-sm text-rel-dark">
                Versión {h.numero}: {h.resultado ? `nivel ${h.resultado.nivel}${h.resultado.valor === null ? "" : ` (${h.resultado.valor})`}` : "sin valorar"}
                {h.resultado_residual ? `, residual ${h.resultado_residual.nivel}` : ""}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </PanelLateral>
  );
}
