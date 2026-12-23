import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { issueDePrueba } from "../pruebas";
import { SubtareasIssue } from "./SubtareasIssue";

const HIJA = issueDePrueba({ id: "i-2", clave: "RELC-2", titulo: "Visitar planta", padre_issue_id: "i-1", tipo_codigo: "SUBTAREA" });
const datos = (extra = {}) => ({
  items: [HIJA], total: 25, cerradas: 5, cargando: false, error: null, ocultarCerradas: false, hayMas: true,
  cambiarOcultar: vi.fn(), cargarMas: vi.fn(), reintentar: vi.fn(), ...extra,
});
const TIPOS = [{ valor: "SUBTAREA", etiqueta: "Subtarea" }];
const montar = (d = datos(), extra = {}) => render(
  <SubtareasIssue subtareas={d} nombres={new Map()} tipos={TIPOS} alAbrir={vi.fn()} alCrearRapida={vi.fn()} {...extra} />,
);

describe("SubtareasIssue", () => {
  it("muestra el avance sobre el total y cuántas faltan por cargar", () => {
    const d = datos();
    montar(d);
    expect(screen.getByText("5 de 25 finalizadas (20 %)")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cargar más (24 restantes)" }));
    expect(d.cargarMas).toHaveBeenCalled();
  });

  it("el menú permite ocultar las finalizadas y crear con todos los campos", () => {
    const d = datos();
    const completa = vi.fn();
    montar(d, { alCrearCompleta: completa });
    fireEvent.click(screen.getByRole("button", { name: "Opciones de subtareas" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Ocultar finalizadas" }));
    expect(d.cambiarOcultar).toHaveBeenCalledWith(true);
    fireEvent.click(screen.getByRole("button", { name: "Crear con todos los campos" }));
    expect(completa).toHaveBeenCalled();
  });

  it("«Nueva subtarea» abre la creación rápida", () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: /nueva subtarea/i }));
    expect(screen.getByRole("textbox", { name: /nombre de la subtarea/i })).toHaveFocus();
  });

  it("si el tipo no admite subtareas no ofrece crear y lo dice cuando no hay", () => {
    montar(datos({ items: [], total: 0, cerradas: 0, hayMas: false }), { alCrearRapida: undefined });
    expect(screen.queryByRole("button", { name: /nueva subtarea/i })).toBeNull();
    expect(screen.getByText(/todavía no tiene subtareas/i)).toBeInTheDocument();
  });
});
