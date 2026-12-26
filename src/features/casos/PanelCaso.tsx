// Un caso: en qué paso va, qué le falta para avanzar, sus plazos, soportes y bitácora.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Ban, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  agregarSoporteCaso, anularCaso, avanzarCaso, obtenerCaso, quitarSoporteCaso,
  type CasoDetalle, type TipoCaso,
} from "@/services/casosService";
import { Aviso } from "@/shared/ui/Aviso";
import { Campo } from "@/shared/ui/Campo";
import { DialogoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import { Desplegable } from "@/shared/ui/Desplegable";
import { EsqueletoLista, ZonaCargando } from "@/shared/ui/Esqueleto";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { ListaEnlaces } from "@/shared/ui/ListaEnlaces";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { Pill } from "@/shared/ui/Pill";

import { ACCION_EVENTO, ESTADO_CASO, ESTADO_PLAZO, fechaCorta } from "./formato";

export function PanelCaso({
  casoId,
  tipo,
  puedeGestionar,
  alCerrar,
  alEditar,
  alCambiar,
}: {
  casoId: string;
  tipo: TipoCaso;
  puedeGestionar: boolean;
  alCerrar: () => void;
  alEditar: (caso: CasoDetalle) => void;
  alCambiar: () => void;
}) {
  const [caso, setCaso] = useState<CasoDetalle | null>(null);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const [nota, setNota] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState("");
  const [anulando, setAnulando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [soporte, setSoporte] = useState({ clave: "", titulo: "", url: "" });

  const cargar = useCallback(() => setIntento((n) => n + 1), []);
  useEffect(() => {
    let vigente = true;
    setError("");
    obtenerCaso(casoId).then((c) => vigente && setCaso(c)).catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [casoId, intento]);

  const correr = async (accion: () => Promise<unknown>) => {
    setOcupado(true);
    setFallo("");
    try {
      await accion();
      cargar();
      alCambiar();
    } catch (e) {
      setFallo((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  const abierto = caso?.estado === "abierto";
  const etiquetaCampo = (clave: string) => tipo.campos.find((c) => c.clave === clave);
  const valorCampo = (clave: string, valor: string | number) => {
    const c = etiquetaCampo(clave);
    if (c?.tipo === "opcion") return c.opciones.find((o) => o.valor === valor)?.etiqueta ?? String(valor);
    if (c?.tipo === "fecha") return fechaCorta(String(valor));
    return String(valor);
  };
  const etiquetaPaso = (clave: string | null) => tipo.pasos.find((p) => p.clave === clave)?.etiqueta ?? clave ?? "";

  return (
    <>
      <PanelLateral
        abierto
        alCerrar={alCerrar}
        ancho="lg"
        antetitulo={caso ? `Caso ${caso.numero} · ${tipo.nombre}` : tipo.nombre}
        titulo={caso?.titulo ?? "Cargando el caso"}
        acciones={
          caso && puedeGestionar && abierto ? (
            <>
              <Button type="button" variant="outline" onClick={() => alEditar(caso)}>
                <Pencil aria-hidden="true" />
                Editar
              </Button>
              <Button type="button" variant="outline" onClick={() => setAnulando(true)}>
                <Ban aria-hidden="true" />
                Anular
              </Button>
            </>
          ) : undefined
        }
      >
        {error ? (
          <ErrorDeCarga mensaje={error} reintentar={cargar} />
        ) : caso === null ? (
          <ZonaCargando cargando esqueleto={<EsqueletoLista fichas={3} />} etiqueta="Cargando el caso"><></></ZonaCargando>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tono={ESTADO_CASO[caso.estado].tono}>{ESTADO_CASO[caso.estado].texto}</Pill>
              <Pill tono="marca" punto={false}>{caso.paso_etiqueta}</Pill>
              {caso.anulado_motivo ? <span className="text-sm text-rel-muted">Motivo: {caso.anulado_motivo}</span> : null}
            </div>

            {!caso.anulado_motivo ? (
              <Link className="block text-sm font-semibold text-rel-primary underline" to={`/sgsst/acciones?origen=caso&id=${caso.id}`}>
                Abrir acción de mejora
              </Link>
            ) : null}

            <ol className="flex flex-wrap gap-2" aria-label="Pasos del caso">
              {tipo.pasos.map((p) => (
                <li key={p.clave} aria-current={p.clave === caso.paso ? "step" : undefined}>
                  <Pill tono={p.clave === caso.paso ? "marca" : "neutro"} punto={false}>{p.etiqueta}</Pill>
                </li>
              ))}
            </ol>

            <dl className="grid gap-3 sm:grid-cols-2">
              <div><dt className="text-xs text-rel-muted">Cuándo ocurrió</dt><dd className="text-sm text-rel-dark">{fechaCorta(caso.ocurrio_el)}</dd></div>
              {caso.lugar ? <div><dt className="text-xs text-rel-muted">Dónde</dt><dd className="text-sm text-rel-dark">{caso.lugar}</dd></div> : null}
              {caso.responsable ? <div><dt className="text-xs text-rel-muted">Responsable</dt><dd className="text-sm text-rel-dark">{caso.responsable}</dd></div> : null}
              {caso.persona ? (
                <div>
                  <dt className="text-xs text-rel-muted">Persona afectada</dt>
                  <dd className="text-sm text-rel-dark">{caso.persona.oculta ? "Reservada (sin permiso para verla)" : (caso.persona.nombre ?? "Sin nombre")}</dd>
                </div>
              ) : null}
              {Object.entries(caso.datos).map(([k, v]) => (
                <div key={k}><dt className="text-xs text-rel-muted">{etiquetaCampo(k)?.etiqueta ?? k}</dt><dd className="text-sm break-words text-rel-dark">{valorCampo(k, v)}</dd></div>
              ))}
              {caso.descripcion ? (
                <div className="sm:col-span-2"><dt className="text-xs text-rel-muted">Qué pasó</dt><dd className="text-sm whitespace-pre-line text-rel-dark">{caso.descripcion}</dd></div>
              ) : null}
            </dl>

            {caso.plazos.length > 0 ? (
              <section aria-labelledby="caso-plazos">
                <h3 id="caso-plazos" className="text-sm font-semibold text-rel-dark">Plazos</h3>
                <ul className="mt-2 divide-y divide-rel-border">
                  {caso.plazos.map((p) => (
                    <li key={p.clave} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                      <span className="text-rel-dark">{p.etiqueta} · hasta el {fechaCorta(p.vence_el)}</span>
                      <span className="flex items-center gap-2">
                        {p.dias_restantes !== null && p.estado === "vigente" ? <span className="text-xs text-rel-muted">faltan {p.dias_restantes} días</span> : null}
                        <Pill tono={ESTADO_PLAZO[p.estado].tono}>{ESTADO_PLAZO[p.estado].texto}</Pill>
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-xs text-rel-muted">
                  Plazos sugeridos, pendientes de validar con un profesional. Orientan; no certifican el cumplimiento legal.
                </p>
              </section>
            ) : null}

            <section aria-labelledby="caso-soportes">
              <h3 id="caso-soportes" className="text-sm font-semibold text-rel-dark">Soportes</h3>
              {caso.soportes.length === 0 ? (
                <EstadoVacio escena="sgsstRevisionCumplimiento" titulo="Todavía no hay soportes" descripcion="Agrega el informe o el documento que respalda este caso." className="mt-2" />
              ) : (
                <div className="mt-2">
                  <ListaEnlaces
                    ocupado={ocupado}
                    enlaces={caso.soportes.map((s) => ({
                      id: s.id, titulo: s.titulo, url: s.url,
                      detalle: tipo.soportes.find((x) => x.clave === s.clave)?.etiqueta ?? "Otro",
                    }))}
                    alRetirar={puedeGestionar && abierto ? (id) => void correr(() => quitarSoporteCaso(caso.id, id)) : undefined}
                  />
                </div>
              )}
              {puedeGestionar && abierto ? (
                <form
                  className="mt-3 grid gap-3 sm:grid-cols-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void correr(async () => {
                      await agregarSoporteCaso(caso.id, soporte);
                      setSoporte({ clave: "", titulo: "", url: "" });
                    });
                  }}
                >
                  <Campo id="soporte-clave" etiqueta="Qué soporte es">
                    <Desplegable id="soporte-clave" value={soporte.clave} onChange={(e) => setSoporte((s) => ({ ...s, clave: e.target.value }))}>
                      <option value="">Elige</option>
                      {tipo.soportes.map((s) => <option key={s.clave} value={s.clave}>{s.etiqueta}</option>)}
                      <option value="otro">Otro</option>
                    </Desplegable>
                  </Campo>
                  <Campo id="soporte-titulo" etiqueta="Nombre">
                    <Input id="soporte-titulo" value={soporte.titulo} maxLength={160} onChange={(e) => setSoporte((s) => ({ ...s, titulo: e.target.value }))} />
                  </Campo>
                  <div className="sm:col-span-2">
                    <Campo id="soporte-url" etiqueta="Enlace" ayuda="Debe empezar por https://">
                      <Input id="soporte-url" type="url" value={soporte.url} maxLength={500} onChange={(e) => setSoporte((s) => ({ ...s, url: e.target.value }))} />
                    </Campo>
                  </div>
                  <div>
                    <Button type="submit" variant="outline" disabled={ocupado || !soporte.clave || !soporte.titulo.trim() || !soporte.url.trim()}>
                      Agregar soporte
                    </Button>
                  </div>
                </form>
              ) : null}
            </section>

            {fallo ? <p role="alert" className="text-sm text-rel-danger">{fallo}</p> : null}

            {puedeGestionar && abierto && caso.siguiente ? (
              <section aria-labelledby="caso-avanzar" className="space-y-3">
                <h3 id="caso-avanzar" className="text-sm font-semibold text-rel-dark">Siguiente paso: {caso.siguiente.etiqueta}</h3>
                {caso.siguiente.faltan.length > 0 ? (
                  <Aviso tono="atencion" titulo="Para avanzar falta">
                    {caso.siguiente.faltan.map((f) => f.etiqueta).join(", ")}.
                  </Aviso>
                ) : null}
                <Campo id="caso-nota" etiqueta="Nota del cambio" ayuda="Opcional. Queda en la bitácora.">
                  <Textarea id="caso-nota" rows={2} maxLength={500} value={nota} onChange={(e) => setNota(e.target.value)} />
                </Campo>
                <Button
                  type="button"
                  variant="rel"
                  disabled={ocupado || caso.siguiente.faltan.length > 0}
                  onClick={() => void correr(async () => {
                    await avanzarCaso(caso.id, nota.trim() || null);
                    setNota("");
                  })}
                >
                  <ArrowRight aria-hidden="true" />
                  Pasar a «{caso.siguiente.etiqueta}»
                </Button>
              </section>
            ) : null}

            <section aria-labelledby="caso-bitacora">
              <h3 id="caso-bitacora" className="text-sm font-semibold text-rel-dark">Bitácora</h3>
              <ol className="mt-2 space-y-2">
                {caso.eventos.map((ev, i) => (
                  <li key={i} className="text-sm text-rel-dark">
                    <span className="font-semibold">{ACCION_EVENTO[ev.accion]}</span>
                    {ev.accion === "avanzo" ? ` a «${etiquetaPaso(ev.a_paso)}»` : ""}
                    <span className="text-xs text-rel-muted"> · {fechaCorta(ev.en)}</span>
                    {ev.nota ? <span className="block text-xs text-rel-muted">{ev.nota}</span> : null}
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}
      </PanelLateral>

      <DialogoConfirmacion
        abierto={anulando}
        alCerrar={() => setAnulando(false)}
        titulo="¿Anular este caso?"
        descripcion="Un caso anulado no se edita ni se borra: queda en la bitácora con el motivo."
        tono="peligro"
        etiquetaConfirmar="Anular caso"
        etiquetaOcupado="Anulando…"
        ocupado={ocupado}
        confirmarDeshabilitado={!motivo.trim()}
        alConfirmar={() => void correr(async () => {
          await anularCaso(casoId, motivo.trim());
          setAnulando(false);
          setMotivo("");
        })}
      >
        <Campo id="caso-motivo" etiqueta="Motivo" obligatorio>
          <Input id="caso-motivo" value={motivo} maxLength={300} onChange={(e) => setMotivo(e.target.value)} />
        </Campo>
      </DialogoConfirmacion>
    </>
  );
}
