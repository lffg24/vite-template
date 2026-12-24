// Con jsPDF de verdad: lo que se comprueba es el documento, no las llamadas.
import { readFileSync, writeFileSync } from "node:fs";
import { jsPDF } from "jspdf";
import { describe, expect, it } from "vitest";

import type { ReporteCapacitacion } from "@/types/capacitacionesReportes";

import { escribirInforme } from "./informePdf";

const { reporte, resultados } = JSON.parse(readFileSync("e2e/fixtures/capacitaciones-reporte.json", "utf8")) as {
  reporte: ReporteCapacitacion;
  resultados: { filas: { numero_documento: string; apellidos: string }[] };
};

/** Cada texto escrito, con su página y posición. */
function componer(datos: ReporteCapacitacion, filtros: string[] = []) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const textos: { t: string; pagina: number; x: number; y: number }[] = [];
  const original = doc.text.bind(doc);
  doc.text = ((t: string, x: number, y: number, o?: object) => {
    textos.push({ t, pagina: doc.getCurrentPageInfo().pageNumber, x, y });
    return original(t, x, y, o);
  }) as typeof doc.text;
  escribirInforme(doc, datos, filtros);
  return { doc, textos, todo: textos.map((x) => x.t).join("\n") };
}

describe("informe PDF", () => {
  it("dice las mismas cifras que la pantalla y el corte aplicado", () => {
    const { todo, doc } = componer(reporte, ["Sede: Yumbo"]);
    const c = reporte.cumplimiento;
    expect(todo).toContain("Transportes Demo SAS");
    expect(todo).toContain("Corte: Sede: Yumbo.");
    expect(todo).toContain(`${c.completadas} de ${c.convocatorias}`);
    for (const g of [...c.por_area, ...c.por_sede]) expect(todo).toContain(g.nombre);
    if (process.env.PDF_SALIDA) writeFileSync(process.env.PDF_SALIDA, Buffer.from(doc.output("arraybuffer")));
  });

  it("no lleva datos de personas", () => {
    const { todo } = componer(reporte);
    for (const p of resultados.filas) {
      expect(todo).not.toContain(p.numero_documento);
      expect(todo).not.toContain(p.apellidos);
    }
  });

  it("con muchos cursos pasa de página, repite la cabecera y no se sale del papel", () => {
    const [curso] = reporte.cumplimiento.por_curso;
    const muchos = Array.from({ length: 90 }, (_, i) => ({ ...curso, id: `x${i}`, nombre: `Curso número ${i} con un nombre bastante largo para partirse en líneas` }));
    const { doc, textos } = componer({ ...reporte, cumplimiento: { ...reporte.cumplimiento, por_curso: muchos } });
    const paginas = doc.getNumberOfPages();
    expect(new Set(textos.filter((x) => x.t === "Curso").map((x) => x.pagina)).size).toBeGreaterThan(2);
    expect(textos.filter((x) => x.t === `Página ${paginas} de ${paginas}`)).toHaveLength(1);
    const pie = doc.internal.pageSize.getHeight() - 8;
    const cuerpo = textos.filter((x) => x.y !== pie);
    expect(Math.max(...cuerpo.map((x) => x.y))).toBeLessThan(pie - 3);
    for (let i = 0; i < 90; i += 1) expect(textos.some((x) => x.t.startsWith(`Curso número ${i} `))).toBe(true);
  });

  it("sin porcentaje dice «Sin datos» y omite lo que nadie registra", () => {
    const vacio = { ...reporte.evaluaciones, respondidas: 0, aprobacion: null, nota_promedio: null };
    const { todo } = componer({ ...reporte, evaluaciones: vacio, opciones: { ...reporte.opciones, area: [{ id: "(sin área)", nombre: "(sin área)" }] } });
    expect(todo).toContain("Sin datos");
    expect(todo).not.toContain("Cumplimiento por área");
    expect(todo).not.toContain("Resultados por evaluación");
  });
});
