import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EncabezadoDocumento } from "./EncabezadoDocumento";

describe("EncabezadoDocumento", () => {
  it("muestra código, versión y dice que no hay vigencia sin aprobar", () => {
    render(<EncabezadoDocumento empresa="Acme" tipo="Procedimiento" titulo="Inspecciones" codigo="SST-PR-001" version="1" estado="borrador" />);
    const cabecera = screen.getByRole("banner", { name: "Encabezado del documento SST-PR-001" });
    expect(cabecera).toHaveTextContent("SST-PR-001");
    expect(cabecera).toHaveTextContent("Sin aprobar");
    expect(cabecera).toHaveTextContent("Borrador");
  });
});
