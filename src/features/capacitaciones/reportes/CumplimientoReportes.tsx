import { Panel } from "@/shared/ui/Panel";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import { BarrasClasificadas, DatosDeGrafica } from "@/shared/ui/reporte";
import type { DimensionReporte, GrupoReporte, ReporteCapacitacion } from "@/types/capacitacionesReportes";

import { escribirCuenta, escribirPorcentaje, SITUACIONES } from "./presentacion";

/** Barras a la vista. Con cuarenta cargos, el resto se consulta en la tabla. */
const VISIBLES = 12;

function Comparativo({ titulo, uno, grupos, alElegir }: { titulo: string; uno: string; grupos: GrupoReporte[]; alElegir: (id: string) => void }) {
  const columnas: ColumnaTabla<GrupoReporte>[] = [
    { clave: "nombre", titulo: uno, celda: (g) => <span className="wrap-break-word font-semibold text-rel-dark">{g.nombre}</span>, valor: (g) => g.nombre },
    { clave: "cumplimiento", titulo: "Cumplimiento", alineacion: "derecha", celda: (g) => escribirPorcentaje(g.cumplimiento), valor: (g) => g.cumplimiento },
    { clave: "convocatorias", titulo: "Convocatorias", alineacion: "derecha", celda: (g) => g.convocatorias, valor: (g) => g.convocatorias },
    { clave: "enlace", titulo: "Por enlace", alineacion: "derecha", celda: (g) => g.por_enlace, valor: (g) => g.por_enlace },
    ...SITUACIONES.map((s): ColumnaTabla<GrupoReporte> => ({
      clave: s.clave, titulo: s.etiqueta, alineacion: "derecha", celda: (g) => g.situaciones[s.clave], valor: (g) => g.situaciones[s.clave],
    })),
  ];
  const plural = uno === "Área" ? "áreas" : `${uno.toLowerCase()}s`;
  const resto = grupos.length - VISIBLES;
  return (
    <Panel
      className="min-w-0"
      titulo={titulo}
      descripcion={`De menor a mayor cumplimiento.${resto > 0 ? ` Se muestran ${VISIBLES} de ${grupos.length}; el resto está en la tabla.` : ""}`}
    >
      <BarrasClasificadas
        etiqueta={titulo}
        dominio={[0, 100]}
        formatear={(v) => escribirPorcentaje(v)}
        filas={grupos.slice(0, VISIBLES).map((g) => ({ clave: g.id, nombre: g.nombre, valor: g.cumplimiento, detalle: escribirCuenta(g) }))}
        alElegir={alElegir}
        textoAccion={`Filtrar por ${uno.toLowerCase()}`}
        compacta
      />
      <DatosDeGrafica>
        <TablaDatos filas={grupos} columnas={columnas} claveFila={(g) => g.id} etiquetaTabla={titulo} etiquetaElemento={plural} pieSoloSiExcede />
      </DatosDeGrafica>
    </Panel>
  );
}

export function CumplimientoReportes({ datos, alFiltrar }: { datos: ReporteCapacitacion; alFiltrar: (clave: DimensionReporte, id: string) => void }) {
  const { por_area, por_sede } = datos.cumplimiento;
  // Área y sede son opcionales: si nadie las tiene, un panel con «(sin área)» no compara nada.
  const seRegistra = (tipo: "area" | "sede") => datos.opciones[tipo].some((o) => !o.id.startsWith("(sin "));
  return (
    <div className="grid min-w-0 items-start gap-5 xl:grid-cols-2">
      <Comparativo titulo="Cumplimiento por curso" uno="Curso" grupos={datos.cumplimiento.por_curso} alElegir={(id) => alFiltrar("curso", id)} />
      <Comparativo titulo="Cumplimiento por cargo" uno="Cargo" grupos={datos.cumplimiento.por_cargo} alElegir={(id) => alFiltrar("cargo", id)} />
      {seRegistra("area") ? <Comparativo titulo="Cumplimiento por área" uno="Área" grupos={por_area} alElegir={(id) => alFiltrar("area", id)} /> : null}
      {seRegistra("sede") ? <Comparativo titulo="Cumplimiento por sede" uno="Sede" grupos={por_sede} alElegir={(id) => alFiltrar("sede", id)} /> : null}
    </div>
  );
}
