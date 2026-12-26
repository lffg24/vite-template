// Inspecciones y listas de chequeo. El motor es del CORE; las cifras salen del servidor.
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ClipboardList, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import {
  accionDePlantilla, crearInspeccion, listarInspecciones, listarPlantillas, obtenerPermisosInspecciones,
  resumenInspecciones, type EstadoInspeccion, type Inspeccion, type PermisosInspecciones, type Plantilla,
  type ResumenInspecciones,
} from "@/services/inspeccionesService";
import { formatearDia } from "@/shared/formato/fecha";
import { Aviso } from "@/shared/ui/Aviso";
import { Campo } from "@/shared/ui/Campo";
import { DatePicker, isoLocal } from "@/shared/ui/DatePicker";
import { Desplegable } from "@/shared/ui/Desplegable";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { PageHeader } from "@/shared/ui/PageHeader";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { Pestanas } from "@/shared/ui/Pestanas";
import { Pill, type TonoPill } from "@/shared/ui/Pill";
import { CeldaPrincipal, TablaDatos } from "@/shared/ui/TablaDatos";

import { PanelInspeccion } from "./PanelInspeccion";
import { PanelPlantilla } from "./PanelPlantilla";

type Vista = "inspecciones" | "plantillas";

const ESTADO: Record<EstadoInspeccion, { texto: string; tono: TonoPill }> = {
  BORRADOR: { texto: "Borrador", tono: "neutro" },
  ENVIADA: { texto: "Enviada", tono: "info" },
  VALIDADA: { texto: "Validada", tono: "exito" },
  ANULADA: { texto: "Anulada", tono: "atencion" },
};
const porcentaje = (v: number | null) => (v === null ? "Sin dato" : `${v.toLocaleString("es-CO")} %`);

function NuevaInspeccion({ plantillas, alCerrar, alCreada }: {
  plantillas: Plantilla[];
  alCerrar: () => void;
  alCreada: (id: string) => void;
}) {
  const [plantilla, setPlantilla] = useState(plantillas[0]?.id ?? "");
  const [lugar, setLugar] = useState("");
  const [fecha, setFecha] = useState(() => isoLocal(new Date()));
  const [participantes, setParticipantes] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  // La misma clave mientras el formulario esté abierto: un reintento no duplica.
  const [clave] = useState(() => crypto.randomUUID());

  async function crear() {
    setOcupado(true);
    setError("");
    try {
      const { id } = await crearInspeccion({
        plantilla_id: plantilla, lugar, fecha, participantes: participantes.trim() || null, clave_operacion: clave,
      });
      alCreada(id);
    } catch (e) {
      setError((e as Error).message);
      setOcupado(false);
    }
  }

  return (
    <PanelLateral
      abierto
      alCerrar={alCerrar}
      titulo="Nueva inspección"
      descripcion="Elige la lista y el lugar. Las respuestas vienen después."
      alEnviar={(e) => {
        e.preventDefault();
        void crear();
      }}
      acciones={
        <>
          <Button type="button" variant="relOutline" onClick={alCerrar}>Cancelar</Button>
          <Button type="submit" variant="rel" disabled={ocupado || !plantilla || !lugar.trim()}>Empezar</Button>
        </>
      }
    >
      <div className="space-y-4">
        {error ? <Aviso titulo="No se pudo crear">{error}</Aviso> : null}
        <Campo id="insp-lista" etiqueta="Lista de chequeo">
          <Desplegable id="insp-lista" value={plantilla} onChange={(e) => setPlantilla(e.target.value)}>
            {plantillas.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </Desplegable>
        </Campo>
        <Campo id="insp-lugar" etiqueta="Lugar">
          <Input id="insp-lugar" maxLength={160} value={lugar} onChange={(e) => setLugar(e.target.value)} />
        </Campo>
        <DatePicker label="Fecha" value={fecha} onChange={setFecha} max={isoLocal(new Date())} />
        <Campo id="insp-participantes" etiqueta="Participantes (opcional)">
          <Input id="insp-participantes" maxLength={500} value={participantes} onChange={(e) => setParticipantes(e.target.value)} />
        </Campo>
      </div>
    </PanelLateral>
  );
}

export default function InspeccionesPage() {
  const [vista, setVista] = useState<Vista>("inspecciones");
  const [pagina, setPagina] = useState(1);
  const [tamano, setTamano] = useState(25);
  const [permisos, setPermisos] = useState<PermisosInspecciones>({ diligenciar: false, enviar: false, validar: false, plantillas: false });
  const [resumen, setResumen] = useState<ResumenInspecciones | null>(null);
  const [datos, setDatos] = useState<{ total: number; elementos: Inspeccion[] } | null>(null);
  const [plantillas, setPlantillas] = useState<Plantilla[] | null>(null);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const [creando, setCreando] = useState(false);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [editando, setEditando] = useState<{ plantilla: Plantilla | null } | null>(null);

  useEffect(() => {
    void obtenerPermisosInspecciones().then(setPermisos).catch(() => undefined);
  }, []);

  useEffect(() => {
    let vigente = true;
    setError("");
    const fallar = (e: Error) => vigente && setError(e.message);
    resumenInspecciones().then((r) => vigente && setResumen(r)).catch(fallar);
    listarInspecciones(pagina, tamano).then((d) => vigente && setDatos(d)).catch(fallar);
    listarPlantillas().then((p) => vigente && setPlantillas(p)).catch(fallar);
    return () => {
      vigente = false;
    };
  }, [pagina, tamano, intento]);

  const refrescar = useCallback(() => setIntento((n) => n + 1), []);
  const usables = (plantillas ?? []).filter((p) => p.estado === "PUBLICADA");

  async function accion(p: Plantilla, cual: "copiar" | "nueva-version" | "publicar" | "retirar", hecho: string) {
    try {
      await accionDePlantilla(p.id, cual);
      toast({ title: hecho });
      refrescar();
    } catch (e) {
      toast({ title: "No se pudo", description: (e as Error).message, variant: "destructive" });
    }
  }

  const nueva = permisos.diligenciar && usables.length ? (
    <Button type="button" variant="rel" onClick={() => setCreando(true)}>
      <Plus aria-hidden="true" />
      Nueva inspección
    </Button>
  ) : undefined;
  const nuevaLista = permisos.plantillas ? (
    <Button type="button" variant="relOutline" onClick={() => setEditando({ plantilla: null })}>
      <Plus aria-hidden="true" />
      Nueva lista
    </Button>
  ) : null;

  const accionesDe = (p: Plantilla) => {
    if (!permisos.plantillas) return null;
    const boton = (texto: string, al: () => void) => (
      <Button type="button" variant="relOutline" onClick={al}>{texto}</Button>
    );
    if (p.origen === "PLATAFORMA") return boton("Copiar para adaptar", () => void accion(p, "copiar", "Copiada como borrador"));
    if (p.estado === "BORRADOR") {
      return (
        <span className="flex flex-wrap justify-end gap-2">
          {boton("Editar", () => setEditando({ plantilla: p }))}
          {boton("Publicar", () => void accion(p, "publicar", "Lista publicada"))}
        </span>
      );
    }
    if (p.estado === "PUBLICADA") {
      return (
        <span className="flex flex-wrap justify-end gap-2">
          {boton("Nueva versión", () => void accion(p, "nueva-version", "Borrador de la nueva versión"))}
          {boton("Retirar", () => void accion(p, "retirar", "Lista retirada"))}
        </span>
      );
    }
    return null;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo="Seguridad y salud"
        titulo="Inspecciones"
        descripcion="Listas de chequeo por lugar. Cada hallazgo puede convertirse en un caso de seguimiento."
        illustration="sgsstCheck"
        ambiente="esquina"
        accion={nueva}
      />

      {error ? (
        <ErrorDeCarga mensaje={error} reintentar={refrescar} />
      ) : (
        <>
          {resumen ? (
            <div className="@container">
              <div className="grid gap-3 @[36rem]:grid-cols-3">
                <IndicadorKpi
                  etiqueta="Cumplimiento (90 días)" valor={porcentaje(resumen.cumplimiento)} icono={CheckCircle2}
                  contexto={resumen.enviadas === 1 ? "1 inspección enviada" : `${resumen.enviadas} inspecciones enviadas`}
                />
                <IndicadorKpi
                  etiqueta="Hallazgos" valor={resumen.hallazgos} icono={AlertTriangle}
                  tono={resumen.hallazgos_sin_caso ? "atencion" : "neutro"} contexto={`${resumen.hallazgos_sin_caso} sin caso de seguimiento`}
                />
                <IndicadorKpi etiqueta="Borradores" valor={resumen.borradores} icono={ClipboardList} contexto="No cuentan en las cifras" />
              </div>
            </div>
          ) : null}

          <Pestanas<Vista>
            desplazable
            etiqueta="Vistas de inspecciones"
            valor={vista}
            alCambiar={setVista}
            pestanas={[
              { id: "inspecciones", nombre: "Inspecciones", cuenta: datos?.total },
              { id: "plantillas", nombre: "Listas", cuenta: plantillas?.length },
            ]}
          >
            {vista === "inspecciones" ? (
              datos && datos.total === 0 ? (
                <EstadoVacio
                  escena="sgsstCheck"
                  titulo="Aún no hay inspecciones"
                  descripcion="Elige una lista de chequeo y un lugar para hacer la primera."
                  accion={nueva}
                />
              ) : (
                <TablaDatos<Inspeccion>
                  etiquetaTabla="Inspecciones"
                  etiquetaElemento="inspecciones"
                  tarjetasBajo={640}
                  filas={datos?.elementos ?? []}
                  cargando={datos === null}
                  claveFila={(i) => i.id}
                  alActivarFila={(i) => setAbierta(i.id)}
                  control={{ pagina, tamano, total: datos?.total ?? 0, onPagina: setPagina, onTamano: (n) => { setTamano(n); setPagina(1); } }}
                  columnas={[
                    { clave: "plantilla", titulo: "Inspección", movil: "titular", celda: (i) => <CeldaPrincipal titulo={i.plantilla} apoyo={i.lugar} alAbrir={() => setAbierta(i.id)} /> },
                    { clave: "fecha", titulo: "Fecha", celda: (i) => <span className="whitespace-nowrap">{formatearDia(i.fecha)}</span> },
                    { clave: "cumplimiento", titulo: "Cumplimiento", celda: (i) => porcentaje(i.cumplimiento) },
                    { clave: "hallazgos", titulo: "Hallazgos", alineacion: "derecha", celda: (i) => i.hallazgos },
                    { clave: "estado", titulo: "Estado", celda: (i) => <Pill tono={ESTADO[i.estado].tono}>{ESTADO[i.estado].texto}</Pill> },
                  ]}
                />
              )
            ) : (
              <div className="space-y-3">
                {nuevaLista ? <div className="flex justify-end">{nuevaLista}</div> : null}
                <TablaDatos<Plantilla>
                  etiquetaTabla="Listas de chequeo"
                  etiquetaElemento="listas"
                  tarjetasBajo={720}
                  filas={plantillas ?? []}
                  cargando={plantillas === null}
                  claveFila={(p) => p.id}
                  vacio="Todavía no hay listas de chequeo"
                  escenaVacio="checklist"
                  columnas={[
                    { clave: "nombre", titulo: "Lista", movil: "titular", celda: (p) => <CeldaPrincipal titulo={p.nombre} apoyo={`Versión ${p.version} · ${p.esquema.campos.length} preguntas`} /> },
                    { clave: "origen", titulo: "Origen", celda: (p) => <Pill tono={p.origen === "EMPRESA" ? "marca" : "neutro"}>{p.origen === "EMPRESA" ? "Propia" : "Base, por validar"}</Pill> },
                    { clave: "estado", titulo: "Estado", celda: (p) => <Pill tono={p.estado === "PUBLICADA" ? "exito" : p.estado === "BORRADOR" ? "atencion" : "neutro"}>{p.estado === "PUBLICADA" ? "Publicada" : p.estado === "BORRADOR" ? "Borrador" : "Retirada"}</Pill> },
                    { clave: "acciones", titulo: "Acciones", soloAcciones: true, celda: accionesDe },
                  ]}
                />
              </div>
            )}
          </Pestanas>
        </>
      )}

      {creando ? (
        <NuevaInspeccion
          plantillas={usables}
          alCerrar={() => setCreando(false)}
          alCreada={(id) => {
            setCreando(false);
            setAbierta(id);
            refrescar();
          }}
        />
      ) : null}
      {abierta ? <PanelInspeccion inspeccionId={abierta} permisos={permisos} alCerrar={() => setAbierta(null)} alCambiar={refrescar} /> : null}
      {editando ? (
        <PanelPlantilla
          plantilla={editando.plantilla}
          alCerrar={() => setEditando(null)}
          alGuardado={() => {
            setEditando(null);
            toast({ title: "Borrador guardado" });
            refrescar();
          }}
        />
      ) : null}
    </div>
  );
}
