// Mapa del sistema: las fases, sus componentes y cada requisito. Unos se marcan y
// se respaldan; los demás se gestionan en su pantalla y aquí no tienen casilla.
//
// Es del CORE: cada módulo la monta con su ruta del API y dice qué componentes
// ya tienen pantalla (`rutas`).
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Map as IconoMapa } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  guardarMarca,
  obtenerMapa,
  type MapaCumplimiento,
  type RequisitoMapa,
} from "@/services/cumplimientoService";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { Desplegable } from "@/shared/ui/Desplegable";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { EsqueletoPaginaLista } from "@/shared/ui/EsqueletoPantalla";
import { FilaCumplimiento, FilaRequisitoGestionado, type EstadoCumplimiento } from "@/shared/ui/FilaCumplimiento";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pestanas } from "@/shared/ui/Pestanas";
import { Pill } from "@/shared/ui/Pill";
import { BarraProgreso } from "@/shared/ui/Progreso";
import { SeccionPlegable } from "@/shared/ui/SeccionPlegable";

import { PanelRequisito, fecha } from "./PanelRequisito";

const estadoDe = (r: RequisitoMapa): EstadoCumplimiento =>
  r.estado === "no_aplica" ? "no_aplica" : r.estado === "pendiente" ? "pendiente" : r.soportes.length ? "listo_con_soporte" : "listo_sin_soporte";

// Solo cuenta lo que se marca; lo gestionado tendrá su estado en su pantalla.
function resumen(lista: RequisitoMapa[]) {
  const marcables = lista.filter((r) => !r.gestion);
  return {
    total: marcables.length,
    resueltos: marcables.filter((r) => r.estado !== "pendiente").length,
    sinSoporte: marcables.filter((r) => estadoDe(r) === "listo_sin_soporte").length,
    gestionados: lista.length - marcables.length,
    gestionadosQueCumplen: lista.filter((r) => r.gestion && r.derivado?.estado === "listo").length,
  };
}

function descripcionDe(r: RequisitoMapa): string | undefined {
  const partes: string[] = [];
  if (r.estado === "no_aplica") partes.push(`No aplica: ${r.justificacion}`);
  if (r.soportes.length) partes.push(`${r.soportes.length === 1 ? "Enlace" : `${r.soportes.length} enlaces`}: ${r.soportes.map((s) => s.titulo).join(", ")}`);
  if (r.estado !== "pendiente" && r.marcado_por && r.marcado_en) partes.push(`${r.marcado_por}, ${fecha(r.marcado_en)}`);
  return partes.length ? partes.join(" · ") : undefined;
}

export default function MapaCumplimientoPage({ base, rutas = {} }: { base: string; rutas?: Record<string, string> }) {
  const navegar = useNavigate();
  const [params, setParams] = useSearchParams();
  const anioPedido = Number(params.get("anio")) || undefined;
  const [mapa, setMapa] = useState<MapaCumplimiento | null>(null);
  const [error, setError] = useState("");
  // Un solo desplegable abierto a la vez y todos cerrados al entrar: la pantalla no se alarga.
  const [seccionAbierta, setSeccionAbierta] = useState("");
  const [errorMarca, setErrorMarca] = useState("");
  const [guardando, setGuardando] = useState("");
  const [abierto, setAbierto] = useState("");
  // Una respuesta de otro año que llegue tarde no puede pisar la vigente.
  const turno = useRef(0);

  const cargar = useCallback(async () => {
    const mio = ++turno.current;
    setError("");
    try {
      const datos = await obtenerMapa(base, anioPedido);
      if (mio === turno.current) setMapa(datos);
    } catch (e) {
      if (mio === turno.current) {
        setMapa(null);
        setError((e as Error).message);
      }
    }
  }, [base, anioPedido]);

  useEffect(() => {
    setMapa(null);
    setAbierto("");
    void cargar();
  }, [cargar]);

  const poner = (clave: string, valor: string) => {
    const copia = new URLSearchParams(params);
    if (valor) copia.set(clave, valor);
    else copia.delete(clave);
    setParams(copia, { replace: true });
  };

  const marcar = async (codigo: string, listo: boolean) => {
    if (!mapa || guardando) return;
    setGuardando(codigo);
    setErrorMarca("");
    try {
      await guardarMarca(base, codigo, mapa.anio, listo ? "listo" : "pendiente");
      await cargar();
    } catch (e) {
      setErrorMarca((e as Error).message);
    } finally {
      setGuardando("");
    }
  };

  const cabecera = (
    <PageHeader
      antetitulo={mapa?.nombre ?? "Cumplimiento"}
      titulo="Mapa del sistema"
      illustration="sgsstPanel"
      descripcion="Definiciones, políticas y designaciones las marca quien responde por el sistema. Lo demás se gestiona en su pantalla."
      icono={IconoMapa}
    />
  );

  if (!mapa) {
    return (
      <div className="space-y-5">
        {cabecera}
        {error ? <ErrorDeCarga mensaje={error} reintentar={() => void cargar()} /> : <EsqueletoPaginaLista />}
      </div>
    );
  }

  const completo = mapa.perfiles[mapa.perfiles.length - 1]?.codigo ?? "";
  const perfil = mapa.perfiles.some((p) => p.codigo === params.get("aplican")) ? params.get("aplican")! : completo;
  const fase = mapa.fases.some((f) => f.codigo === params.get("fase")) ? params.get("fase")! : mapa.fases[0].codigo;
  const aplicables = perfil === completo ? mapa.requisitos : mapa.requisitos.filter((r) => r.perfiles.includes(perfil));
  const enEdicion = mapa.requisitos.find((r) => r.codigo === abierto);
  const anios = [0, 1, 2].map((n) => mapa.anio_actual - n);

  return (
    <div className="space-y-5">
      {cabecera}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FiltroChips
          etiqueta="Estándares que aplican a la empresa"
          valor={perfil}
          alCambiar={(v) => poner("aplican", v === completo ? "" : v)}
          opciones={mapa.perfiles.map((p) => ({ valor: p.codigo, etiqueta: p.nombre }))}
        />
        <Desplegable
          aria-label="Año"
          className="sm:w-40"
          value={String(mapa.anio)}
          onChange={(e) => poner("anio", Number(e.target.value) === mapa.anio_actual ? "" : e.target.value)}
        >
          {(anios.includes(mapa.anio) ? anios : [...anios, mapa.anio]).map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </Desplegable>
      </div>

      {!mapa.puede_marcar ? (
        <Aviso tono="info" titulo="Solo consulta">
          Marcar y registrar soportes le corresponde a quien responde por el sistema.
        </Aviso>
      ) : null}
      {errorMarca ? <Aviso titulo="No se guardó">{errorMarca}</Aviso> : null}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {mapa.fases.map((f) => {
          const r = resumen(aplicables.filter((x) => x.fase === f.codigo));
          return (
            <Caja key={f.codigo} papel="panel" className="space-y-2">
              <p className="text-sm font-bold text-rel-dark">{f.nombre}</p>
              {r.total ? (
                <>
                  <p className="text-2xl font-black tabular-nums text-rel-dark">
                    {r.resueltos}
                    <span className="text-sm font-semibold text-rel-muted"> de {r.total} resueltos</span>
                  </p>
                  <BarraProgreso valor={r.resueltos / r.total} etiqueta={`Resueltos en ${f.nombre}`} />
                  {r.sinSoporte ? <p className="text-xs text-rel-muted">{r.sinSoporte} sin soporte</p> : null}
                </>
              ) : (
                <p className="text-sm font-semibold text-rel-muted">Nada que marcar a mano</p>
              )}
              <p className="text-xs text-rel-muted">
                {r.gestionados} con pantalla propia{r.gestionadosQueCumplen ? `, ${r.gestionadosQueCumplen} cumple${r.gestionadosQueCumplen === 1 ? "" : "n"}` : ""}
              </p>
            </Caja>
          );
        })}
      </div>

      <Pestanas
        etiqueta="Fase del ciclo PHVA"
        valor={fase}
        alCambiar={(v) => poner("fase", v)}
        pestanas={mapa.fases.map((f) => ({ id: f.codigo, nombre: f.nombre, cuenta: aplicables.filter((r) => r.fase === f.codigo).length }))}
      >
        <div className="space-y-3 pt-4">
          {mapa.componentes.map((componente) => {
            const lista = aplicables.filter((r) => r.fase === fase && r.componente === componente);
            if (!lista.length) return null;
            const r = resumen(lista);
            const ruta = rutas[componente];
            return (
              <SeccionPlegable
                key={`${fase}-${componente}`}
                titulo={componente}
                abierta={seccionAbierta === `${fase}-${componente}`}
                alAlternar={(abierta) => setSeccionAbierta(abierta ? `${fase}-${componente}` : "")}
                estado={
                  r.total ? (
                    <Pill tono={r.resueltos === r.total ? "exito" : "neutro"}>
                      {r.resueltos} de {r.total} resueltos
                    </Pill>
                  ) : (
                    <Pill tono="info">Se gestiona</Pill>
                  )
                }
                accion={
                  ruta ? (
                    <Button type="button" variant="relOutline" onClick={() => navegar(ruta)} aria-label={`Abrir ${componente}`}>
                      Abrir
                      <ArrowRight aria-hidden="true" />
                    </Button>
                  ) : r.gestionados ? (
                    <span className="text-xs text-rel-muted">Pantalla por construir</span>
                  ) : null
                }
              >
                <ul className="space-y-2">
                  {lista.map((x) => (
                    <li key={x.codigo}>
                      {x.gestion ? (
                        <FilaRequisitoGestionado codigo={x.codigo} titulo={x.titulo} seDemuestraCon={x.se_demuestra_con} comoSeGestiona={x.gestion} derivado={x.derivado} alAbrir={x.derivado ? () => navegar(x.derivado!.ruta) : undefined} />
                      ) : (
                        <FilaCumplimiento
                          codigo={x.codigo}
                          titulo={x.titulo}
                          seDemuestraCon={x.se_demuestra_con}
                          estado={estadoDe(x)}
                          soporte={descripcionDe(x)}
                          tieneSoporte={x.soportes.length > 0}
                          soloLectura={!mapa.puede_marcar}
                          ocupado={guardando === x.codigo}
                          alMarcar={(listo) => void marcar(x.codigo, listo)}
                          alGestionarSoporte={() => setAbierto(x.codigo)}
                        />
                      )}
                    </li>
                  ))}
                </ul>
              </SeccionPlegable>
            );
          })}
        </div>
      </Pestanas>

      {enEdicion ? (
        <PanelRequisito
          base={base}
          anio={mapa.anio}
          requisito={enEdicion}
          puedeMarcar={mapa.puede_marcar}
          alCerrar={() => setAbierto("")}
          alCambiar={cargar}
          rutaDocumentos={rutas.Documentos}
        />
      ) : null}
    </div>
  );
}
