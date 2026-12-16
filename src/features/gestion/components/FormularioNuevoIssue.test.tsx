import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DEFINICION, MIEMBROS, issueDePrueba } from "../pruebas";
import { FormularioNuevoIssue } from "./FormularioNuevoIssue";

function montar(extra: Partial<Parameters<typeof FormularioNuevoIssue>[0]> = {}) {
  const props = {
    abierto: true,
    alCerrar: vi.fn(),
    alCrear: vi.fn().mockResolvedValue(undefined),
    definicion: DEFINICION,
    issues: [issueDePrueba()],
    miembros: MIEMBROS,
    servicios: [{ id: "s-1", codigo: "ASESORIA", nombre: "Asesoría SG-SST", orden: 1 }],
    clientes: [{ id: "c-1", nombre: "AEROPUERTOS DEL ORIENTE" }],
    tipoInicial: "SGSST",
    padreInicial: "",
    ...extra,
  };
  render(<FormularioNuevoIssue {...props} />);
  return props;
}

const crear = () => fireEvent.click(screen.getByRole("button", { name: "Crear issue" }));

describe("FormularioNuevoIssue", () => {
  it("solo el resumen es obligatorio", async () => {
    const p = montar();
    crear();
    expect(await screen.findByRole("alert")).toHaveTextContent("Escribe el resumen");
    expect(p.alCrear).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Resumen *"), { target: { value: "  Nueva auditoría  " } });
    crear();
    await waitFor(() => expect(p.alCrear).toHaveBeenCalledTimes(1));
    expect(p.alCrear).toHaveBeenCalledWith({ tipo_codigo: "SGSST", titulo: "Nueva auditoría", prioridad: "MEDIA", campos: {} });
  });

  it("ofrece los datos de un issue padre", () => {
    montar();
    for (const nombre of ["Persona asignada", "Prioridad", "Horas estimadas", "Link de entrega"]) {
      expect(screen.getByLabelText(nombre)).toBeInTheDocument();
    }
    expect(screen.getByText("Fecha de inicio")).toBeInTheDocument();
    expect(screen.getByText("Fecha de vencimiento")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Correos del cliente" })).toBeInTheDocument();
  });

  it("envía solo lo que se llenó, con los correos normalizados", async () => {
    const p = montar();
    fireEvent.change(screen.getByLabelText("Resumen *"), { target: { value: "Visita" } });
    fireEvent.change(screen.getByLabelText("Persona asignada"), { target: { value: "9" } });
    fireEvent.change(screen.getByLabelText("Horas estimadas"), { target: { value: "12.5" } });
    fireEvent.change(screen.getByLabelText("Link de entrega"), { target: { value: "https://drive.google.com/x" } });
    const correo = screen.getByRole("textbox", { name: /agregar correos del cliente/i });
    fireEvent.change(correo, { target: { value: "Ana@Cliente.COM" } });
    fireEvent.keyDown(correo, { key: "Enter" });
    await screen.findByRole("button", { name: "Quitar ana@cliente.com" });
    crear();
    await waitFor(() => expect(p.alCrear).toHaveBeenCalled());
    expect(p.alCrear).toHaveBeenCalledWith({
      tipo_codigo: "SGSST", titulo: "Visita", prioridad: "MEDIA", campos: {},
      asignado_a: 9, horas_estimadas: 12.5, link_entrega: "https://drive.google.com/x",
      cliente_correos: ["ana@cliente.com"],
    });
  });

  it("rechaza un link que no es https", async () => {
    const p = montar();
    fireEvent.change(screen.getByLabelText("Resumen *"), { target: { value: "Visita" } });
    fireEvent.change(screen.getByLabelText("Link de entrega"), { target: { value: "http://x.co" } });
    crear();
    expect(await screen.findByRole("alert")).toHaveTextContent("https://");
    expect(p.alCrear).not.toHaveBeenCalled();
  });

  it("rechaza horas fuera de rango", async () => {
    const p = montar();
    fireEvent.change(screen.getByLabelText("Resumen *"), { target: { value: "Visita" } });
    fireEvent.change(screen.getByLabelText("Horas estimadas"), { target: { value: "-3" } });
    crear();
    expect(await screen.findByRole("alert")).toHaveTextContent("horas estimadas");
    expect(p.alCrear).not.toHaveBeenCalled();
  });

  it("si el servidor rechaza, muestra el motivo y conserva lo escrito", async () => {
    montar({ alCrear: vi.fn().mockRejectedValue(new Error("Sin permiso para crear.")) });
    fireEvent.change(screen.getByLabelText("Resumen *"), { target: { value: "Visita" } });
    crear();
    expect(await screen.findByRole("alert")).toHaveTextContent("Sin permiso para crear.");
    expect(screen.getByLabelText("Resumen *")).toHaveValue("Visita");
  });

  it("una subtarea exige padre, no ofrece correos y manda el padre", async () => {
    const p = montar({ tipoInicial: "SUBTAREA", padreInicial: "i-1" });
    expect(screen.queryByRole("group", { name: "Correos del cliente" })).toBeNull();
    fireEvent.change(screen.getByLabelText("Resumen *"), { target: { value: "Paso 1" } });
    fireEvent.click(screen.getByRole("button", { name: "Crear subtarea" }));
    await waitFor(() => expect(p.alCrear).toHaveBeenCalled());
    expect(p.alCrear).toHaveBeenCalledWith(expect.objectContaining({ tipo_codigo: "SUBTAREA", padre_issue_id: "i-1" }));
  });

  it("una subtarea sin padre no se crea", async () => {
    const p = montar({ tipoInicial: "SUBTAREA", padreInicial: "" });
    fireEvent.change(screen.getByLabelText("Resumen *"), { target: { value: "Paso 1" } });
    fireEvent.click(screen.getByRole("button", { name: "Crear subtarea" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("issue padre");
    expect(p.alCrear).not.toHaveBeenCalled();
  });

  it("nace limpio cada vez que se abre", () => {
    const { rerender } = (() => {
      const r = render(<FormularioNuevoIssue {...({ abierto: true, alCerrar: vi.fn(), alCrear: vi.fn(), definicion: DEFINICION, issues: [], miembros: MIEMBROS, servicios: [], clientes: [], tipoInicial: "SGSST", padreInicial: "" })} />);
      return r;
    })();
    fireEvent.change(screen.getByLabelText("Resumen *"), { target: { value: "Borrador" } });
    const base = { alCerrar: vi.fn(), alCrear: vi.fn(), definicion: DEFINICION, issues: [], miembros: MIEMBROS, servicios: [], clientes: [], tipoInicial: "SGSST", padreInicial: "" };
    rerender(<FormularioNuevoIssue {...base} abierto={false} />);
    rerender(<FormularioNuevoIssue {...base} abierto />);
    expect(screen.getByLabelText("Resumen *")).toHaveValue("");
  });
});
