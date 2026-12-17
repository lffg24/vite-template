import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { useState } from "react";
import { Seleccion } from "@/shared/ui/Seleccion";
import { Label } from "@/components/ui/label";
import { Aviso } from "@/shared/ui/Aviso";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { Panel } from "@/shared/ui/Panel";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import { BarrasClasificadas, DatosDeGrafica, formatearCifra, Histograma, Mancuerna } from "@/shared/ui/reporte";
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
  const [factorId, setFactorId] = useState("");
  if (!datos.factores.length) {
    return (
      <EstadoVacio escena="ninguna" titulo="Sin factores en este corte" descripcion="Las encuestas filtradas no preguntan por factores." />
    );
  }
  const factores = [...datos.factores].sort((a, b) => ascendente(a.media, b.media));
  const palancas = [...datos.palancas].sort((a, b) => (b.brecha ?? -Infinity) - (a.brecha ?? -Infinity));
  const series = GRUPOS_NPS.filter(g => !grupo || g.clave === grupo);
  const factor = factores.find(f => f.id === factorId) ?? factores[0];
  const corte = palancas.find(p => p.id === factor.id);
  const estadoMedia = (media: number | null, n: number) => media !== null ? formatearCifra(media) : n === 0 ? "Sin respuestas" : `Muestra insuficiente: ${n} de ${datos.n_minimo}`;
  const hayMarcas = palancas.some(p => series.some(g => p[g.clave].media !== null));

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
    ...series.map((g) => ({
      clave: g.clave, titulo: g.nombre,
      celda: (f: PalancaResultadoCx) => `${estadoMedia(f[g.clave].media, f[g.clave].n)} · n=${f[g.clave].n}`,
      valor: (f: PalancaResultadoCx) => f[g.clave].media,
    })),
    ...(!grupo ? [{ clave: "brecha", titulo: "Brecha P − D", celda: (f: PalancaResultadoCx) => f.brecha === null ? "Muestra insuficiente para comparar" : formatearCifra(f.brecha), alineacion: "derecha" as const, valor: (f: PalancaResultadoCx) => f.brecha }] : []),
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
        descripcion="Brecha = media del factor entre promotores menos media entre detractores, en puntos de la escala 1 a 5. No es el NPS ni demuestra una causa."
      >
        {palancas.length ? (
          <div className="grid min-w-0 gap-4">
            <Aviso tono="info" titulo={`Se necesitan al menos ${datos.n_minimo} personas por grupo y factor`}>
              Promotores: NPS 9–10; pasivos: 7–8; detractores: 0–6. Tener cinco respuestas en total no garantiza cinco en cada grupo. No se sustituyen las medias ocultas por cero.
            </Aviso>
            <p className="text-sm text-rel-muted">Mostrar grupos en esta comparación. La media general del panel anterior conserva todos los grupos del corte.</p>
            <FiltroChips
              etiqueta="Mostrar grupo NPS"
              valor={grupo ?? "todos"}
              alCambiar={(v) => alCambiarGrupo(v === "todos" ? undefined : (v as GrupoNpsCx))}
              opciones={[{ valor: "todos", etiqueta: "Todos" }, ...GRUPOS_NPS.map((g) => ({ valor: g.clave, etiqueta: g.nombre }))]}
            />
            {hayMarcas ? <Mancuerna
              etiqueta="Medias por factor y grupo NPS"
              dominio={[1, 5]}
              formatear={cifra}
              series={series.map((g) => ({ clave: g.clave, nombre: g.nombre, tono: g.tono }))}
              filas={palancas.map((p) => ({
                clave: p.id,
                nombre: p.nombre,
                resumen: grupo ? series[0].nombre : p.brecha === null ? "Muestra insuficiente para la brecha" : `Brecha ${formatearCifra(p.brecha)} puntos`,
                puntos: Object.fromEntries(GRUPOS_NPS.map((g) => [g.clave, { valor: p[g.clave].media, n: p[g.clave].n }])),
              }))}
            /> : <EstadoVacio escena="ninguna" titulo="Todavía no hay muestra suficiente para dibujar esta comparación"
              descripcion={`El mínimo es ${datos.n_minimo} por grupo y factor. Consulta los tamaños de muestra en la tabla y en la gráfica de personas por grupo; las respuestas recibidas se conservan.`} />}
            <DatosDeGrafica>
              <TablaDatos filas={palancas} columnas={columnasPalancas} claveFila={(f) => f.id} etiquetaTabla="Factores por grupo NPS" etiquetaElemento="factores" pieSoloSiExcede />
            </DatosDeGrafica>
          </div>
        ) : (
          <p className="text-sm text-rel-muted">Esta comparación existe cuando el indicador que se está viendo es un NPS.</p>
        )}
      </Panel>
      <Panel className="min-w-0" titulo="Cómo se distribuyen las calificaciones" descripcion="Explora un factor sin confundir la media con la distribución de sus puntuaciones.">
        <Label htmlFor="factor-distribucion">Factor que quieres explorar</Label>
        <Seleccion id="factor-distribucion" valor={factor.id} alCambiar={setFactorId} opciones={factores.map(f => ({ valor: f.id, etiqueta: f.nombre }))} />
        {factor.media !== null && factor.n >= datos.n_minimo ? <Histograma etiqueta={`Calificaciones de ${factor.nombre}`}
          barras={[1, 2, 3, 4, 5].map(n => ({ clave: String(n), etiqueta: String(n), valor: factor.distribucion[String(n)] ?? 0 }))}
          nota={`${factor.n} personas · ${Object.values(factor.distribucion).reduce((a, b) => a + b, 0)} calificaciones. Si una persona responde varias preguntas del factor, aporta varias puntuaciones.`} />
          : <EstadoVacio escena="ninguna" titulo="Muestra insuficiente para mostrar la distribución" descripcion={`n=${factor.n}; mínimo ${datos.n_minimo}.`} />}
      </Panel>
      {corte ? <Panel className="min-w-0" titulo="Personas por grupo NPS" descripcion={`${factor.nombre}. Solo envíos con respuesta NPS y a este factor; estos conteos explican cuándo puede mostrarse la comparación.`}>
        <BarrasClasificadas etiqueta={`Personas por grupo en ${factor.nombre}`} dominio={[0, Math.max(1, ...GRUPOS_NPS.map(g => corte[g.clave].n))]} formatear={n => String(n)}
          filas={GRUPOS_NPS.map(g => ({ clave: g.clave, nombre: g.nombre, valor: corte[g.clave].n, detalle: estadoMedia(corte[g.clave].media, corte[g.clave].n), tono: g.tono }))} />
      </Panel> : null}
    </div>
  );
}
