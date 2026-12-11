// Exámenes médicos ocupacionales (estándar 3.1.4): cobertura, colaboradores,
// perfil por cargo e importación, en una sola pantalla con pestañas.
//
// Las cifras salen del servidor; aquí solo se leen y se dibujan. Son datos de
// salud: sin el permiso propio el servidor responde 403 y se dice, sin cifras.
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarClock, ClipboardCheck, ShieldCheck, UserX } from "lucide-react";

import {
  listarPerfilesExamenes, obtenerCatalogosExamenes, obtenerPermisosExamenes, obtenerResumenExamenes,
  type CatalogosExamenes, type PerfilCargo, type ResumenExamenes,
} from "@/services/examenesService";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { EsqueletoTabla, EsqueletoTarjetas, ZonaCargando } from "@/shared/ui/Esqueleto";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pestanas } from "@/shared/ui/Pestanas";

import { pctExamen } from "./formato";
import { PestanaColaboradores } from "./PestanaColaboradores";
import { PestanaImportar } from "./PestanaImportar";
import { PestanaPerfiles } from "./PestanaPerfiles";
import { PestanaResumen } from "./PestanaResumen";

type Vista = "resumen" | "colaboradores" | "perfiles" | "importar";
const VISTAS: Vista[] = ["resumen", "colaboradores", "perfiles", "importar"];

export default function ExamenesPage() {
  const [params, setParams] = useSearchParams();
  const pedida = params.get("vista") as Vista | null;
  const vista: Vista = pedida && VISTAS.includes(pedida) ? pedida : "resumen";
  const [resumen, setResumen] = useState<ResumenExamenes | null>(null);
  const [catalogos, setCatalogos] = useState<CatalogosExamenes | null>(null);
  const [perfiles, setPerfiles] = useState<PerfilCargo[] | null>(null);
  const [puedeGestionar, setPuedeGestionar] = useState(false);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let vigente = true;
    setError("");
    Promise.all([obtenerResumenExamenes(), obtenerCatalogosExamenes(), listarPerfilesExamenes(), obtenerPermisosExamenes()])
      .then(([r, c, p, permisos]) => {
        if (!vigente) return;
        setResumen(r);
        setCatalogos(c);
        setPerfiles(p);
        setPuedeGestionar(permisos.gestionar);
      })
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [intento]);

  const recargar = useCallback(() => {
    setIntento((n) => n + 1);
    setVersion((n) => n + 1);
  }, []);
  const ir = (v: Vista) => setParams(v === "resumen" ? {} : { vista: v }, { replace: true });

  if (error) return <ErrorDeCarga mensaje={error} reintentar={() => setIntento((n) => n + 1)} />;
  if (!resumen || !catalogos || !perfiles) return <ZonaCargando cargando esqueleto={<div className="space-y-5"><EsqueletoTarjetas tarjetas={4} alto="h-16" /><EsqueletoTabla filas={6} columnas={5} /></div>} etiqueta="Cargando los exámenes"><></></ZonaCargando>;

  const e = resumen.estados;
  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo="Seguridad y salud · 3.1.4"
        titulo="Exámenes médicos ocupacionales"
        descripcion="Quién tiene su evaluación al día, cuáles vencen pronto y qué restricciones hay que respetar. Solo se guarda el concepto, no el diagnóstico."
      />

      <section aria-label="Resumen" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <IndicadorKpi
          etiqueta="Cobertura"
          valor={pctExamen(resumen.cobertura.valor)}
          contexto={`${resumen.cobertura.cubiertas} de ${resumen.cobertura.n} colaboradores con evaluación al día`}
          icono={ShieldCheck}
          tono="exito"
        />
        <IndicadorKpi
          etiqueta="Vencidos"
          valor={String(e.vencido)}
          contexto="Su evaluación ya pasó de fecha"
          icono={CalendarClock}
          tono={e.vencido ? "peligro" : "neutro"}
          accion={e.vencido ? { etiqueta: "Ver quiénes", alActivar: () => ir("colaboradores") } : undefined}
        />
        <IndicadorKpi
          etiqueta="Por vencer"
          valor={String(e.por_vencer)}
          contexto={`Vencen en los próximos ${catalogos.por_vencer_dias} días`}
          icono={ClipboardCheck}
          tono={e.por_vencer ? "atencion" : "neutro"}
        />
        <IndicadorKpi
          etiqueta="Sin examen"
          valor={String(e.sin_examen)}
          contexto="No tienen ninguna evaluación registrada"
          icono={UserX}
          tono={e.sin_examen ? "atencion" : "neutro"}
        />
      </section>

      <Pestanas
        etiqueta="Vistas de exámenes médicos"
        valor={vista}
        alCambiar={(v) => ir(v as Vista)}
        pestanas={[
          { id: "resumen", nombre: "Resumen" },
          { id: "colaboradores", nombre: "Colaboradores", cuenta: resumen.total },
          { id: "perfiles", nombre: "Perfil por cargo" },
          ...(puedeGestionar ? [{ id: "importar", nombre: "Importar" }] : []),
        ]}
      >
        {vista === "resumen" ? <PestanaResumen resumen={resumen} alVerColaboradores={() => ir("colaboradores")} /> : null}
        {vista === "colaboradores" ? (
          <PestanaColaboradores
            catalogos={catalogos}
            resumen={resumen}
            cargos={perfiles}
            puedeGestionar={puedeGestionar}
            version={version}
            alCambiar={recargar}
          />
        ) : null}
        {vista === "perfiles" ? (
          <PestanaPerfiles perfiles={perfiles} catalogos={catalogos} puedeGestionar={puedeGestionar} alCambiar={recargar} />
        ) : null}
        {vista === "importar" && puedeGestionar ? <PestanaImportar alImportado={recargar} /> : null}
      </Pestanas>
    </div>
  );
}
