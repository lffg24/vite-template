import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { VistaComentarios } from "./VistaComentarios";
import { obtenerComentariosCx } from "@/services/cxComentariosService";

vi.mock("@/services/cxComentariosService", async importar => ({
  ...await importar<typeof import("@/services/cxComentariosService")>(), obtenerComentariosCx: vi.fn(),
}));
vi.mock("./AnalisisComentarios", () => ({ AnalisisComentarios: () => null }));
vi.mock("./RevisionComentario", () => ({ RevisionComentario: () => null }));
beforeEach(() => vi.clearAllMocks());

it("muestra la base de participación y el texto como contenido escapado", async () => {
  vi.mocked(obtenerComentariosCx).mockResolvedValue({ items: [{ id: "c1", enviado_en: "2026-12-09T12:00:00Z",
    enunciado: "Qué destacarías", texto: "<script>dato</script>", vencido: false }], siguiente_cursor: null,
    ofrecidos: 10, con_comentario: 5, participacion: 50, n_minimo: 5 });
  render(<VistaComentarios filtros={{}} />);
  expect(await screen.findByText("50%")).toBeInTheDocument();
  expect(screen.getByText("5 de 10 envíos · mínimo 5")).toBeInTheDocument();
  expect(screen.getAllByText("<script>dato</script>").length).toBeGreaterThan(0);
  expect(document.querySelector("script")).toBeNull();
});

it("muestra el rechazo real sin exponer comentarios ni cifras anteriores", async () => {
  vi.mocked(obtenerComentariosCx).mockRejectedValue(new Error("Sin permiso para texto privado"));
  render(<VistaComentarios filtros={{}} />);
  expect(await screen.findByText("Sin permiso para texto privado")).toBeInTheDocument();
  expect(screen.queryByText("Comentarios recibidos")).toBeNull();
});
