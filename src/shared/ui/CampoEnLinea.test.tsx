import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CampoEnLinea } from "./CampoEnLinea";

const abrir = (nombre: RegExp | string) => fireEvent.click(screen.getByRole("button", { name: nombre }));

describe("CampoEnLinea", () => {
  it("en reposo muestra el valor como botón y dice qué se edita", () => {
    render(<CampoEnLinea etiqueta="Resumen" valor="Revisar copass" alGuardar={vi.fn()} />);
    expect(screen.getByRole("button", { name: /revisar copass.*editar resumen/i })).toBeInTheDocument();
  });

  it("sin valor muestra el texto de vacío", () => {
    render(<CampoEnLinea etiqueta="Horas" valor="" vacio="Sin estimar" alGuardar={vi.fn()} />);
    expect(screen.getByRole("button", { name: /sin estimar/i })).toBeInTheDocument();
  });

  it("Enter guarda el valor recortado y vuelve a reposo", async () => {
    const guardar = vi.fn().mockResolvedValue(undefined);
    render(<CampoEnLinea etiqueta="Resumen" valor="Viejo" alGuardar={guardar} />);
    abrir(/editar resumen/i);
    const campo = screen.getByRole("textbox", { name: "Resumen" });
    fireEvent.change(campo, { target: { value: "  Nuevo  " } });
    fireEvent.keyDown(campo, { key: "Enter" });
    await waitFor(() => expect(guardar).toHaveBeenCalledWith("Nuevo"));
    await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  });

  it("perder el foco también guarda", async () => {
    const guardar = vi.fn().mockResolvedValue(undefined);
    render(<CampoEnLinea etiqueta="Resumen" valor="Viejo" alGuardar={guardar} />);
    abrir(/editar resumen/i);
    const campo = screen.getByRole("textbox", { name: "Resumen" });
    fireEvent.change(campo, { target: { value: "Otro" } });
    fireEvent.blur(campo);
    await waitFor(() => expect(guardar).toHaveBeenCalledWith("Otro"));
  });

  it("Escape cancela y no guarda ni siquiera al perder el foco después", async () => {
    const guardar = vi.fn();
    render(<CampoEnLinea etiqueta="Resumen" valor="Viejo" alGuardar={guardar} />);
    abrir(/editar resumen/i);
    const campo = screen.getByRole("textbox", { name: "Resumen" });
    fireEvent.change(campo, { target: { value: "Descartado" } });
    fireEvent.keyDown(campo, { key: "Escape" });
    fireEvent.blur(campo);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByRole("button", { name: /viejo/i })).toBeInTheDocument();
    expect(guardar).not.toHaveBeenCalled();
  });

  it("si no cambió nada, no llama a guardar", () => {
    const guardar = vi.fn();
    render(<CampoEnLinea etiqueta="Resumen" valor="Igual" alGuardar={guardar} />);
    abrir(/editar resumen/i);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    expect(guardar).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("si guardar falla, muestra el motivo y conserva lo escrito en el campo abierto", async () => {
    const guardar = vi.fn().mockRejectedValue(new Error("Otra persona actualizó este issue."));
    render(<CampoEnLinea etiqueta="Resumen" valor="Viejo" alGuardar={guardar} />);
    abrir(/editar resumen/i);
    const campo = screen.getByRole("textbox", { name: "Resumen" });
    fireEvent.change(campo, { target: { value: "Lo que escribí" } });
    fireEvent.keyDown(campo, { key: "Enter" });
    expect(await screen.findByRole("alert")).toHaveTextContent("Otra persona actualizó este issue.");
    expect(screen.getByRole("textbox", { name: "Resumen" })).toHaveValue("Lo que escribí");
    expect(screen.getByRole("textbox", { name: "Resumen" })).toHaveAttribute("aria-invalid", "true");
  });

  it("un dato obligatorio no se deja vacío y ni siquiera llama a guardar", () => {
    const guardar = vi.fn();
    render(<CampoEnLinea etiqueta="Resumen" valor="Algo" obligatorio alGuardar={guardar} />);
    abrir(/editar resumen/i);
    const campo = screen.getByRole("textbox");
    fireEvent.change(campo, { target: { value: "   " } });
    fireEvent.keyDown(campo, { key: "Enter" });
    expect(screen.getByRole("alert")).toHaveTextContent(/no puede quedar vacío/i);
    expect(guardar).not.toHaveBeenCalled();
  });

  it("texto largo: Enter escribe una línea nueva y Ctrl+Enter guarda", async () => {
    const guardar = vi.fn().mockResolvedValue(undefined);
    render(<CampoEnLinea etiqueta="Descripción" tipo="textoLargo" valor="Uno" alGuardar={guardar} />);
    abrir(/editar descripción/i);
    const campo = screen.getByRole("textbox", { name: "Descripción" });
    fireEvent.change(campo, { target: { value: "Uno\nDos" } });
    fireEvent.keyDown(campo, { key: "Enter" });
    expect(guardar).not.toHaveBeenCalled();
    fireEvent.keyDown(campo, { key: "Enter", ctrlKey: true });
    await waitFor(() => expect(guardar).toHaveBeenCalledWith("Uno\nDos"));
  });

  it("numérico usa un campo numérico y entrega el texto tal cual", async () => {
    const guardar = vi.fn().mockResolvedValue(undefined);
    render(<CampoEnLinea etiqueta="Horas estimadas" tipo="numero" valor="" paso={0.5} minimo={0} alGuardar={guardar} />);
    abrir(/editar horas estimadas/i);
    const campo = screen.getByRole("spinbutton", { name: "Horas estimadas" });
    expect(campo).toHaveAttribute("min", "0");
    fireEvent.change(campo, { target: { value: "20.5" } });
    fireEvent.keyDown(campo, { key: "Enter" });
    await waitFor(() => expect(guardar).toHaveBeenCalledWith("20.5"));
  });

  it("solo lectura no ofrece edición", () => {
    render(<CampoEnLinea etiqueta="Resumen" valor="Fijo" soloLectura alGuardar={vi.fn()} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Fijo")).toBeInTheDocument();
  });

  it("fecha: elegir un día guarda de inmediato y el grupo lleva su nombre", async () => {
    const guardar = vi.fn().mockResolvedValue(undefined);
    render(<CampoEnLinea etiqueta="Fecha de inicio" tipo="fecha" valor="2026-12-03" alGuardar={guardar} />);
    expect(screen.getByRole("group", { name: "Fecha de inicio" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /diciembre/i }));
    fireEvent.click(await screen.findByRole("button", { name: /borrar/i }));
    await waitFor(() => expect(guardar).toHaveBeenCalledWith(""));
  });

  it("iniciarEditando nace abierto y alTerminar avisa al guardar y al cancelar", async () => {
    const terminar = vi.fn();
    const guardar = vi.fn().mockResolvedValue(undefined);
    const { unmount } = render(<CampoEnLinea etiqueta="Cliente" valor="" iniciarEditando alTerminar={terminar} alGuardar={guardar} />);
    const campo = screen.getByRole("textbox", { name: "Cliente" });
    fireEvent.change(campo, { target: { value: "Andes" } });
    fireEvent.keyDown(campo, { key: "Enter" });
    await waitFor(() => expect(terminar).toHaveBeenCalledTimes(1));
    unmount();

    const cancelar = vi.fn();
    render(<CampoEnLinea etiqueta="Cliente" valor="" iniciarEditando alTerminar={cancelar} alGuardar={guardar} />);
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Cliente" }), { key: "Escape" });
    expect(cancelar).toHaveBeenCalledTimes(1);
  });
});
