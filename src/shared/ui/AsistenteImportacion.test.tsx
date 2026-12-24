import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AsistenteImportacion, leerArchivoCsv, type AnalisisImportacion, type ResultadoImportacion } from "./AsistenteImportacion";

const ANALISIS: AnalisisImportacion = {
  columnas: ["Resumen", "Otra"],
  muestra: [["Matriz", "x"]],
  total: 2,
  destinos: [
    { clave: "titulo", etiqueta: "Resumen", requerido: true },
    { clave: "prioridad", etiqueta: "Prioridad", requerido: false },
  ],
  mapeo_sugerido: ["titulo", null],
};
const BIEN: ResultadoImportacion = { total: 2, correctas: 2, con_error: 0, importado: false, creadas: [], errores: [] };
const MAL: ResultadoImportacion = { ...BIEN, correctas: 1, con_error: 1, errores: [{ fila: 3, titulo: "Visita", mensajes: ["Prioridad mala."] }] };

function montar(extra: Partial<Parameters<typeof AsistenteImportacion>[0]> = {}) {
  const props = {
    abierto: true,
    alCerrar: vi.fn(),
    titulo: "Importar issues",
    analizar: vi.fn().mockResolvedValue(ANALISIS),
    importar: vi.fn().mockResolvedValueOnce(BIEN).mockResolvedValueOnce({ ...BIEN, importado: true, creadas: [{ fila: 2, clave: "OPR-1", titulo: "Matriz" }] }),
    plantilla: { nombre: "p.csv", filas: [["Resumen"]] },
    alImportar: vi.fn(),
    ...extra,
  };
  render(<AsistenteImportacion {...props} />);
  return props;
}

const subir = (nombre = "a.csv", texto = "Resumen;Otra\nMatriz;x\n") =>
  fireEvent.change(screen.getByLabelText("Archivo CSV"), { target: { files: [new File([texto], nombre, { type: "text/csv" })] } });

describe("leerArchivoCsv", () => {
  it("lee UTF-8 y, si no lo es, el ANSI de Excel en español", async () => {
    await expect(leerArchivoCsv(new File(["Título"], "a.csv"))).resolves.toBe("Título");
    await expect(leerArchivoCsv(new File([new Uint8Array([0x54, 0xed, 0x74])], "a.csv"))).resolves.toBe("Tít");
  });

  it("rechaza Excel y archivos demasiado grandes con un motivo claro", async () => {
    await expect(leerArchivoCsv(new File(["x"], "a.xlsx"))).rejects.toThrow("Excel");
    await expect(leerArchivoCsv(new File(["x".repeat(1_000_001)], "a.csv"))).rejects.toThrow("1 MB");
  });
});

describe("AsistenteImportacion", () => {
  it("recorre los pasos: simula primero e importa solo al confirmar", async () => {
    const p = montar();
    subir();
    fireEvent.click(await screen.findByRole("button", { name: "Revisar filas" }));
    const confirmar = await screen.findByRole("button", { name: "Importar 2 filas" });
    expect(p.importar).toHaveBeenLastCalledWith("Resumen;Otra\nMatriz;x\n", ["titulo", null], true);
    expect(p.alImportar).not.toHaveBeenCalled();
    fireEvent.click(confirmar);
    expect(await screen.findByText("OPR-1")).toBeInTheDocument();
    expect(p.importar).toHaveBeenLastCalledWith("Resumen;Otra\nMatriz;x\n", ["titulo", null], false);
    expect(p.alImportar).toHaveBeenCalledTimes(1);
  });

  it("con errores los muestra por fila y no ofrece importar", async () => {
    montar({ importar: vi.fn().mockResolvedValue(MAL) });
    subir();
    fireEvent.click(await screen.findByRole("button", { name: "Revisar filas" }));
    expect(await screen.findByText("Fila 3 · Visita")).toBeInTheDocument();
    expect(screen.getByText("Prioridad mala.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^importar/i })).toBeNull();
    expect(screen.getByRole("button", { name: "Descargar errores" })).toBeInTheDocument();
  });

  it("sin la columna obligatoria no deja revisar", async () => {
    montar({ analizar: vi.fn().mockResolvedValue({ ...ANALISIS, mapeo_sugerido: [null, null] }) });
    subir();
    expect(await screen.findByText("Falta relacionar: Resumen.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Revisar filas" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Campo para la columna Otra"), { target: { value: "titulo" } });
    expect(screen.getByRole("button", { name: "Revisar filas" })).toBeEnabled();
  });

  it("explica por qué no pudo leer el archivo y deja elegir otro", async () => {
    montar({ analizar: vi.fn().mockRejectedValue(new Error("El CSV está mal formado.")) });
    subir();
    expect(await screen.findByRole("alert")).toHaveTextContent("mal formado");
    await waitFor(() => expect(screen.getByLabelText("Archivo CSV")).toBeEnabled());
  });
});
