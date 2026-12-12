// src/shared/ui/cuadro/CifraDelCuadro.tsx
//
// Una cifra de un cuadro de mando, dibujada según su tipo.
//
// ## Por qué existe
//
// Un cuadro parametrizable decide en tiempo de ejecución QUÉ se muestra y cómo; esta
// pieza es el único sitio que traduce «tipo + datos del servidor» en una gráfica del kit
// de reportes. Así una pantalla nueva no dibuja su propia gráfica: pide un cuadro.
//
// ## Reglas de lectura
//
// - La cifra llega calculada: aquí no se suma, no se promedia ni se redondea de más.
// - `valor` nulo se dice «Sin dato». Nunca se pinta como cero.
// - La meta es un parámetro de la empresa: se compara y se dice cuánto falta, nada más.
// - Sin permiso o con error, la cifra lo dice con un dibujo y el resto del cuadro sigue.
// - El significado nunca va solo en el color: toda cifra lleva su texto.
//
// ## Accesibilidad
//
// Cada gráfica tiene nombre y sus valores en texto (los del kit de reportes). La acción
// «Ver detalle» es un enlace con nombre.

import { Gauge } from "lucide-react";

import { Caja } from "@/shared/ui/Caja";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { IndicadorKpi } from "@/shared/ui/IndicadorKpi";
import { BarrasClasificadas, ComposicionBarra, formatearCifra, LineaTemporal } from "@/shared/ui/reporte";
import type { CifraCalculada, UnidadMetrica } from "@/services/tablerosService";

export function formatearUnidad(valor: number, unidad: UnidadMetrica): string {
  if (unidad === "porcentaje") return `${formatearCifra(valor, { decimales: 1 })} %`;
  if (unidad === "dias") return `${formatearCifra(valor, { decimales: 0 })} ${valor === 1 ? "día" : "días"}`;
  return formatearCifra(valor, { decimales: 0 });
}

function Meta({ cifra }: { cifra: CifraCalculada }) {
  const meta = cifra.meta;
  const unidad = cifra.metrica?.unidad ?? "conteo";
  if (!meta || cifra.valor == null) return null;
  const cumple = meta.sentido === "minimo" ? cifra.valor >= meta.valor : cifra.valor <= meta.valor;
  const diferencia = Math.abs(cifra.valor - meta.valor);
  return (
    <>
      Meta {meta.sentido === "minimo" ? "mínima" : "máxima"} {formatearUnidad(meta.valor, unidad)}:{" "}
      {cumple ? "la cumples" : `${meta.sentido === "minimo" ? "te faltan" : "te sobran"} ${formatearUnidad(diferencia, unidad)}`}
    </>
  );
}

export function CifraDelCuadro({ cifra, alAbrir }: { cifra: CifraCalculada; alAbrir?: (ruta: string) => void }) {
  const nombre = cifra.titulo ?? cifra.metrica?.nombre ?? "Cifra";
  const unidad = cifra.metrica?.unidad ?? "conteo";
  const ruta = cifra.metrica?.ruta ?? null;
  const detalle = ruta && alAbrir ? { etiqueta: `Ver detalle de ${nombre}`, alActivar: () => alAbrir(ruta) } : undefined;

  if (cifra.tipo === "kpi") {
    const sinAcceso = cifra.estado === "sin_permiso" || cifra.estado === "error";
    const meta = cifra.meta && cifra.valor != null ? <Meta cifra={cifra} /> : null;
    return (
      <IndicadorKpi
        etiqueta={nombre}
        valor={sinAcceso ? "—" : cifra.valor == null ? "Sin dato" : formatearUnidad(cifra.valor, unidad)}
        contexto={
          cifra.estado === "sin_permiso" ? "No tienes acceso a esta cifra"
            : cifra.estado === "error" ? (cifra.mensaje ?? "No se pudo calcular")
              : (meta ?? cifra.contexto ?? undefined)
        }
        icono={Gauge}
        tono={sinAcceso || cifra.valor == null ? "neutro" : "marca"}
        accion={sinAcceso ? undefined : detalle}
      />
    );
  }

  const cuerpo = (() => {
    if (cifra.estado === "sin_permiso") {
      return <EstadoVacio escena="sgsstIndicadores" titulo="No tienes acceso a esta cifra" descripcion="Pídele a quien administra tu empresa el permiso del módulo que la calcula." />;
    }
    if (cifra.estado === "error") {
      return <EstadoVacio escena="sgsstIndicadores" titulo="No se pudo calcular" descripcion={cifra.mensaje ?? "Vuelve a intentarlo en un momento."} />;
    }
    if (cifra.estado === "sin_datos") {
      return <EstadoVacio escena="sgsstIndicadores" titulo="Aún no hay datos para esta cifra" descripcion={`Cuando haya registros de ${cifra.anio} aparecerán aquí.`} />;
    }
    if (cifra.tipo === "tendencia" && cifra.serie) {
      const maximo = Math.max(1, ...cifra.serie.map((p) => p.valor ?? 0));
      return (
        <LineaTemporal
          etiqueta={nombre}
          compacta
          puntos={cifra.serie.map((p) => ({ clave: p.clave, etiqueta: p.etiqueta, valor: p.valor, n: p.n }))}
          dominio={unidad === "porcentaje" ? [0, 100] : [0, Math.ceil(maximo)]}
          formatear={(v) => formatearUnidad(v, unidad)}
        />
      );
    }
    if (cifra.tipo === "composicion" && cifra.desglose) {
      return <ComposicionBarra etiqueta={nombre} segmentos={cifra.desglose.map((d) => ({ clave: d.clave, etiqueta: d.etiqueta, valor: d.valor, tono: d.tono }))} />;
    }
    if (cifra.tipo === "ranking" && cifra.desglose) {
      const ordenado = [...cifra.desglose].sort((a, b) => a.valor - b.valor);
      return (
        <BarrasClasificadas
          etiqueta={nombre}
          filas={ordenado.map((d) => ({ clave: d.clave, nombre: d.etiqueta, valor: d.valor, detalle: `de ${cifra.n ?? 0}`, tono: d.tono }))}
          dominio={[0, Math.max(1, ...ordenado.map((d) => d.valor))]}
          formatear={(v) => formatearUnidad(v, "conteo")}
        />
      );
    }
    return null;
  })();

  return (
    <Caja papel="panel" className="h-full">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-rel-dark">{nombre}</h3>
        {cifra.estado === "ok" && cifra.n !== undefined ? (
          <span className="text-xs text-rel-muted">{cifra.contexto ?? `n = ${cifra.n}`} · {cifra.anio}</span>
        ) : null}
      </div>
      {cuerpo}
    </Caja>
  );
}
