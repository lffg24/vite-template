import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EtiquetasEnLinea } from "./EtiquetasEnLinea";

const esCorreo = (v: string) => (/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v) ? null : `«${v}» no parece un correo.`);
const campo = () => screen.getByRole("textbox", { name: /agregar correos/i });

function montar(valores: string[] = [], extra: Partial<Parameters<typeof EtiquetasEnLinea>[0]> = {}) {
  const guardar = vi.fn().mockResolvedValue(undefined);
  render(<EtiquetasEnLinea etiqueta="Correos" valores={valores} alGuardar={guardar} validar={esCorreo} normalizar={(v) => v.trim().toLowerCase()} {...extra} />);
  return guardar;
}

describe("EtiquetasEnLinea", () => {
  it("Enter agrega el valor, normalizado, a la lista existente", async () => {
    const guardar = montar(["a@x.co"]);
    fireEvent.change(campo(), { target: { value: " Ana@Cliente.COM " } });
    fireEvent.keyDown(campo(), { key: "Enter" });
    await waitFor(() => expect(guardar).toHaveBeenCalledWith(["a@x.co", "ana@cliente.com"]));
    await waitFor(() => expect(campo()).toHaveValue(""));
  });

  it("coma y punto y coma también agregan", async () => {
    const guardar = montar();
    fireEvent.change(campo(), { target: { value: "a@x.co" } });
    fireEvent.keyDown(campo(), { key: "," });
    await waitFor(() => expect(guardar).toHaveBeenCalledWith(["a@x.co"]));
  });

  it("perder el foco con texto lo agrega", async () => {
    const guardar = montar();
    fireEvent.change(campo(), { target: { value: "b@x.co" } });
    fireEvent.blur(campo());
    await waitFor(() => expect(guardar).toHaveBeenCalledWith(["b@x.co"]));
  });

  it("pegar una lista la parte en etiquetas", async () => {
    const guardar = montar();
    fireEvent.paste(campo(), { clipboardData: { getData: () => "a@x.co, b@x.co; c@x.co\nd@x.co" } });
    await waitFor(() => expect(guardar).toHaveBeenCalledWith(["a@x.co", "b@x.co", "c@x.co", "d@x.co"]));
  });

  it("un valor inválido no agrega ninguno, explica cuál y conserva lo escrito", async () => {
    const guardar = montar();
    fireEvent.change(campo(), { target: { value: "bueno@x.co malo" } });
    fireEvent.keyDown(campo(), { key: "Enter" });
    expect(await screen.findByRole("alert")).toHaveTextContent("«malo» no parece un correo.");
    expect(guardar).not.toHaveBeenCalled();
    expect(campo()).toHaveValue("bueno@x.co malo");
    expect(campo()).toHaveAttribute("aria-invalid", "true");
  });

  it("no repite un valor aunque cambien las mayúsculas", async () => {
    const guardar = montar(["a@x.co"]);
    fireEvent.change(campo(), { target: { value: "A@X.CO" } });
    fireEvent.keyDown(campo(), { key: "Enter" });
    await waitFor(() => expect(campo()).toHaveValue(""));
    expect(guardar).not.toHaveBeenCalled();
  });

  it("quitar una etiqueta guarda la lista sin ella", async () => {
    const guardar = montar(["a@x.co", "b@x.co"]);
    fireEvent.click(screen.getByRole("button", { name: "Quitar a@x.co" }));
    await waitFor(() => expect(guardar).toHaveBeenCalledWith(["b@x.co"]));
  });

  it("Backspace con el campo vacío quita la última", async () => {
    const guardar = montar(["a@x.co", "b@x.co"]);
    fireEvent.keyDown(campo(), { key: "Backspace" });
    await waitFor(() => expect(guardar).toHaveBeenCalledWith(["a@x.co"]));
  });

  it("si guardar falla muestra el motivo y conserva lo escrito", async () => {
    const guardar = vi.fn().mockRejectedValue(new Error("Sin permiso para editar."));
    render(<EtiquetasEnLinea etiqueta="Correos" valores={[]} alGuardar={guardar} validar={esCorreo} />);
    fireEvent.change(campo(), { target: { value: "a@x.co" } });
    fireEvent.keyDown(campo(), { key: "Enter" });
    expect(await screen.findByRole("alert")).toHaveTextContent("Sin permiso para editar.");
    expect(campo()).toHaveValue("a@x.co");
  });

  it("respeta el máximo", async () => {
    const guardar = montar(["a@x.co", "b@x.co"], { maximo: 2 });
    expect(campo()).toBeDisabled();
    expect(guardar).not.toHaveBeenCalled();
  });

  it("con opciones se elige de una lista y solo ofrece las que faltan", async () => {
    const guardar = vi.fn().mockResolvedValue(undefined);
    render(<EtiquetasEnLinea etiqueta="Normas" valores={["A"]} opciones={["A", "B", "C"]} alGuardar={guardar} />);
    const lista = screen.getByRole("combobox", { name: /agregar normas/i });
    expect([...lista.querySelectorAll("option")].map((o) => o.textContent)).toEqual(["Agregar…", "B", "C"]);
    fireEvent.change(lista, { target: { value: "C" } });
    await waitFor(() => expect(guardar).toHaveBeenCalledWith(["A", "C"]));
  });

  it("solo lectura muestra las etiquetas sin controles", () => {
    montar(["a@x.co"], { soloLectura: true });
    expect(screen.getByText("a@x.co")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("solo lectura sin valores dice que no hay", () => {
    montar([], { soloLectura: true, vacio: "Sin correos" });
    expect(screen.getByText("Sin correos")).toBeInTheDocument();
  });
});
