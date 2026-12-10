import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PanelFirma } from "./PanelFirma";

describe("PanelFirma", () => {
  it("no deja firmar sin acuerdo, código pedido y seis dígitos", () => {
    const alFirmar = vi.fn();
    const alPedirCodigo = vi.fn();
    render(
      <PanelFirma abierto alCerrar={() => {}} documento={{ codigo: "SST-PO-001", titulo: "Política", version: "2" }}
        rol="Aprobó" acuerdo="Texto del acuerdo" alPedirCodigo={alPedirCodigo} alFirmar={alFirmar} />,
    );
    const firmar = screen.getByRole("button", { name: "Firmar versión 2" });
    expect(firmar).toBeDisabled();
    expect(screen.getByRole("button", { name: "Enviarme el código" })).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Enviarme el código" }));
    expect(alPedirCodigo).toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/Código de 6 dígitos/), { target: { value: "12a456" } });
    expect(firmar).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Código de 6 dígitos/), { target: { value: "123456" } });
    fireEvent.click(firmar);
    expect(alFirmar).toHaveBeenCalledWith("123456");
  });

  it("sin código solo se confirma, y espera los datos adicionales", () => {
    const alFirmar = vi.fn();
    const { rerender } = render(
      <PanelFirma abierto alCerrar={() => {}} documento={{ codigo: "SST-IN-001", titulo: "Instructivo", version: "1" }} rol="Aprobó"
        acuerdo="Acuerdo" sinCodigo verbo="Aprobar versión 1" listoExtra={false} alPedirCodigo={() => {}} alFirmar={alFirmar}>
        <p>Constancia</p>
      </PanelFirma>,
    );
    expect(screen.queryByRole("button", { name: "Enviarme el código" })).not.toBeInTheDocument();
    expect(screen.getByText("Constancia")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aprobar versión 1" })).toBeDisabled();
    rerender(
      <PanelFirma abierto alCerrar={() => {}} documento={{ codigo: "SST-IN-001", titulo: "Instructivo", version: "1" }} rol="Aprobó"
        acuerdo="Acuerdo" sinCodigo verbo="Aprobar versión 1" listoExtra alPedirCodigo={() => {}} alFirmar={alFirmar}>
        <p>Constancia</p>
      </PanelFirma>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Aprobar versión 1" }));
    expect(alFirmar).toHaveBeenCalledWith("");
  });
});
