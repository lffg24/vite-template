import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { VistaEnlace } from "./VistaEnlace";

const CARPETA = "https://drive.google.com/drive/u/0/folders/1PZYu8t7kyJ5SbU9iMyFN6pwsr9_biHGE?usp=sharing";

describe("VistaEnlace", () => {
  it("dice qué abre y lo abre en pestaña nueva sin filtrar el origen", () => {
    render(<VistaEnlace url={CARPETA} />);
    expect(screen.getByText("Carpeta de Google Drive")).toBeInTheDocument();
    const abrir = screen.getByRole("link", { name: /abrir/i });
    expect(abrir).toHaveAttribute("href", CARPETA);
    expect(abrir).toHaveAttribute("target", "_blank");
    expect(abrir).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("la vista previa no se pide sola: solo al activarla, y se puede ocultar", () => {
    render(<VistaEnlace url={CARPETA} />);
    expect(screen.queryByTitle(/vista previa/i)).toBeNull();
    const boton = screen.getByRole("button", { name: /ver vista previa/i });
    expect(boton).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(boton);
    const marco = screen.getByTitle("Vista previa: Carpeta de Google Drive");
    expect(marco).toHaveAttribute("src", expect.stringContaining("embeddedfolderview?id=1PZYu8t7kyJ5SbU9iMyFN6pwsr9_biHGE"));
    expect(marco).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(marco.getAttribute("sandbox")).not.toContain("allow-top-navigation");
    expect(screen.getByRole("button", { name: /ocultar vista previa/i })).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(screen.getByRole("button", { name: /ocultar vista previa/i }));
    expect(screen.queryByTitle(/vista previa/i)).toBeNull();
  });

  it("un enlace externo no ofrece vista previa", () => {
    render(<VistaEnlace url="https://www.relconsilium.com/informe.pdf" />);
    expect(screen.getByText("Enlace externo")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /vista previa/i })).toBeNull();
  });

  it.each(["http://drive.google.com/file/d/1AbCdEfGhIjKlMn/view", "javascript:alert(1)", "no es una url"])(
    "%s no se convierte en enlace",
    (url) => {
      render(<VistaEnlace url={url} />);
      expect(screen.queryByRole("link")).toBeNull();
      expect(screen.getByRole("note")).toHaveTextContent(/https:\/\//);
    },
  );
});
