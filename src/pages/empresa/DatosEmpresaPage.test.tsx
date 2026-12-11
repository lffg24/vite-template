import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import DatosEmpresaPage from "./DatosEmpresaPage";

vi.mock("@/features/contexto/ProveedorContexto", () => ({
  useContexto: () => ({ empresaId: "e1" }),
}));

const obtenerPerfil = vi.fn();
vi.mock("@/features/marca/marcaService", () => ({
  obtenerPerfil: () => obtenerPerfil(),
}));

describe("DatosEmpresaPage", () => {
  it("muestra los datos y lo dice: solo lectura", async () => {
    obtenerPerfil.mockResolvedValue({
      id: "e1", nombre: "AEROPUERTOS DEL ORIENTE", razon_social: "Aeropuertos S.A.S.", nit: "900.123.456-7",
      direccion: null, ciudad: "Villavicencio", pais: "Colombia", telefono: null, correo_contacto: null,
      sitio_web: null, representante_legal: null, actividad_economica: null,
    });
    render(<DatosEmpresaPage />);
    await waitFor(() => expect(screen.getByText("Aeropuertos S.A.S.")).toBeInTheDocument());
    expect(screen.getByText("900.123.456-7")).toBeInTheDocument();
    expect(screen.getAllByText("Sin dato").length).toBeGreaterThan(0);
    expect(screen.getByText(/solo lectura/i)).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("si falla, lo dice", async () => {
    obtenerPerfil.mockRejectedValue(new Error("No pudimos cargar los datos de la empresa."));
    render(<DatosEmpresaPage />);
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("No pudimos cargar"));
  });
});
