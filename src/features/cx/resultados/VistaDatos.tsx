import { Download } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Panel } from "@/shared/ui/Panel";
import { Pill } from "@/shared/ui/Pill";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import { descargarCsv, formatearCifra, type CeldaCsv } from "@/shared/ui/reporte";
import type { ResumenResultadosCx, TrazaResultadoCx } from "@/types/cxResultados";

import { DIMENSIONES, escribirFecha, escribirIndicador, escribirMes, NOMBRE_DIMENSION, NOMBRE_INDICADOR } from "./indicadores";

function Exportar({ archivo, encabezados, filas }: { archivo: string; encabezados: string[]; filas: CeldaCsv[][] }) {
  return (
    <Button type="button" variant="relOutline" className="min-h-11" disabled={!filas.length} onClick={() => descargarCsv(archivo, encabezados, filas)}>
      <Download aria-hidden="true" className="h-4 w-4" />
      Descargar CSV
    </Button>
  );
}

function Bloque({ titulo, descripcion, accion, children }: { titulo: string; descripcion?: ReactNode; accion: ReactNode; children: ReactNode }) {
  return (
    <Panel className="min-w-0" titulo={titulo} descripcion={descripcion} accion={accion}>
      {children}
    </Panel>
  );
}

export function VistaDatos({ datos }: { datos: ResumenResultadosCx }) {
  const tipo = datos.indicador_principal?.tipo;
  const escribir = (v: number | null | undefined) => (tipo ? escribirIndicador(tipo, v) : formatearCifra(null));

  const segmentos = DIMENSIONES.flatMap((dim) =>
    datos.desglose[dim].map((f) => ({
      id: `${dim}-${f.id}`, dimension: NOMBRE_DIMENSION[dim], nombre: f.nombre,
      valor: f.indicador?.valor ?? null, n: f.indicador?.n ?? 0, envios: f.n_envios,
    })),
  );
  const columnasSegmentos: ColumnaTabla<(typeof segmentos)[number]>[] = [
    { clave: "nombre", titulo: "Segmento", celda: (f) => f.nombre, valor: (f) => f.nombre },
    { clave: "dimension", titulo: "Dimensión", celda: (f) => f.dimension, valor: (f) => f.dimension },
    { clave: "valor", titulo: tipo ? NOMBRE_INDICADOR[tipo] : "Indicador", celda: (f) => escribir(f.valor), alineacion: "derecha", valor: (f) => f.valor },
    { clave: "n", titulo: "Muestra", celda: (f) => f.n, alineacion: "derecha", valor: (f) => f.n },
    { clave: "envios", titulo: "Respuestas", celda: (f) => f.envios, alineacion: "derecha", valor: (f) => f.envios },
  ];
  const columnasMes: ColumnaTabla<ResumenResultadosCx["mensual"][number]>[] = [
    { clave: "mes", titulo: "Mes", celda: (f) => escribirMes(f.mes), valor: (f) => f.mes },
    { clave: "valor", titulo: tipo ? NOMBRE_INDICADOR[tipo] : "Indicador", celda: (f) => escribir(f.indicador.valor), alineacion: "derecha", valor: (f) => f.indicador.valor },
    { clave: "n", titulo: "Muestra", celda: (f) => f.indicador.n, alineacion: "derecha", valor: (f) => f.indicador.n },
  ];
  const columnasTrazas: ColumnaTabla<TrazaResultadoCx>[] = [
    { clave: "campana", titulo: "Campaña", celda: (f) => f.campana, valor: (f) => f.campana },
    { clave: "estado", titulo: "Estado", celda: (f) => <Pill tono={f.estado === "ACTIVA" ? "exito" : "neutro"}>{f.estado}</Pill>, valor: (f) => f.estado },
    { clave: "encuesta", titulo: "Encuesta · versión", celda: (f) => `${f.encuesta} · v${f.version}`, valor: (f) => f.encuesta },
    { clave: "n", titulo: "Respuestas", celda: (f) => f.n, alineacion: "derecha", valor: (f) => f.n },
    { clave: "contactos", titulo: "Contactos", celda: (f) => f.contactos, alineacion: "derecha", valor: (f) => f.contactos },
    { clave: "periodo", titulo: "Primera · última", celda: (f) => `${escribirFecha(f.primera_fecha)} · ${escribirFecha(f.ultima_fecha)}`, valor: (f) => f.primera_fecha },
  ];

  return (
    <div className="grid min-w-0 gap-5">
      <Bloque
        titulo="Segmentos"
        descripcion="Cada fila se recalcula desde las respuestas; no se promedian indicadores."
        accion={<Exportar archivo="cx-segmentos.csv" encabezados={["Dimensión", "Segmento", "Valor", "Muestra", "Respuestas"]} filas={segmentos.map((f) => [f.dimension, f.nombre, f.valor, f.n, f.envios])} />}
      >
        <TablaDatos filas={segmentos} columnas={columnasSegmentos} claveFila={(f) => f.id} etiquetaTabla="Resultados por segmento" etiquetaElemento="segmentos" tamanoPaginaInicial={25} pieSoloSiExcede />
      </Bloque>

      <Bloque
        titulo="Serie mensual"
        accion={<Exportar archivo="cx-mensual.csv" encabezados={["Mes", "Indicador", "Valor", "Muestra"]} filas={datos.mensual.map((m) => [m.mes, NOMBRE_INDICADOR[m.indicador.tipo], m.indicador.valor, m.indicador.n])} />}
      >
        <TablaDatos filas={datos.mensual} columnas={columnasMes} claveFila={(f) => f.mes} etiquetaTabla="Indicador mensual recalculado" etiquetaElemento="meses" pieSoloSiExcede />
      </Bloque>

      <Bloque
        titulo="Factores"
        accion={<Exportar archivo="cx-factores.csv" encabezados={["Factor", "Media 1-5", "Muestra"]} filas={datos.factores.map((f) => [f.nombre, f.media, f.n])} />}
      >
        <TablaDatos
          filas={datos.factores}
          columnas={[
            { clave: "nombre", titulo: "Factor", celda: (f) => f.nombre, valor: (f) => f.nombre },
            { clave: "media", titulo: "Media · 1–5", celda: (f) => formatearCifra(f.media), alineacion: "derecha", valor: (f) => f.media },
            { clave: "n", titulo: "Muestra", celda: (f) => f.n, alineacion: "derecha", valor: (f) => f.n },
          ]}
          claveFila={(f) => f.id}
          etiquetaTabla="Medias por factor"
          etiquetaElemento="factores"
          pieSoloSiExcede
        />
      </Bloque>

      <Bloque
        titulo="Trazabilidad de campañas"
        descripcion={`${datos.contactos} respuestas dejaron datos de contacto. Aquí solo se cuenta que existen.`}
        accion={
          <Exportar
            archivo="cx-trazabilidad.csv"
            encabezados={["Campaña", "Estado", "Encuesta", "Versión", "Respuestas", "Contactos", "Primera", "Última"]}
            filas={datos.trazas.map((t) => [t.campana, t.estado, t.encuesta, t.version, t.n, t.contactos, t.primera_fecha, t.ultima_fecha])}
          />
        }
      >
        <TablaDatos filas={datos.trazas} columnas={columnasTrazas} claveFila={(f) => `${f.campana_id}-${f.version}`} etiquetaTabla="Trazabilidad por campaña" etiquetaElemento="campañas" pieSoloSiExcede />
      </Bloque>
    </div>
  );
}
