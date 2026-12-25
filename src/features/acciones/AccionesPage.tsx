// Correctivas, preventivas y de mejora, con verificación de eficacia. El motor es del CORE.
// Llega con `?origen=&id=` cuando se abre desde una inspección o un indicador.
import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Plus, SearchCheck, Wrench } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { useAnchoMenorQue } from "@/hooks/useAnchoMenorQue";
import {
  listarAcciones, obtenerAccion, obtenerOrigen, obtenerPermisosAcciones, type Accion, type DetalleAccion,
  type PasoAccion, type PermisosAcciones, type TipoAccion,
} from "@/services/accionesService";
import { formatearDia } from "@/shared/formato/fecha";
import { Aviso } from "@/shared/ui/Aviso";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { PageHeader } from "@/shared/ui/PageHeader";
import { VistaTareas, type ColumnaTablero, type TareaVista } from "@/shared/ui/tablero";

import { DialogoDeAccion, type Movimiento } from "./DialogoDeAccion";
import { PanelNuevaAccion, type OrigenElegido } from "./PanelNuevaAccion";

const COLUMNAS: ColumnaTablero[] = [
  { id: "por_iniciar", titulo: "Por iniciar", tono: "neutro", descripcion: "Definida, sin empezar." },
  { id: "en_ejecucion", titulo: "En ejecución", tono: "info", descripcion: "Alguien la está haciendo." },
  { id: "por_verificar", titulo: "Verificar eficacia", tono: "atencion", descripcion: "Hecha: falta comprobar que funcionó." },
  { id: "cerrada", titulo: "Cerrada eficaz", tono: "exito", descripcion: "Comprobada. Ya no cambia." },
];
const TIPOS: Record<TipoAccion, string> = { correctiva: "Correctiva", preventiva: "Preventiva", mejora: "De mejora" };
const EVENTOS: Record<string, string> = {
  creada: "Creada", iniciada: "Iniciada", hecha: "Marcada como hecha", no_eficaz: "No fue eficaz",
  cerrada: "Cerrada como eficaz", fecha: "Cambió la fecha límite", anulada: "Anulada",
};

/** El único destino posible desde cada paso, y qué diálogo lo pide. */
function movimientoHacia(accion: Accion, destino: string): Movimiento | null {
  const siguiente: Partial<Record<PasoAccion, PasoAccion>> = {
    por_iniciar: "en_ejecucion", en_ejecucion: "por_verificar", por_verificar: "cerrada",
  };
  // Devolver de «verificar» a «ejecución» es decir que no fue eficaz.
  if (accion.paso === "por_verificar" && (destino === "cerrada" || destino === "en_ejecucion")) return "verificar";
  return siguiente[accion.paso] === destino ? "avanzar" : null;
}

const aTarea = (a: Accion): TareaVista<Accion> => ({
  id: a.id,
  clave: `AC-${String(a.numero).padStart(3, "0")}`,
  titulo: a.titulo,
  columna: a.paso,
  vence: a.paso === "cerrada" ? undefined : a.vence_el,
  etiquetas: [{ texto: TIPOS[a.tipo] }, { texto: a.origen.rotulo }],
  responsables: [{ id: a.responsable, nombre: a.responsable }],
  origen: a,
});

export default function AccionesPage() {
  // Se mide el hueco disponible, no la ventana: cuatro columnas no caben junto al menú.
  const [refVista, angosto] = useAnchoMenorQue(860);
  const [parametros, setParametros] = useSearchParams();
  const [acciones, setAcciones] = useState<Accion[] | null>(null);
  const [permisos, setPermisos] = useState<PermisosAcciones>({ gestionar: false, verificar: false });
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const [abiertaId, setAbiertaId] = useState<string | null>(null);
  const [detalleAbierto, setDetalle] = useState<DetalleAccion | null>(null);
  const [moviendo, setMoviendo] = useState<{ accion: Accion; movimiento: Movimiento } | null>(null);
  const [nueva, setNueva] = useState<{ origen: OrigenElegido | null } | null>(null);
  const refrescar = useCallback(() => setIntento((n) => n + 1), []);

  useEffect(() => {
    void obtenerPermisosAcciones().then(setPermisos).catch(() => undefined);
  }, []);

  useEffect(() => {
    let vigente = true;
    setError("");
    listarAcciones()
      .then((d) => vigente && setAcciones(d))
      .catch((e: Error) => vigente && setError(e.message));
    return () => { vigente = false; };
  }, [intento]);

  useEffect(() => {
    let vigente = true;
    setDetalle(null);
    if (abiertaId) {
      obtenerAccion(abiertaId)
        .then((d) => vigente && setDetalle(d))
        .catch((e: Error) => vigente && toast({ title: "No se pudo abrir", description: e.message }));
    }
    return () => { vigente = false; };
  }, [abiertaId, intento]);

  const origenTipo = parametros.get("origen");
  const origenId = parametros.get("id");
  useEffect(() => {
    if (!origenTipo || !origenId) return;
    void obtenerOrigen(origenTipo, origenId)
      .then((origen) => setNueva({ origen }))
      .catch((e: Error) => toast({ title: "No se pudo abrir la acción", description: e.message }))
      .finally(() => setParametros({}, { replace: true }));
  }, [origenTipo, origenId, setParametros]);

  const lista = acciones ?? [];
  const abiertas = lista.filter((a) => a.paso !== "cerrada");
  const puede = (m: Movimiento) => (m === "verificar" ? permisos.verificar : permisos.gestionar);
  const pedir = (accion: Accion, movimiento: Movimiento) => setMoviendo({ accion, movimiento });
  const botonNueva = permisos.gestionar ? (
    <Button type="button" variant="rel" onClick={() => setNueva({ origen: null })}>
      <Plus aria-hidden="true" />
      Nueva acción
    </Button>
  ) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo="Mejora continua"
        titulo="Acciones"
        illustration="sgsstPlanCorrectivo"
        ambiente="esquina"
        descripcion="Correctivas, preventivas y de mejora. Nada se cierra sin comprobar que funcionó."
      />

      {error ? (
        <ErrorDeCarga mensaje={error} reintentar={refrescar} />
      ) : (
        <>
          {acciones ? (
            <div className="flex flex-wrap gap-3 [&>*]:flex-1 [&>*]:basis-[8.5rem]">
              <IndicadorKpi etiqueta="Vencidas" valor={abiertas.filter((a) => a.vencida).length} contexto="Abiertas con la fecha cumplida" icono={AlertTriangle} tono="atencion" />
              <IndicadorKpi etiqueta="Por verificar" valor={abiertas.filter((a) => a.paso === "por_verificar").length} contexto="Hechas, sin comprobar" icono={SearchCheck} />
              <IndicadorKpi etiqueta="Abiertas" valor={abiertas.length} contexto={`de ${lista.length} en el tablero`} icono={Wrench} />
            </div>
          ) : null}

          <div ref={refVista}>
            {acciones && !acciones.length ? (
              <EstadoVacio
                titulo="Todavía no hay acciones"
                descripcion="Créalas aquí o desde un hallazgo de inspección o un indicador fuera de meta."
                escena="sgsstPlanCorrectivo"
                accion={botonNueva}
              />
            ) : (
              <VistaTareas<Accion>
                key={angosto ? "angosto" : "ancho"}
                vistaInicial={angosto ? "lista" : "tablero"}
                nombreElemento="acciones"
                cargando={!acciones}
                columnas={COLUMNAS}
                tareas={lista.map(aTarea)}
                acciones={botonNueva}
                alCambiarTareaAbierta={setAbiertaId}
                alSolicitarMovimiento={(t, destino) => {
                  const a = t.origen!;
                  const m = movimientoHacia(a, destino.id);
                  if (m && puede(m)) pedir(a, m);
                  else
                    toast({
                      title: m ? "No tienes permiso para ese paso" : "Ese salto no se puede",
                      description: m ? undefined : "Las acciones avanzan una etapa a la vez y las cerradas no se reabren.",
                    });
                }}
                detalle={(t, abrir) => {
                  const a = t.origen!;
                  const completo = detalleAbierto?.id === a.id ? detalleAbierto : null;
                  const siguiente: Movimiento = a.paso === "por_verificar" ? "verificar" : "avanzar";
                  const abrirDialogo = (m: Movimiento) => { abrir(null); setAbiertaId(null); pedir(a, m); };
                  return {
                    descripcion: a.causa ? (
                      <><strong>Causa:</strong> {a.causa}</>
                    ) : a.paso === "por_iniciar" ? "La causa se pide al iniciar." : undefined,
                    campos: [
                      { etiqueta: "Tipo", valor: TIPOS[a.tipo] },
                      {
                        etiqueta: "Salió de",
                        valor: a.origen.ruta ? (
                          <Link className="font-semibold text-rel-primary underline" to={a.origen.ruta}>{a.origen.rotulo}</Link>
                        ) : a.origen.rotulo,
                      },
                      { etiqueta: "A cargo", valor: a.responsable },
                      {
                        etiqueta: "Fecha límite",
                        valor: a.vence_el === a.vence_original
                          ? formatearDia(a.vence_el)
                          : `${formatearDia(a.vence_el)} (antes ${formatearDia(a.vence_original)})`,
                      },
                    ],
                    cargandoActividad: !completo,
                    actividad: completo?.historial.map((h, i) => ({
                      id: String(i),
                      autor: h.autor,
                      texto: h.nota ? `${EVENTOS[h.tipo] ?? h.tipo}: ${h.nota}` : EVENTOS[h.tipo] ?? h.tipo,
                      cuando: formatearDia(h.en.slice(0, 10)),
                    })),
                    acciones: a.paso === "cerrada" ? (
                      <Aviso tono="exito" titulo="Cerrada y verificada">
                        Queda como registro; no se edita.{completo?.misma_persona ? " La verificó la misma persona que la hizo." : ""}
                      </Aviso>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {puede(siguiente) ? (
                          <Button type="button" variant="rel" onClick={() => abrirDialogo(siguiente)}>
                            <CheckCircle2 aria-hidden="true" />
                            {siguiente === "verificar" ? "Verificar eficacia" : a.paso === "por_iniciar" ? "Iniciar" : "Marcar como hecha"}
                          </Button>
                        ) : null}
                        {permisos.gestionar ? (
                          <>
                            <Button type="button" variant="relOutline" onClick={() => abrirDialogo("fecha")}>Cambiar fecha</Button>
                            <Button type="button" variant="relOutline" onClick={() => abrirDialogo("anular")}>Anular</Button>
                          </>
                        ) : null}
                      </div>
                    ),
                  };
                }}
              />
            )}
          </div>
        </>
      )}

      {moviendo ? (
        <DialogoDeAccion
          {...moviendo}
          alCerrar={() => { setMoviendo(null); refrescar(); }}
          alHecho={() => { setMoviendo(null); refrescar(); toast({ title: "Guardado" }); }}
        />
      ) : null}
      {nueva ? (
        <PanelNuevaAccion
          origen={nueva.origen}
          alCerrar={() => setNueva(null)}
          alCreada={() => { setNueva(null); refrescar(); toast({ title: "Acción creada" }); }}
        />
      ) : null}
    </div>
  );
}
