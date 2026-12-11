import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DialogoCargaMasiva, revisarArchivo } from "./DialogoCargaMasiva";

const MB = 1024 * 1024;

const montar = (alElegir = vi.fn(), extra = {}) =>
  render(
    <DialogoCargaMasiva
      abierto
      alCerrar={() => undefined}
      titulo="Cargar exámenes"
      plantilla={{ href: "/templates/formato.xlsx", nombre: "formato.xlsx" }}
      columnas={[{ nombre: "C.C.", obligatoria: true, ayuda: "Cédula" }, { nombre: "IPS", ayuda: "Quién lo hizo" }]}
      limites="Hasta 1.000 filas y 5 MB"
      alElegir={alElegir}
      {...extra}
    />,
  );

const subir = (archivo: File) =>
  fireEvent.change(document.querySelector("input[type=file]") as HTMLInputElement, { target: { files: [archivo] } });

describe("DialogoCargaMasiva", () => {
  it("revisa extensión, vacío y tamaño sin ir al servidor", () => {
    expect(revisarArchivo({ name: "a.pdf", size: 10 }, 5 * MB)).toMatch(/\.xlsx/);
    expect(revisarArchivo({ name: "a.xlsx", size: 0 }, 5 * MB)).toMatch(/vacío/);
    expect(revisarArchivo({ name: "a.CSV", size: 6 * MB }, 5 * MB)).toMatch(/5 MB/);
    expect(revisarArchivo({ name: "a.xlsx", size: 100 }, 5 * MB)).toBeNull();
  });

  it("ofrece el formato, lista las columnas y deja pasar un archivo bueno", () => {
    const alElegir = vi.fn();
    montar(alElegir);
    expect(screen.getByRole("link", { name: /Descargar formato/ })).toHaveAttribute("href", "/templates/formato.xlsx");
    expect(screen.getByText("Obligatoria")).toBeInTheDocument();
    expect(screen.getByText("Opcional")).toBeInTheDocument();
    subir(new File(["x"], "examenes.xlsx"));
    expect(alElegir).toHaveBeenCalledTimes(1);
  });

  it("un archivo que no sirve no llega a quien lo usa y se dice por qué", () => {
    const alElegir = vi.fn();
    montar(alElegir);
    subir(new File(["x"], "examenes.pdf"));
    expect(alElegir).not.toHaveBeenCalled();
    expect(screen.getByText(/debe ser \.xlsx/)).toBeInTheDocument();
  });

  it("muestra lo que respondió el servidor", () => {
    montar(vi.fn(), { error: "El archivo no tiene filas con cédula." });
    expect(screen.getByText("El archivo no tiene filas con cédula.")).toBeInTheDocument();
  });
});
