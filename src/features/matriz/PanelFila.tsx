// Una fila de la matriz: se edita en el borrador; publicada, se consulta, se
// marca qué controles se hicieron y se ve cómo cambió su nivel.
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  guardarFila,
  obtenerHistoria,
  registrarEjecucion,
  retirarFila,
  type CampoMatriz,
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
import { OpcionesMultiples } from "@/shared/ui/OpcionesMultiples";
import { DialogoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { Pill } from "@/shared/ui/Pill";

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

const completo = (definicion: DefinicionMatriz, portada: PortadaMatriz, f: CuerpoFila) => {
  const { agrupacion } = portada.configuracion;
  return Boolean(
    f.centro_trabajo_id &&
      (agrupacion === "area" || f.proceso_id) &&
      (agrupacion === "proceso" || f.area_id) &&
      definicion.campos.every((c) => !c.obligatorio || (f.datos[c.codigo] !== undefined && f.datos[c.codigo] !== "" && f.datos[c.codigo] !== null)) &&
      f.controles.every((x) => x.descripcion.trim()),
  );
};

export function PanelFilaEditable({
  base,
  matrizId,
  portada,
  metodo,
  centroDeLaMatriz,
  fila,
  alCerrar,
  alCambiar,
}: {
  base: string;
  matrizId: string;
  portada: PortadaMatriz;
  metodo: Metodo;
  centroDeLaMatriz: string | null;
  fila: FilaMatriz | null;
  alCerrar: () => void;
  alCambiar: () => Promise<unknown>;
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

  const poner = (datos: DatosFila) => setF((x) => ({ ...x, datos: { ...x.datos, ...datos } }));
  const ponerControl = (i: number, cambios: Partial<ControlFila>) =>
    setF((x) => ({ ...x, controles: x.controles.map((c, n) => (n === i ? { ...c, ...cambios } : c)) }));
  const ponerEntrada = (de: "valoracion" | "valoracion_residual") => (codigo: string, valor: number | null) =>
    setF((x) => ({ ...x, [de]: { ...x[de], [codigo]: valor } }));

  const campo = (c: CampoMatriz) => {
    const valor = f.datos[c.codigo];
    let control;
    if (c.clase === "si_no") {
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

  const lugar = (id: string, etiqueta: string, valor: string, opciones: { id: string | number; nombre: string }[], alElegir: (v: string) => void, bloqueado = false) => (
    <Campo id={id} etiqueta={etiqueta} obligatorio ayuda={opciones.length ? undefined : "Primero créalo en Estructura."}>
      <Desplegable id={id} value={valor} disabled={bloqueado} onChange={(e) => alElegir(e.target.value)}>
        <option value="">Elige</option>
        {opciones.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
      </Desplegable>
    </Campo>
  );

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

  return (
    <PanelEdicion
      abierto
      titulo={fila ? "Editar fila" : "Nueva fila"}
      descripcion="Se guarda en el borrador; la versión vigente no cambia hasta publicar."
      completo={completo(definicion, portada, f)}
      alCerrar={alCerrar}
      alGuardar={async () => {
        await guardarFila(base, matrizId, fila?.id ?? null, f);
        await alCambiar();
      }}
      alGuardado={alCerrar}
    >
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {lugar("centro", "Centro de trabajo", f.centro_trabajo_id, referencias.centros, (v) => setF((x) => ({ ...x, centro_trabajo_id: v })), centroDeLaMatriz !== null)}
        {configuracion.agrupacion !== "area" ? lugar("proceso", "Proceso", f.proceso_id ?? "", referencias.procesos, (v) => setF((x) => ({ ...x, proceso_id: v || null }))) : null}
        {configuracion.agrupacion !== "proceso" ? lugar("area", "Área", String(f.area_id ?? ""), referencias.areas, (v) => setF((x) => ({ ...x, area_id: v ? Number(v) : null }))) : null}
      </div>

      {definicion.campos.map(campo)}

      {referencias.cargos.length ? (
        <div className="max-h-64 overflow-y-auto rounded-rel-card border border-rel-border p-3">
          <OpcionesMultiples<string>
            nombre="cargos"
            leyenda="Cargos expuestos"
            ayuda="Salen de los cargos de la empresa. Elige los que realizan esta actividad."
            valores={f.cargos.map(String)}
            alCambiar={(v) => setF((x) => ({ ...x, cargos: v.map(Number) }))}
            opciones={referencias.cargos.map((c) => ({ valor: String(c.id), titulo: c.nombre }))}
          />
        </div>
      ) : (
        <Aviso tono="info" titulo="Cargos de la empresa">Para elegirlos aquí, créalos en Estructura, pestaña Cargos.</Aviso>
      )}

      <section className="space-y-3">
        <h3 className="text-sm font-bold text-rel-dark">Valoración ({metodo.nombre})</h3>
        <Escalas prefijo="escala" metodo={metodo} valores={f.valoracion} alElegir={ponerEntrada("valoracion")} />
        <ResumenValoracion metodo={metodo} resultado={valorar(metodo, f.valoracion as Entradas)} />
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-bold text-rel-dark">Controles por implementar, del más al menos eficaz</h3>
        {f.controles.map((control, i) => (
          <Caja key={control.id ?? `nuevo-${i}`} papel="fila" aire="ajustado" className="space-y-3">
            <Desplegable aria-label={`Tipo del control ${i + 1}`} value={control.jerarquia} onChange={(e) => ponerControl(i, { jerarquia: e.target.value })}>
              {definicion.jerarquia.map((t) => <option key={t}>{t}</option>)}
            </Desplegable>
            <Input aria-label={`Descripción del control ${i + 1}`} placeholder="Qué se va a hacer" maxLength={500} value={control.descripcion} onChange={(e) => ponerControl(i, { descripcion: e.target.value })} />
            <Input aria-label={`Responsable del control ${i + 1}`} placeholder="Responsable" maxLength={160} value={control.responsable} onChange={(e) => ponerControl(i, { responsable: e.target.value })} />
            <DatePicker id={`fecha-control-${i}`} label={`Fecha del control ${i + 1}`} value={control.fecha ?? ""} onChange={(v) => ponerControl(i, { fecha: v || null })} />
            <Button type="button" variant="relGhost" size="sm" aria-label={`Quitar el control ${i + 1}`} onClick={() => setF((x) => ({ ...x, controles: x.controles.filter((_, n) => n !== i) }))}>
              <Trash2 aria-hidden="true" />
              Quitar
            </Button>
          </Caja>
        ))}
        <Button
          type="button"
          variant="relOutline"
          onClick={() => setF((x) => ({ ...x, controles: [...x.controles, { jerarquia: definicion.jerarquia[0], descripcion: "", responsable: "", fecha: null }] }))}
        >
          <Plus aria-hidden="true" />
          Agregar control
        </Button>
      </section>

      {configuracion.riesgo_residual ? (
        <section className="space-y-3" aria-label="Riesgo residual">
          <h3 className="text-sm font-bold text-rel-dark">Riesgo residual: cómo quedaría con los controles</h3>
          <Escalas prefijo="residual" metodo={metodo} valores={f.valoracion_residual} alElegir={ponerEntrada("valoracion_residual")} />
          <ResumenValoracion metodo={metodo} resultado={valorar(metodo, f.valoracion_residual as Entradas)} residual />
        </section>
      ) : null}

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
  );
}

export function PanelFilaConsulta({
  base,
  matrizId,
  definicion,
  metodo,
  fila,
  puedeSeguir,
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

  const texto = (v: unknown) => (typeof v === "boolean" ? (v ? "Sí" : "No") : String(v));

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
