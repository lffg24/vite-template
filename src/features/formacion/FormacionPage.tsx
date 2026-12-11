// Formación por cargo (estándares 1.2.x): qué exige cada cargo y quién lo tiene vigente.
//
// Las cifras salen del servidor. Capacitaciones es una fuente más: si tu rol o tu empresa no
// puede consultarla, esas celdas se muestran como «Sin consultar», nunca como «Falta».
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertTriangle, CalendarClock, GraduationCap, ShieldCheck } from "lucide-react";

import {
  listarRequisitos, obtenerCatalogosFormacion, obtenerFuentesFormacion, obtenerPermisosFormacion, obtenerResumenFormacion,
  type CatalogosFormacion, type Fuentes, type Requisito, type ResumenFormacion,
} from "@/services/formacionService";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { EsqueletoTabla, EsqueletoTarjetas, ZonaCargando } from "@/shared/ui/Esqueleto";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pestanas } from "@/shared/ui/Pestanas";

import { pctFormacion } from "./formatoFormacion";
import { MatrizDeFormacion } from "./MatrizFormacion";
import { RequisitosDeFormacion } from "./RequisitosFormacion";
import { ResumenDeFormacion } from "./ResumenFormacion";

type Vista = "resumen" | "matriz" | "requisitos";
const VISTAS: Vista[] = ["resumen", "matriz", "requisitos"];

export default function FormacionPage() {
  const [params, setParams] = useSearchParams();
  const pedida = params.get("vista") as Vista | null;
  const vista: Vista = pedida && VISTAS.includes(pedida) ? pedida : "resumen";
  const cargoPedido = params.get("cargo") ? Number(params.get("cargo")) : null;
  const [resumen, setResumen] = useState<ResumenFormacion | null>(null);
  const [catalogos, setCatalogos] = useState<CatalogosFormacion | null>(null);
  const [fuentes, setFuentes] = useState<Fuentes | null>(null);
  const [requisitos, setRequisitos] = useState<Requisito[] | null>(null);
  const [puedeGestionar, setPuedeGestionar] = useState(false);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    setError("");
    Promise.all([obtenerResumenFormacion(), obtenerCatalogosFormacion(), obtenerFuentesFormacion(), listarRequisitos(), obtenerPermisosFormacion()])
      .then(([r, c, f, q, p]) => {
        if (!vigente) return;
        setResumen(r);
        setCatalogos(c);
        setFuentes(f);
        setRequisitos(q);
        setPuedeGestionar(p.gestionar);
      })
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [intento]);

  const recargar = useCallback(() => setIntento((n) => n + 1), []);
  const ir = (v: Vista, cargo?: number) => {
    const siguiente: Record<string, string> = {};
    if (v !== "resumen") siguiente.vista = v;
    if (cargo) siguiente.cargo = String(cargo);
    setParams(siguiente, { replace: true });
  };

  if (error) return <ErrorDeCarga mensaje={error} reintentar={recargar} />;
  if (!resumen || !catalogos || !requisitos) return <ZonaCargando cargando esqueleto={<div className="space-y-5"><EsqueletoTarjetas tarjetas={4} alto="h-16" /><EsqueletoTabla filas={6} columnas={5} /></div>} etiqueta="Cargando la formación"><></></ZonaCargando>;

  const e = resumen.estados;
  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo="Seguridad y salud · 1.2"
        titulo="Formación por cargo"
        descripcion="Qué formación necesita cada cargo, quién la tiene vigente, a quién se le vence y a quién le falta. Los cursos se consultan en Capacitaciones."
      />

      <section aria-label="Resumen" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <IndicadorKpi
          etiqueta="Cobertura"
          valor={pctFormacion(resumen.cobertura.valor)}
          contexto={`${resumen.cobertura.cumplen} de ${resumen.cobertura.n} formaciones al día`}
          icono={ShieldCheck}
          tono={resumen.cobertura.valor !== null && resumen.cobertura.valor >= 0.9 ? "exito" : "info"}
        />
        <IndicadorKpi etiqueta="Faltan" valor={e.falta} contexto="Nadie la ha registrado" icono={GraduationCap} tono={e.falta ? "peligro" : "exito"} />
        <IndicadorKpi etiqueta="Vencidas" valor={e.vencido} contexto="Hay que repetirlas" icono={AlertTriangle} tono={e.vencido ? "peligro" : "exito"} />
        <IndicadorKpi etiqueta="Por vencer" valor={e.por_vencer} contexto="En los próximos 30 días" icono={CalendarClock} tono={e.por_vencer ? "atencion" : "neutro"} />
      </section>

      <Pestanas
        etiqueta="Vistas de formación por cargo"
        valor={vista}
        alCambiar={(v) => ir(v as Vista)}
        pestanas={[
          { id: "resumen", nombre: "Resumen" },
          { id: "matriz", nombre: "Matriz por cargo" },
          { id: "requisitos", nombre: "Requisitos", cuenta: requisitos.length },
        ]}
      >
        {vista === "resumen" ? (
          <ResumenDeFormacion resumen={resumen} puedeGestionar={puedeGestionar} alDefinir={() => ir("requisitos")} alVerMatriz={(c) => ir("matriz", c)} />
        ) : null}
        {vista === "matriz" ? (
          <MatrizDeFormacion resumen={resumen} cargoInicial={cargoPedido} puedeGestionar={puedeGestionar} version={intento} alCambiar={recargar} />
        ) : null}
        {vista === "requisitos" ? (
          <RequisitosDeFormacion requisitos={requisitos} catalogos={catalogos} fuentes={fuentes} puedeGestionar={puedeGestionar} alCambiar={recargar} />
        ) : null}
      </Pestanas>
    </div>
  );
}
