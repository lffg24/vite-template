import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { RevisionComentario } from "./RevisionComentario";
import { obtenerAnalisisComentario, type DetalleAnalisisIa } from "@/services/cxComentariosService";

vi.mock("@/services/cxComentariosService", async importar => ({ ...await importar<typeof import("@/services/cxComentariosService")>(), obtenerAnalisisComentario: vi.fn() }));
const datos: DetalleAnalisisIa = { metodo: "GEMINI", estado: "COMPLETADO", motivo: null, modelo: "gemini-3.1-flash-lite", politica: "cx-es-v1", modo: "FREE_SYNTHETIC", sintetico: true, analizado_en: "2026-12-11T12:00:00Z",
  resultado: { tono: "MIXTO", evidencia_tono: "Atención amable y espera larga", aspectos: [{ tema: "Espera", tono: "NEGATIVO", evidencia: "espera larga" }], intenciones: ["SUGERENCIA"], sugerencia_explicita: "Otra caja", oportunidades: [{ propuesta: "Evaluar otra caja", evidencia: "Otra caja" }] } };
beforeEach(() => { vi.clearAllMocks(); vi.mocked(obtenerAnalisisComentario).mockResolvedValue(datos); });

it("presenta inferencias y citas sin formularios de clasificación", async () => {
  render(<RevisionComentario id="c1" />);
  expect(await screen.findByText("Tono general · Mixto")).toBeVisible();
  expect(screen.getByText("Espera")).toBeVisible();
  expect(screen.getByText("Evaluar otra caja")).toBeVisible();
  expect(screen.getByText(/Propuestas generadas por IA/)).toBeVisible();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Guardar revisión" })).not.toBeInTheDocument();
  expect(obtenerAnalisisComentario).toHaveBeenCalledWith("c1");
});

it("mantiene el texto real fuera del piloto gratuito y actualizar solo consulta", async () => {
  vi.mocked(obtenerAnalisisComentario).mockResolvedValue({ ...datos, sintetico: false, metodo: "PENDIENTE", estado: "PENDIENTE", resultado: null });
  render(<RevisionComentario id="c1" />);
  expect(await screen.findByText(/El piloto gratuito procesa únicamente/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Actualizar estado" }));
  await waitFor(() => expect(obtenerAnalisisComentario).toHaveBeenCalledTimes(2));
  expect(screen.queryByText("Evaluar otra caja")).not.toBeInTheDocument();
});

it.each(["ERROR", "AGOTADO", "VENCIDO"] as const)("muestra %s sin inventar resultados", async estado => {
  vi.mocked(obtenerAnalisisComentario).mockResolvedValue({ ...datos, estado, metodo: "PENDIENTE", resultado: null });
  render(<RevisionComentario id="c1" />);
  await screen.findByRole("button", { name: "Actualizar estado" });
  expect(screen.queryByText("Tono general · Mixto")).not.toBeInTheDocument();
});

it("no deja un análisis anterior al cambiar de comentario", async () => {
  const { rerender } = render(<RevisionComentario id="c1" />);
  await screen.findByText("Evaluar otra caja");
  vi.mocked(obtenerAnalisisComentario).mockImplementation(() => new Promise(() => {}));
  rerender(<RevisionComentario id="c2" />);
  expect(screen.queryByText("Evaluar otra caja")).not.toBeInTheDocument();
});
