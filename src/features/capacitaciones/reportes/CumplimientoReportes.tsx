import { Panel } from "@/shared/ui/Panel";
import { Pestanas } from "@/shared/ui/Pestanas";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import { BarrasClasificadas, DatosDeGrafica } from "@/shared/ui/reporte";
import type { DimensionReporte, GrupoReporte, ReporteCapacitacion } from "@/types/capacitacionesReportes";

import { escribirCuenta, escribirPorcentaje, PILDORAS, SITUACIONES } from "./presentacion";

/** Barras por página: con cuarenta cargos se pasa de página, no se alarga la pantalla. */
const POR_PAGINA = 6;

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
  return (
    <Panel className="min-w-0" titulo={titulo} descripcion="De menor a mayor cumplimiento. Pulsa una barra para filtrar todo el reporte.">
      <BarrasClasificadas
        etiqueta={titulo}
        dominio={[0, 100]}
        formatear={(v) => escribirPorcentaje(v)}
        filas={grupos.map((g) => ({ clave: g.id, nombre: g.nombre, valor: g.cumplimiento, detalle: escribirCuenta(g) }))}
        alElegir={alElegir}
        textoAccion={`Filtrar por ${uno.toLowerCase()}`}
        compacta
        porPagina={POR_PAGINA}
        etiquetaElemento={plural}
      />
      <DatosDeGrafica>
        <TablaDatos filas={grupos} columnas={columnas} claveFila={(g) => g.id} etiquetaTabla={titulo} etiquetaElemento={plural} tamanoPaginaInicial={POR_PAGINA} pieSoloSiExcede />
      </DatosDeGrafica>
    </Panel>
  );
}

const CORTES = [
  { id: "curso", nombre: "Curso", titulo: "Cumplimiento por curso", grupos: "por_curso" },
  { id: "cargo", nombre: "Cargo", titulo: "Cumplimiento por cargo", grupos: "por_cargo" },
  { id: "area", nombre: "Área", titulo: "Cumplimiento por área", grupos: "por_area" },
  { id: "sede", nombre: "Sede", titulo: "Cumplimiento por sede", grupos: "por_sede" },
] as const satisfies readonly { id: DimensionReporte; nombre: string; titulo: string; grupos: string }[];

export function CumplimientoReportes({
  datos, por, alComparar, alFiltrar,
}: {
  datos: ReporteCapacitacion;
  /** Por qué se compara; llega de la URL y puede no valer. */
  por: string | null;
  alComparar: (por: DimensionReporte) => void;
  alFiltrar: (clave: DimensionReporte, id: string) => void;
}) {
  // Área y sede son opcionales: si nadie las tiene, un panel con «(sin área)» no compara nada.
  const cortes = CORTES.filter((c) => c.id === "curso" || c.id === "cargo" || datos.opciones[c.id].some((o) => !o.id.startsWith("(sin ")));
  const corte = cortes.find((c) => c.id === por) ?? cortes[0];
  return (
    <Pestanas etiqueta="Comparar por" aspecto="pildora" desplazable claseLista={PILDORAS} pestanas={cortes} valor={corte.id} alCambiar={alComparar}>
      <Comparativo key={corte.id} titulo={corte.titulo} uno={corte.nombre} grupos={datos.cumplimiento[corte.grupos]} alElegir={(id) => alFiltrar(corte.id, id)} />
    </Pestanas>
  );
}
