import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RanuraLogo } from "./RanuraLogo";
import { revisarArchivo, type LogoDato } from "./marcaService";

const logo: LogoDato = {
  variante: "PRINCIPAL", url: "/marca/logo/abc.png", ancho: 400, alto: 400, actualizado_en: "2026-12-10T00:00:00Z",
};

function pintar(sobre: Partial<Parameters<typeof RanuraLogo>[0]> = {}) {
  const alElegir = vi.fn();
  const alQuitar = vi.fn();
  render(
    <RanuraLogo
      titulo="Logo principal" descripcion="Cuadrado" logo={null} puedeGestionar ocupada={false}
      error={null} alElegir={alElegir} alQuitar={alQuitar} {...sobre}
    />,
  );
  return { alElegir, alQuitar };
}

describe("RanuraLogo", () => {
  it("sin logo ofrece cargarlo y no ofrece quitarlo", () => {
    pintar();
    expect(screen.getByRole("button", { name: /cargar logo/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /quitar/i })).toBeNull();
  });

  it("con logo muestra sus medidas y ofrece cambiar y quitar", () => {
    const { alQuitar } = pintar({ logo });
    expect(screen.getByText("400 × 400 px")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /quitar/i }));
    expect(alQuitar).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /cambiar logo/i })).toBeInTheDocument();
  });

  it("entrega el archivo elegido", () => {
    const { alElegir } = pintar();
    const archivo = new File([new Uint8Array(10)], "logo.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText(/elegir archivo/i), { target: { files: [archivo] } });
    expect(alElegir).toHaveBeenCalledWith(archivo);
  });

  it("quien no administra solo mira: ningún botón", () => {
    pintar({ logo, puedeGestionar: false });
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("muestra el error del servidor", () => {
    pintar({ error: "El logo debe ser un archivo PNG." });
    expect(screen.getByRole("alert")).toHaveTextContent("PNG");
  });
});

describe("revisarArchivo", () => {
  it("acepta un PNG razonable", () => {
    expect(revisarArchivo(new File([new Uint8Array(10)], "a.png", { type: "image/png" }), 1024)).toBeNull();
  });
  it("rechaza lo que no es PNG y lo que pesa de más", () => {
    expect(revisarArchivo(new File(["x"], "a.svg", { type: "image/svg+xml" }), 1024)).toMatch(/PNG/);
    expect(revisarArchivo(new File([new Uint8Array(2000)], "a.png", { type: "image/png" }), 1024)).toMatch(/1 MB/);
  });
});
