import { describe, expect, it } from "vitest";

import { adaptarIssueATarea, columnasDeGestion, transicionPermitida } from "./adaptador";
import type { DefinicionGestion, IssueGestion } from "./types";

const definicion: DefinicionGestion = {
  profundidad_maxima: 4,
  tipos: [
    { codigo: "SGSST", nombre: "SG-SST", es_subtarea: false },
    { codigo: "SUBTAREA", nombre: "Subtarea", es_subtarea: true },
  ],
  jerarquia: [{ padre: "SGSST", hijo: "SUBTAREA" }],
  campos: [],
  flujos: [
    { tipo: "SGSST", estados: [
      { codigo: "POR_HACER", nombre: "Por hacer", categoria: "POR_HACER", inicial: true },
      { codigo: "EN_CURSO", nombre: "En curso", categoria: "EN_CURSO" },
    ], transiciones: [{ desde: "POR_HACER", hacia: "EN_CURSO" }] },
  ],
};

const issue: IssueGestion = {
  id: "issue-1", clave: "ABR-1", numero: 1, tipo_codigo: "SGSST", tipo_nombre: "SG-SST",
  estado_codigo: "POR_HACER", estado_nombre: "Por hacer", estado_categoria: "POR_HACER",
  padre_issue_id: null, titulo: "Revisar matriz", descripcion: null, prioridad: "ALTA",
  asignado_a: null, campos: {}, orden: "a0", version: 1, estado_registro: "ACTIVO",
  creado_por: 1, creado_en: "2026-12-07T10:00:00Z", actualizado_en: "2026-12-07T10:00:00Z",
};

describe("adaptador de issues al tablero compartido", () => {
  it("conserva clave, título, prioridad y estado del issue", () => {
    expect(adaptarIssueATarea(issue)).toMatchObject({
      id: "issue-1", clave: "ABR-1", titulo: "Revisar matriz", columna: "POR_HACER", prioridad: "alta",
    });
  });

  it("presenta estados únicos y consulta transiciones del flujo del tipo", () => {
    expect(columnasDeGestion(definicion).map((columna) => columna.id)).toEqual(["POR_HACER", "EN_CURSO"]);
    expect(transicionPermitida(definicion, issue, "EN_CURSO")).toBe(true);
    expect(transicionPermitida(definicion, issue, "HECHO")).toBe(false);
  });
});
