import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CampoTexto } from "./CampoTexto";

describe("CampoTexto", () => {
  it("cuenta emojis como caracteres y enlaza ayuda y etiqueta", () => {
    const cambiar = vi.fn();
    render(<CampoTexto id="opinion" etiqueta="Tu comentario" valor="🙂🙂" alCambiar={cambiar} maxCaracteres={2} ayuda="Opcional" />);
    expect(screen.getByText("2 / 2 caracteres")).toBeInTheDocument();
    const campo = screen.getByRole("textbox", { name: "Tu comentario" });
    expect(campo).toHaveAccessibleDescription(/Opcional/);
    expect(campo).not.toHaveAttribute("aria-invalid", "true");
    fireEvent.change(campo, { target: { value: "Otra opinión" } });
    expect(cambiar).toHaveBeenCalledWith("Otra opinión");
  });
  it("anuncia el exceso y conserva el texto para corregirlo", () => {
    render(<CampoTexto id="opinion" etiqueta="Tu comentario" valor="abc" alCambiar={() => {}} maxCaracteres={2} />);
    expect(screen.getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription(/Usa hasta 2 caracteres/);
  });
});
