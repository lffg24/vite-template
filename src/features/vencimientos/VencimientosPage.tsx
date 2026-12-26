// Qué venció y qué viene, reunido de cada módulo. El motor es del CORE.
// Una fuente que no respondió se nombra: nunca se presenta como «todo al día».
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlarmClock, AlertTriangle, CircleHelp, Settings2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import {
  listarVencimientos, obtenerPermisosVencimientos, type EstadoVencimiento, type PaginaVencimientos,
  type Vencimiento,
} from "@/services/vencimientosService";
import { formatearDia } from "@/shared/formato/fecha";
import { Aviso } from "@/shared/ui/Aviso";
import { Desplegable } from "@/shared/ui/Desplegable";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pill } from "@/shared/ui/Pill";
import { CeldaPrincipal, TablaDatos } from "@/shared/ui/TablaDatos";

import { PanelAvisos } from "./PanelAvisos";

type Filtro = "todos" | EstadoVencimiento;

export default function VencimientosPage() {
  const navegar = useNavigate();
  const [estado, setEstado] = useState<Filtro>("todos");
  const [fuente, setFuente] = useState("");
  const [pagina, setPagina] = useState(1);
  const [tamano, setTamano] = useState(25);
  const [datos, setDatos] = useState<PaginaVencimientos | null>(null);
  const [configurar, setConfigurar] = useState(false);
  const [ajustando, setAjustando] = useState(false);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    void obtenerPermisosVencimientos().then((p) => setConfigurar(p.configurar)).catch(() => undefined);
  }, []);

  useEffect(() => {
    let vigente = true;
    setError("");
    listarVencimientos({ fuente, estado: estado === "todos" ? "" : estado, pagina, tamano })
      .then((d) => vigente && setDatos(d))
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [fuente, estado, pagina, tamano, intento]);

  const refrescar = useCallback(() => setIntento((n) => n + 1), []);
  const fuentes = datos?.fuentes ?? [];
  const consultadas = fuentes.filter((f) => f.situacion === "consultada");
  const caidas = fuentes.filter((f) => f.situacion === "sin_consultar");
  const activas = fuentes.filter((f) => f.situacion !== "apagada" && f.situacion !== "sin_permiso");
  const vencidos = consultadas.reduce((n, f) => n + (f.vencidos ?? 0), 0);
  const porVencer = consultadas.reduce((n, f) => n + (f.por_vencer ?? 0), 0);
  const sinNada = datos !== null && vencidos + porVencer === 0;
  const todoConsultado = consultadas.length > 0 && caidas.length === 0;

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo="Seguridad y salud"
        titulo="Vencimientos"
        descripcion="Lo que venció y lo que viene, reunido de cada módulo. Se consulta en el momento."
        illustration="agenda"
        ambiente="esquina"
        accion={
          configurar ? (
            <Button type="button" variant="relOutline" onClick={() => setAjustando(true)}>
              <Settings2 aria-hidden="true" />
              Avisos
            </Button>
          ) : undefined
        }
      />

      {error ? (
        <ErrorDeCarga mensaje={error} reintentar={refrescar} />
      ) : (
        <>
          {caidas.length ? (
            <Aviso tono="atencion" titulo="Hay información sin consultar">
              No pudimos revisar: {caidas.map((f) => f.nombre).join(", ")}. Lo que ves no está completo.
            </Aviso>
          ) : null}
          {datos ? (
            <div className="@container">
              <div className="grid gap-3 @[36rem]:grid-cols-3">
                <IndicadorKpi
                  etiqueta="Vencidos" valor={consultadas.length ? vencidos : "Sin dato"} icono={AlertTriangle}
                  tono={vencidos ? "peligro" : "neutro"} contexto="Requieren acción"
                />
                <IndicadorKpi
                  etiqueta="Por vencer" valor={consultadas.length ? porVencer : "Sin dato"} icono={AlarmClock}
                  tono={porVencer ? "atencion" : "neutro"} contexto="Dentro de la anticipación"
                />
                <IndicadorKpi
                  etiqueta="Fuentes revisadas" valor={`${consultadas.length} de ${activas.length}`} icono={CircleHelp}
                  tono={caidas.length ? "atencion" : "neutro"} contexto="Según tus permisos y los avisos activos"
                />
              </div>
            </div>
          ) : null}

          {sinNada ? (
            <EstadoVacio
              escena="agenda"
              titulo={todoConsultado ? "Nada vencido ni por vencer" : "No hay información para mostrar"}
              descripcion={
                todoConsultado
                  ? "En las fuentes revisadas no hay pendientes dentro de la anticipación."
                  : "No se revisó todo: esto no significa que esté al día."
              }
            />
          ) : (
            <TablaDatos<Vencimiento>
              etiquetaTabla="Vencimientos"
              etiquetaElemento="vencimientos"
              tarjetasBajo={640}
              filas={datos?.elementos ?? []}
              cargando={datos === null}
              claveFila={(v) => `${v.fuente}:${v.referencia}`}
              alActivarFila={(v) => navegar(v.ruta)}
              vacio="Nada coincide con estos filtros."
              control={{ pagina, tamano, total: datos?.total ?? 0, onPagina: setPagina, onTamano: (n) => { setTamano(n); setPagina(1); } }}
              cabecera={
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <FiltroChips<Filtro>
                    etiqueta="Filtrar por estado"
                    valor={estado}
                    alCambiar={(v) => { setEstado(v); setPagina(1); }}
                    opciones={[
                      { valor: "todos", etiqueta: "Todos", cuenta: vencidos + porVencer },
                      { valor: "vencido", etiqueta: "Vencidos", cuenta: vencidos, tono: "peligro" },
                      { valor: "por_vencer", etiqueta: "Por vencer", cuenta: porVencer, tono: "atencion" },
                    ]}
                  />
                  <Desplegable aria-label="Fuente" className="lg:w-64" value={fuente} onChange={(e) => { setFuente(e.target.value); setPagina(1); }}>
                    <option value="">Todas las fuentes</option>
                    {consultadas.map((f) => <option key={f.fuente} value={f.fuente}>{f.nombre}</option>)}
                  </Desplegable>
                </div>
              }
              columnas={[
                {
                  clave: "que", titulo: "Qué vence", movil: "titular",
                  celda: (v) => <CeldaPrincipal titulo={v.titulo} apoyo={v.detalle} alAbrir={() => navegar(v.ruta)} />,
                },
                { clave: "fuente", titulo: "Viene de", celda: (v) => <Link className="underline-offset-4 hover:underline" to={v.ruta}>{v.fuente_nombre}</Link> },
                { clave: "responsable", titulo: "A cargo", celda: (v) => v.responsable ?? "—" },
                { clave: "fecha", titulo: "Fecha", celda: (v) => <span className="whitespace-nowrap">{formatearDia(v.fecha)}</span> },
                {
                  clave: "estado", titulo: "Estado",
                  celda: (v) => <Pill tono={v.estado === "vencido" ? "peligro" : "atencion"}>{v.estado === "vencido" ? "Vencido" : "Por vencer"}</Pill>,
                },
              ]}
            />
          )}
        </>
      )}

      {ajustando ? (
        <PanelAvisos
          alCerrar={() => setAjustando(false)}
          alGuardado={() => {
            setAjustando(false);
            toast({ title: "Avisos guardados" });
            refrescar();
          }}
        />
      ) : null}
    </div>
  );
}
