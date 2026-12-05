import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { Panel } from "@/shared/ui/Panel";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import { BarrasClasificadas, DatosDeGrafica, formatearCifra, Mancuerna } from "@/shared/ui/reporte";
import type { FactorResultadoCx, GrupoNpsCx, PalancaResultadoCx, ResumenResultadosCx } from "@/types/cxResultados";

import { GRUPOS_NPS } from "./indicadores";

const cifra = (v: number) => formatearCifra(v);

/** Menor primero; lo que no tiene dato, al final. */
const ascendente = (a: number | null, b: number | null) => (a === null ? 1 : b === null ? -1 : a - b);

export function VistaFactores({
  datos,
  grupo,
  alCambiarGrupo,
}: {
  datos: ResumenResultadosCx;
  grupo?: GrupoNpsCx;
  alCambiarGrupo: (grupo?: GrupoNpsCx) => void;
}) {
  if (!datos.factores.length) {
    return (
      <EstadoVacio escena="ninguna" titulo="Sin factores en este corte" descripcion="Las encuestas filtradas no preguntan por factores." />
    );
  }
  const factores = [...datos.factores].sort((a, b) => ascendente(a.media, b.media));
  const palancas = [...datos.palancas].sort((a, b) => (b.brecha ?? -Infinity) - (a.brecha ?? -Infinity));

  const columnasFactores: ColumnaTabla<FactorResultadoCx>[] = [
    { clave: "nombre", titulo: "Factor", celda: (f) => f.nombre, valor: (f) => f.nombre },
    { clave: "media", titulo: "Media · 1–5", celda: (f) => formatearCifra(f.media), alineacion: "derecha", valor: (f) => f.media },
    { clave: "n", titulo: "Muestra", celda: (f) => f.n, alineacion: "derecha", valor: (f) => f.n },
    ...["1", "2", "3", "4", "5"].map((punto) => ({
      clave: `p${punto}`, titulo: `Puntuó ${punto}`, alineacion: "derecha" as const,
      celda: (f: FactorResultadoCx) => f.distribucion[punto] ?? 0,
      valor: (f: FactorResultadoCx) => f.distribucion[punto] ?? 0,
    })),
  ];
  const columnasPalancas: ColumnaTabla<PalancaResultadoCx>[] = [
    { clave: "nombre", titulo: "Factor", celda: (f) => f.nombre, valor: (f) => f.nombre },
    ...GRUPOS_NPS.map((g) => ({
      clave: g.clave, titulo: g.nombre,
      celda: (f: PalancaResultadoCx) => `${formatearCifra(f[g.clave].media)} · n=${f[g.clave].n}`,
      valor: (f: PalancaResultadoCx) => f[g.clave].media,
    })),
    { clave: "brecha", titulo: "Brecha P − D", celda: (f) => formatearCifra(f.brecha), alineacion: "derecha", valor: (f) => f.brecha },
  ];

  return (
    <div className="grid min-w-0 items-start gap-5 xl:grid-cols-2">
      <Panel className="min-w-0" titulo="Cómo se califica cada factor" descripcion="Media en escala de 1 a 5, de la más baja a la más alta.">
        <BarrasClasificadas
          etiqueta="Medias por factor"
          dominio={[1, 5]}
          formatear={cifra}
          filas={factores.map((f) => ({
            clave: f.id, nombre: f.nombre, valor: f.media,
            detalle: f.media === null ? `Muestra insuficiente: n=${f.n}` : `n=${f.n} encuestados`,
          }))}
        />
        <DatosDeGrafica>
          <TablaDatos filas={factores} columnas={columnasFactores} claveFila={(f) => f.id} etiquetaTabla="Medias y distribución por factor" etiquetaElemento="factores" pieSoloSiExcede />
        </DatosDeGrafica>
      </Panel>

      <Panel
        className="min-w-0"
        titulo="Qué separa a promotores de detractores"
        descripcion="Media de cada factor según el grupo NPS de quien responde, de la brecha mayor a la menor. Muestra asociación, no causa."
      >
        {palancas.length ? (
          <div className="grid min-w-0 gap-4">
            <FiltroChips
              etiqueta="Resaltar un grupo"
              valor={grupo ?? "todos"}
              alCambiar={(v) => alCambiarGrupo(v === "todos" ? undefined : (v as GrupoNpsCx))}
              opciones={[{ valor: "todos", etiqueta: "Todos" }, ...GRUPOS_NPS.map((g) => ({ valor: g.clave, etiqueta: g.nombre }))]}
            />
            <Mancuerna
              etiqueta="Medias por factor y grupo NPS"
              dominio={[1, 5]}
              formatear={cifra}
              destacada={grupo}
              series={GRUPOS_NPS.map((g) => ({ clave: g.clave, nombre: g.nombre, tono: g.tono }))}
              filas={palancas.map((p) => ({
                clave: p.id,
                nombre: p.nombre,
                resumen: p.brecha === null ? "Brecha sin datos" : `Brecha ${formatearCifra(p.brecha)}`,
                puntos: Object.fromEntries(GRUPOS_NPS.map((g) => [g.clave, { valor: p[g.clave].media, n: p[g.clave].n }])),
              }))}
            />
            <DatosDeGrafica>
              <TablaDatos filas={palancas} columnas={columnasPalancas} claveFila={(f) => f.id} etiquetaTabla="Factores por grupo NPS" etiquetaElemento="factores" pieSoloSiExcede />
            </DatosDeGrafica>
          </div>
        ) : (
          <p className="text-sm text-rel-muted">Esta comparación existe cuando el indicador que se está viendo es un NPS.</p>
        )}
      </Panel>
    </div>
  );
}
