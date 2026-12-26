// Serie, ficha y cierre del último periodo terminado. Corregir lo cerrado pide motivo.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import {
  cerrarPeriodo, obtenerIndicador, type DetalleIndicador, type PermisosIndicadores,
} from "@/services/indicadoresService";
import { formatearDia } from "@/shared/formato/fecha";
import { Aviso } from "@/shared/ui/Aviso";
import { Campo } from "@/shared/ui/Campo";
import { CampoTexto } from "@/shared/ui/CampoTexto";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { LineaTemporal } from "@/shared/ui/reporte";

import { cifra, numero, periodo } from "./formato";

export function PanelIndicador({
  id, permisos, puedeAbrirAccion, alCerrar, alCambiado, alEditar,
}: {
  id: string;
  permisos: PermisosIndicadores;
  puedeAbrirAccion: boolean;
  alCerrar: () => void;
  alCambiado: () => void;
  alEditar: (indicador: DetalleIndicador) => void;
}) {
  const navegar = useNavigate();
  const [detalle, setDetalle] = useState<DetalleIndicador | null>(null);
  const [numerador, setNumerador] = useState("");
  const [denominador, setDenominador] = useState("");
  const [adicional, setAdicional] = useState("");
  const [analisis, setAnalisis] = useState("");
  const [motivo, setMotivo] = useState("");
  const [corrigiendo, setCorrigiendo] = useState(false);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    obtenerIndicador(id)
      .then((d) => {
        if (!vigente) return;
        setDetalle(d);
        // El denominador declarado llega sugerido; se confirma al cerrar.
        const sugerido = d.por_cerrar.denominador_calculado ? null : d.por_cerrar.denominador;
        setDenominador(sugerido === null ? "" : String(sugerido));
      })
      .catch((e: Error) => vigente && setError(e.message));
    return () => { vigente = false; };
  }, [id, intento]);

  const d = detalle;
  const pc = d?.por_cerrar;
  const nombrePeriodo = d && pc ? periodo(pc.periodo, d.periodicidad) : "";
  const cerrado = !!pc && pc.version > 0;
  const mostrarCierre = !!d && !!pc && permisos.cerrar && d.activo && (!cerrado || corrigiendo);
  const lleno =
    !!pc && analisis.trim() !== "" &&
    (pc.numerador_calculado || numerador !== "") &&
    (pc.denominador_calculado ? !!pc.denominador : Number(denominador) > 0) &&
    (!cerrado || motivo.trim() !== "");

  async function cerrar() {
    if (!d || !pc) return;
    setOcupado(true);
    setError("");
    try {
      await cerrarPeriodo(d.id, {
        periodo: pc.periodo,
        version_vista: pc.version,
        ...(pc.numerador_calculado ? {} : { numerador: Number(numerador) }),
        ...(pc.denominador_calculado ? {} : { denominador: Number(denominador) }),
        ...(pc.nombre_adicional && adicional !== "" ? { adicional: Number(adicional) } : {}),
        analisis,
        ...(cerrado ? { motivo } : {}),
      });
      toast({ title: `${nombrePeriodo} cerrado` });
      setCorrigiendo(false);
      setAnalisis("");
      setMotivo("");
      setIntento((n) => n + 1);
      alCambiado();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  const tope = d ? Math.max(d.meta, ...d.serie.map((p) => p.valor ?? 0)) * 1.15 || 1 : 1;

  return (
    <PanelLateral
      abierto
      alCerrar={alCerrar}
      antetitulo="Indicador"
      titulo={d?.nombre ?? "Cargando…"}
      ancho="lg"
      acciones={
        <>
          {d && permisos.gestionar ? (
            <Button type="button" variant="relOutline" onClick={() => alEditar(d)}>
              <Pencil aria-hidden="true" />
              Editar ficha
            </Button>
          ) : null}
          {mostrarCierre ? (
            <Button type="button" variant="rel" disabled={!lleno || ocupado} onClick={() => void cerrar()}>
              <Lock aria-hidden="true" />
              {cerrado ? "Guardar corrección" : `Cerrar ${nombrePeriodo}`}
            </Button>
          ) : null}
        </>
      }
    >
      <div className="space-y-5">
        {error ? <Aviso titulo="No se pudo">{error}</Aviso> : null}
        {d && pc ? (
          <>
            <LineaTemporal
              sinMuestra
              etiqueta={`Serie de ${d.nombre}`}
              dominio={[0, tope]}
              marcas={[0, d.meta]}
              formatear={numero}
              puntos={d.serie.map((p) => ({
                clave: p.periodo, etiqueta: periodo(p.periodo, d.periodicidad), valor: p.valor, n: p.valor === null ? 0 : 1,
              }))}
            />
            <dl className="grid gap-3 sm:grid-cols-2">
              {[
                ["Cómo se calcula", d.formula],
                ["De dónde sale", d.fuente],
                ["Meta", `${d.sentido === "maximo" ? "Máximo" : "Mínimo"} ${cifra(d.meta, d.unidad)}`],
                ["Quién responde", d.responde],
                ["Quién la recibe", d.recibe],
                ["Cada cuánto", d.periodicidad === "mensual" ? "Cada mes" : "Cada año"],
              ].map(([titulo, valor]) => (
                <div key={titulo}>
                  <dt className="text-xs font-semibold text-rel-muted">{titulo}</dt>
                  <dd className="text-sm text-rel-dark">{valor}</dd>
                </div>
              ))}
            </dl>

            {d.estado === "fuera" && puedeAbrirAccion ? (
              <Aviso tono="atencion" titulo="Fuera de meta">
                La acción no se crea sola.
                <Button type="button" variant="relOutline" className="mt-2 block" onClick={() => navegar(`/sgsst/acciones?origen=indicador&id=${d.id}`)}>
                  Abrir acción
                </Button>
              </Aviso>
            ) : null}

            {cerrado && !corrigiendo && permisos.cerrar ? (
              <Button type="button" variant="relOutline" onClick={() => setCorrigiendo(true)}>
                Corregir {nombrePeriodo}
              </Button>
            ) : null}

            {mostrarCierre ? (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Campo id="cierre-numerador" etiqueta={pc.numerador_calculado ? "Numerador (calculado)" : "Numerador"} obligatorio>
                    {pc.numerador_calculado ? (
                      <Input readOnly value={pc.numerador ?? ""} />
                    ) : (
                      <Input type="number" min={0} step="any" value={numerador} onChange={(e) => setNumerador(e.target.value)} />
                    )}
                  </Campo>
                  <Campo
                    id="cierre-denominador"
                    etiqueta={pc.denominador_calculado ? `${pc.nombre_denominador} (calculado)` : pc.nombre_denominador}
                    obligatorio
                    ayuda={!pc.denominador_calculado && pc.numerador_calculado ? "Sugerido con los colaboradores de hoy: confírmalo." : undefined}
                  >
                    {pc.denominador_calculado ? (
                      <Input readOnly value={pc.denominador ?? "Sin dato"} />
                    ) : (
                      <Input type="number" min={0} step="any" value={denominador} onChange={(e) => setDenominador(e.target.value)} />
                    )}
                  </Campo>
                  {pc.nombre_adicional ? (
                    <Campo id="cierre-adicional" etiqueta={pc.nombre_adicional} ayuda="Se suma al numerador. Déjalo vacío si no hubo.">
                      <Input type="number" min={0} step="any" value={adicional} onChange={(e) => setAdicional(e.target.value)} />
                    </Campo>
                  ) : null}
                </div>
                <CampoTexto id="cierre-analisis" etiqueta={`Análisis de ${nombrePeriodo}`} valor={analisis} alCambiar={setAnalisis} maxCaracteres={800} ayuda="Qué explica la cifra. Queda junto al periodo sellado." />
                {cerrado ? (
                  <CampoTexto id="cierre-motivo" etiqueta="Por qué se corrige" valor={motivo} alCambiar={setMotivo} maxCaracteres={300} />
                ) : null}
              </div>
            ) : null}

            {d.mediciones.length ? (
              <ul className="space-y-2" aria-label="Periodos cerrados">
                {d.mediciones.map((m) => (
                  <li key={`${m.periodo}-${m.version}`} className="text-sm">
                    <span className="font-semibold">{periodo(m.periodo, d.periodicidad)}: {cifra(m.valor, d.unidad)}</span>
                    <span className="text-rel-muted">
                      {" "}· {numero(m.numerador)}{m.adicional ? ` + ${numero(m.adicional)}` : ""} ÷ {numero(m.denominador)} · versión {m.version}, cerrada el {formatearDia(m.cerrado_el)}
                    </span>
                    <p className="text-rel-muted">{m.analisis}{m.motivo_correccion ? ` Corrección: ${m.motivo_correccion}` : ""}</p>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : null}
      </div>
    </PanelLateral>
  );
}
