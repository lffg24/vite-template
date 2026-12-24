import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { analizarImportacionGestion, importarIssuesGestion } from "../api";
import { DEFINICION } from "../pruebas";
import { ImportarIssues } from "./ImportarIssues";

vi.mock("../api", () => ({ analizarImportacionGestion: vi.fn(), importarIssuesGestion: vi.fn() }));

beforeEach(() => {
  vi.mocked(analizarImportacionGestion).mockResolvedValue({
    columnas: ["Resumen"], muestra: [["Uno"]], total: 1,
    destinos: [{ clave: "titulo", etiqueta: "Resumen", requerido: true }], mapeo_sugerido: ["titulo"],
  });
  vi.mocked(importarIssuesGestion).mockResolvedValue({ total: 1, correctas: 1, con_error: 0, importado: false, creadas: [], errores: [] });
});

describe("ImportarIssues", () => {
  it("manda el tipo elegido, el mapeo y el ámbito, simulando primero", async () => {
    render(<ImportarIssues abierto alCerrar={vi.fn()} alImportar={vi.fn()} espacioId="e" proyectoId="p" ambito="personal" definicion={DEFINICION} />);
    fireEvent.change(screen.getByLabelText("Archivo CSV"), { target: { files: [new File(["Resumen\nUno\n"], "a.csv")] } });
    fireEvent.click(await screen.findByRole("button", { name: "Revisar filas" }));
    await waitFor(() => expect(importarIssuesGestion).toHaveBeenCalledWith(
      "e", "p", { contenido: "Resumen\nUno\n", mapeo: ["titulo"], tipo_por_defecto: "SGSST", simular: true }, "personal",
    ));
    expect(analizarImportacionGestion).toHaveBeenCalledWith("e", "p", "Resumen\nUno\n", "personal");
  });
});
