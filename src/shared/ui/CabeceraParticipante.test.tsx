import { render, screen, fireEvent } from "@testing-library/react";
import { expect, it } from "vitest";
import { CabeceraParticipante } from "./CabeceraParticipante";
import { ParticipanteLayout } from "@/features/participacion/ParticipanteLayout";

it("prioriza la horizontal del cliente y carga antes de entrar en pantalla", () => {
  render(<CabeceraParticipante contexto="Encuesta" marcaEmpresa={{ nombre: "Cliente A", logos: { horizontal: "/a.png", principal: "/b.png" } }} />);
  expect(screen.getByAltText("Cliente A")).toHaveAttribute("src", "/a.png");
  expect(screen.getByAltText("Cliente A")).toHaveAttribute("loading", "eager");
  expect(screen.getByText("Encuesta")).toBeInTheDocument();
  expect(screen.queryByAltText("ABRIL360")).not.toBeInTheDocument();
});

it("la imagen rota vuelve a ABRIL y el cambio de cliente no hereda el fallo", () => {
  const { rerender } = render(<CabeceraParticipante marcaEmpresa={{ nombre: "A", logos: { horizontal: "/a.png" } }} />);
  fireEvent.error(screen.getByAltText("A"));
  expect(screen.getByAltText("ABRIL360")).toBeInTheDocument();
  rerender(<CabeceraParticipante marcaEmpresa={{ nombre: "B", logos: { horizontal: "/b.png" } }} />);
  expect(screen.getByAltText("B")).toHaveAttribute("src", "/b.png");
});

it("sin logo registrado conserva ABRIL en cabecera y pie", () => {
  render(<ParticipanteLayout marcaEmpresa={{ nombre: "Cliente", logos: {} }}>Contenido</ParticipanteLayout>);
  expect(screen.getAllByAltText("ABRIL360")).toHaveLength(2);
  expect(screen.getByText("Tecnología de REL Consilium SAS")).toBeInTheDocument();
});
