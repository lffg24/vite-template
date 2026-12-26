// Diligenciar y revisar UNA inspección. Lo enviado es solo lectura; desde ahí
// cada hallazgo puede abrir su caso de seguimiento.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Minus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import {
  abrirCasoDeHallazgo, anularInspeccion, enviarInspeccion, guardarInspeccion, obtenerInspeccion,
  validarInspeccion, type CampoLista, type DetalleInspeccion, type PermisosInspecciones,
} from "@/services/inspeccionesService";
import { formatearDia } from "@/shared/formato/fecha";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { DialogoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import { OpcionesSegmentadas, type OpcionSegmentada } from "@/shared/ui/OpcionesSegmentadas";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { BarraProgreso } from "@/shared/ui/Progreso";

/** Las opciones de una pregunta, con el tono que les da la plantilla (no su texto). */
function opcionesDe(campo: CampoLista): OpcionSegmentada<string>[] {
  const valores: (string | boolean)[] = campo.tipo === "booleano" ? [true, false] : campo.opciones ?? [];
  return valores.map((v) => {
    const hallazgo = campo.hallazgo_en?.includes(v);
    const noAplica = campo.no_aplica_en?.includes(v);
    return {
      valor: String(v),
      etiqueta: typeof v === "boolean" ? (v ? "Sí" : "No") : v,
      tono: hallazgo ? "peligro" : noAplica ? "neutro" : "exito",
      icono: hallazgo ? X : noAplica ? Minus : Check,
    };
  });
}

export function PanelInspeccion({
  inspeccionId,
  permisos,
  alCerrar,
  alCambiar,
}: {
  inspeccionId: string;
  permisos: PermisosInspecciones;
  alCerrar: () => void;
  alCambiar: () => void;
}) {
  const [detalle, setDetalle] = useState<DetalleInspeccion | null>(null);
  const [respuestas, setRespuestas] = useState<DetalleInspeccion["respuestas"]>({});
  const [notas, setNotas] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [anulando, setAnulando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let vigente = true;
    obtenerInspeccion(inspeccionId)
      .then((d) => {
        if (!vigente) return;
        setDetalle(d);
        setRespuestas(d.respuestas);
        setNotas(d.observaciones);
      })
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [inspeccionId, version]);

  const campos = detalle?.esquema.campos ?? [];
  const borrador = detalle?.estado === "BORRADOR";
  const editable = borrador && permisos.diligenciar;
  const esHallazgo = (c: CampoLista) => c.codigo in respuestas && !!c.hallazgo_en?.includes(respuestas[c.codigo]);
  const respondidas = campos.filter((c) => c.codigo in respuestas).length;
  const faltaRespuesta = campos.some((c) => c.requerido && !(c.codigo in respuestas));
  const faltaNota =
    detalle?.esquema.exige_observacion !== false && campos.some((c) => esHallazgo(c) && !notas[c.codigo]?.trim());

  async function hacer(accion: () => Promise<unknown>, hecho: string) {
    setOcupado(true);
    setError("");
    try {
      await accion();
      toast({ title: hecho });
      setVersion((v) => v + 1);
      alCambiar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  const guardar = () =>
    guardarInspeccion(inspeccionId, {
      respuestas,
      observaciones: Object.fromEntries(campos.filter(esHallazgo).map((c) => [c.codigo, notas[c.codigo] ?? ""])),
      lugar: detalle!.lugar,
      fecha: detalle!.fecha,
      participantes: detalle!.participantes,
    });

  return (
    <>
      <PanelLateral
        abierto
        alCerrar={alCerrar}
        antetitulo={detalle ? `${detalle.lugar} · ${formatearDia(detalle.fecha)}` : "Inspección"}
        titulo={detalle?.plantilla ?? "Cargando…"}
        descripcion={
          detalle?.estado === "ANULADA"
            ? `Anulada: ${detalle.motivo_anulacion ?? "sin motivo registrado"}`
            : borrador
              ? "Responde cada punto. Puedes guardar y seguir después."
              : "Enviada: ya no se modifica."
        }
        acciones={
          !detalle ? undefined : editable ? (
            <>
              <Button type="button" variant="relOutline" disabled={ocupado} onClick={() => void hacer(guardar, "Borrador guardado")}>
                Guardar borrador
              </Button>
              {permisos.enviar ? (
                <Button
                  type="button"
                  variant="rel"
                  disabled={ocupado || faltaRespuesta || faltaNota}
                  onClick={() => void hacer(async () => { await guardar(); await enviarInspeccion(inspeccionId); }, "Inspección enviada")}
                >
                  Enviar
                </Button>
              ) : null}
            </>
          ) : permisos.validar && !borrador && detalle.estado !== "ANULADA" ? (
            <>
              <Button type="button" variant="relOutline" disabled={ocupado} onClick={() => setAnulando(true)}>
                Anular
              </Button>
              {detalle.estado === "ENVIADA" ? (
                <Button type="button" variant="rel" disabled={ocupado} onClick={() => void hacer(() => validarInspeccion(inspeccionId), "Inspección validada")}>
                  Validar
                </Button>
              ) : null}
            </>
          ) : undefined
        }
      >
        <div className="space-y-4">
          {error ? <Aviso titulo="No se pudo">{error}</Aviso> : null}
          {editable ? (
            <BarraProgreso
              valor={campos.length ? Math.round((respondidas / campos.length) * 100) : 0}
              etiqueta={`${respondidas} de ${campos.length} respondidas`}
              mostrarPorcentaje
            />
          ) : null}
          {campos.map((c, i) => (
            <Caja key={c.codigo} aire="ajustado">
              <OpcionesSegmentadas
                leyenda={`${i + 1}. ${c.etiqueta}`}
                opciones={opcionesDe(c)}
                valor={c.codigo in respuestas ? String(respuestas[c.codigo]) : null}
                deshabilitado={!editable}
                alCambiar={(v) => setRespuestas((r) => ({ ...r, [c.codigo]: c.tipo === "booleano" ? v === "true" : v }))}
              />
              {esHallazgo(c) ? (
                <div className="mt-3 space-y-2">
                  {editable ? (
                    <Textarea
                      aria-label={`Observación del hallazgo ${i + 1}`}
                      placeholder={detalle?.esquema.exige_observacion === false ? "Qué encontraste" : "Qué encontraste (obligatorio)"}
                      maxLength={1000}
                      value={notas[c.codigo] ?? ""}
                      onChange={(e) => setNotas((n) => ({ ...n, [c.codigo]: e.target.value }))}
                    />
                  ) : notas[c.codigo] ? (
                    <p className="text-sm text-rel-muted">{notas[c.codigo]}</p>
                  ) : null}
                  {detalle && ["ENVIADA", "VALIDADA"].includes(detalle.estado) ? (
                    <Link className="block text-sm font-semibold text-rel-primary underline" to={`/sgsst/acciones?origen=inspeccion&id=${inspeccionId}`}>
                      Abrir acción de mejora
                    </Link>
                  ) : null}
                  {detalle && ["ENVIADA", "VALIDADA"].includes(detalle.estado) ? (
                    detalle.casos_por_campo[c.codigo] ? (
                      <p className="text-sm font-semibold text-rel-success">Con caso de seguimiento en «Casos».</p>
                    ) : (
                      <Button type="button" variant="relOutline" disabled={ocupado} onClick={() => void hacer(() => abrirCasoDeHallazgo(inspeccionId, c.codigo), "Caso abierto")}>
                        Abrir caso de seguimiento
                      </Button>
                    )
                  ) : null}
                </div>
              ) : null}
            </Caja>
          ))}
          {editable && (faltaRespuesta || faltaNota) ? (
            <Aviso tono="info" titulo="Para enviar">Faltan respuestas o la observación de algún hallazgo.</Aviso>
          ) : null}
        </div>
      </PanelLateral>
      <DialogoConfirmacion
        abierto={anulando}
        titulo="Anular la inspección"
        descripcion="Se conserva como registro, pero deja de contar en las cifras."
        etiquetaConfirmar="Anular"
        confirmarDeshabilitado={!motivo.trim()}
        alCerrar={() => setAnulando(false)}
        alConfirmar={() => {
          setAnulando(false);
          void hacer(() => anularInspeccion(inspeccionId, motivo), "Inspección anulada");
        }}
      >
        <Input aria-label="Motivo de la anulación" placeholder="Motivo" maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
      </DialogoConfirmacion>
    </>
  );
}
