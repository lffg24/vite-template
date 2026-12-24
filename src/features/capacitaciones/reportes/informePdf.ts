// El informe para auditoría: lo que está en pantalla, en un PDF que se puede archivar.
//
// Es texto y no una captura: se busca, se copia y se imprime nítido. Lleva totales y
// ningún dato de personas; el detalle nominal es del Excel, cuya descarga se audita.

import type { jsPDF } from "jspdf";

import { formatearCifra } from "@/shared/ui/reporte";
import type { CuentasReporte, ReporteCapacitacion } from "@/types/capacitacionesReportes";

import { reglasDelMetodo } from "./metodo";
import { escribirMes, escribirPorcentaje, RESULTADO, SITUACIONES } from "./presentacion";

const MARGEN = 15;
const PIE = 14;
const LINEA = 4.6;
const FECHA = new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeStyle: "short", timeZone: "America/Bogota" });

type Columna = { titulo: string; ancho: number; derecha?: boolean };

/** Escribe hacia abajo y pasa de página sola. */
function escritor(doc: jsPDF) {
  const ancho = doc.internal.pageSize.getWidth() - MARGEN * 2;
  const fondo = doc.internal.pageSize.getHeight() - PIE - 4;
  let y = MARGEN;

  const letra = (tamano: number, negrita = false, gris = 30) => {
    doc.setFont("helvetica", negrita ? "bold" : "normal");
    doc.setFontSize(tamano);
    doc.setTextColor(gris);
  };
  const reservar = (alto: number) => {
    if (y + alto <= fondo) return false;
    doc.addPage();
    y = MARGEN;
    return true;
  };
  const parrafo = (texto: string, tamano = 9.5, negrita = false, gris = 30) => {
    letra(tamano, negrita, gris);
    const alto = tamano * 0.48;
    for (const linea of doc.splitTextToSize(texto, ancho) as string[]) {
      if (reservar(alto)) letra(tamano, negrita, gris);
      doc.text(linea, MARGEN, y + alto * 0.8);
      y += alto;
    }
  };
  const espacio = (alto: number) => { y += alto; };

  return {
    parrafo,
    espacio,
    seccion(titulo: string, nota?: string) {
      espacio(6);
      // El título no se queda solo al final de una página.
      reservar(28);
      parrafo(titulo, 12, true);
      if (nota) parrafo(nota, 8.5, false, 95);
      espacio(1.5);
    },
    tabla(columnas: Columna[], filas: string[][]) {
      const total = columnas.reduce((n, c) => n + c.ancho, 0);
      const anchos = columnas.map((c) => (c.ancho / total) * ancho);
      const fila = (celdas: string[], cabecera: boolean) => {
        letra(8.5, cabecera);
        const partes = celdas.map((c, i) => doc.splitTextToSize(c, anchos[i] - 3) as string[]);
        const alto = Math.max(...partes.map((p) => p.length)) * LINEA * 0.85 + 2.2;
        if (reservar(alto) && !cabecera) fila(columnas.map((c) => c.titulo), true);
        letra(8.5, cabecera);
        let x = MARGEN;
        partes.forEach((lineas, i) => {
          const derecha = columnas[i].derecha;
          lineas.forEach((l, n) =>
            doc.text(l, derecha ? x + anchos[i] - 1.5 : x + 0.5, y + 3.6 + n * LINEA * 0.85, { align: derecha ? "right" : "left" }),
          );
          x += anchos[i];
        });
        y += alto;
        doc.setDrawColor(cabecera ? 120 : 215);
        doc.line(MARGEN, y, MARGEN + ancho, y);
      };
      fila(columnas.map((c) => c.titulo), true);
      filas.forEach((f) => fila(f, false));
    },
  };
}

const COLUMNAS_GRUPO: Columna[] = [
  { titulo: "Cumplimiento", ancho: 24, derecha: true },
  { titulo: "Completadas", ancho: 23, derecha: true },
  { titulo: "Convocatorias", ancho: 25, derecha: true },
  { titulo: "Por enlace", ancho: 20, derecha: true },
];
const celdasGrupo = (g: CuentasReporte) => [
  escribirPorcentaje(g.cumplimiento), String(g.completadas), String(g.convocatorias), String(g.por_enlace),
];

/** Dibuja el informe en `doc`. Los mismos datos dan el mismo informe. */
export function escribirInforme(doc: jsPDF, datos: ReporteCapacitacion, filtros: string[]): void {
  const { cumplimiento: c, evaluaciones: e } = datos;
  const w = escritor(doc);

  w.parrafo("Informe de capacitaciones", 18, true);
  w.espacio(1);
  w.parrafo(datos.empresa, 12, true, 70);
  w.parrafo(`Generado el ${FECHA.format(new Date(datos.generado_en))}, hora de Colombia.`, 9, false, 95);
  w.parrafo(filtros.length ? `Corte: ${filtros.join(" · ")}.` : "Corte: todo el período, sin filtros.", 9, false, 95);

  w.seccion("Resumen");
  w.tabla([{ titulo: "Dato", ancho: 120 }, { titulo: "Valor", ancho: 40, derecha: true }], [
    ["Cumplimiento", escribirPorcentaje(c.cumplimiento)],
    ["Convocatorias completadas", `${c.completadas} de ${c.convocatorias}`],
    ["Personas distintas", String(datos.personas)],
    ["Inscritos por enlace de grupo, fuera del porcentaje", String(c.por_enlace)],
    ["De ellos, terminaron", String(c.por_enlace_terminaron)],
    ["Evaluaciones respondidas", String(e.respondidas)],
    ["Aprobación de evaluaciones", escribirPorcentaje(e.aprobacion)],
    ["Aprobación al primer intento", escribirPorcentaje(e.aprobacion_primer_intento)],
    ["Nota promedio, mejor intento sobre 100", formatearCifra(e.nota_promedio, { decimales: 1 })],
  ]);

  w.seccion("Situación de las participaciones", "Incluye las que entraron por enlace de grupo.");
  w.tabla([{ titulo: "Situación", ancho: 120 }, { titulo: "Participaciones", ancho: 40, derecha: true }], [
    ...SITUACIONES.map((s) => [s.etiqueta, String(c.situaciones[s.clave])]),
    ["Total", String(c.total)],
  ]);

  w.seccion("Cumplimiento por mes de convocatoria", "Los meses recientes pueden subir: han tenido menos tiempo para terminar.");
  w.tabla([{ titulo: "Mes", ancho: 70 }, ...COLUMNAS_GRUPO], c.mensual.map((m) => [escribirMes(m.mes), ...celdasGrupo(m)]));

  for (const [titulo, uno, grupos, tipo] of [
    ["Cumplimiento por curso", "Curso", c.por_curso, "curso"],
    ["Cumplimiento por cargo", "Cargo", c.por_cargo, "cargo"],
    ["Cumplimiento por área", "Área", c.por_area, "area"],
    ["Cumplimiento por sede", "Sede", c.por_sede, "sede"],
  ] as const) {
    if (!datos.opciones[tipo].some((o) => !o.id.startsWith("(sin "))) continue;
    w.seccion(titulo, "De menor a mayor cumplimiento.");
    w.tabla([{ titulo: uno, ancho: 70 }, ...COLUMNAS_GRUPO], grupos.map((g) => [g.nombre, ...celdasGrupo(g)]));
  }

  if (e.respondidas) {
    w.seccion("Resultados por evaluación", "Cuenta la mejor nota de cada persona.");
    w.tabla(
      [
        { titulo: "Curso y evaluación", ancho: 66 },
        { titulo: "Respondidas", ancho: 22, derecha: true },
        { titulo: "Aprobación", ancho: 21, derecha: true },
        { titulo: "Nota", ancho: 14, derecha: true },
        { titulo: RESULTADO.PUEDE_REINTENTAR.etiqueta, ancho: 22, derecha: true },
        { titulo: RESULTADO.REPROBADA.etiqueta, ancho: 20, derecha: true },
      ],
      e.por_evaluacion.map((v) => [
        `${v.curso} — ${v.evaluacion}`, String(v.respondidas), escribirPorcentaje(v.aprobacion),
        formatearCifra(v.nota_promedio, { decimales: 1 }), String(v.estados.PUEDE_REINTENTAR), String(v.estados.REPROBADA),
      ]),
    );
    w.seccion("Preguntas que más se fallan", `En el primer intento. Se muestran ${e.preguntas.length} de ${e.preguntas_total}.`);
    w.tabla(
      [{ titulo: "Pregunta", ancho: 76 }, { titulo: "Curso", ancho: 46 }, { titulo: "Fallos", ancho: 22, derecha: true }, { titulo: "Fallo", ancho: 20, derecha: true }],
      e.preguntas.map((p) => [p.enunciado, p.curso, `${p.fallos} de ${p.respuestas}`, escribirPorcentaje(p.porcentaje_fallo)]),
    );
  }

  w.seccion("Cómo se calcula");
  for (const regla of reglasDelMetodo(e.minimo_respuestas_pregunta)) {
    w.parrafo(`• ${regla}`, 9);
    w.espacio(1);
  }

  const paginas = doc.getNumberOfPages();
  const alto = doc.internal.pageSize.getHeight();
  for (let n = 1; n <= paginas; n += 1) {
    doc.setPage(n);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(110);
    doc.text("No incluye datos personales. El detalle por persona está en el Excel del mismo reporte.", MARGEN, alto - 8);
    doc.text(`Página ${n} de ${paginas}`, doc.internal.pageSize.getWidth() - MARGEN, alto - 8, { align: "right" });
  }
}

export async function descargarInformePdf(datos: ReporteCapacitacion, filtros: string[]): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setProperties({ title: `Informe de capacitaciones - ${datos.empresa}` });
  escribirInforme(doc, datos, filtros);
  doc.save("informe-capacitaciones.pdf");
}
