import { render, screen, fireEvent } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { RevisionComentario } from "./RevisionComentario";
import { obtenerRevisionComentario, guardarRevisionComentario } from "@/services/cxComentariosService";

vi.mock("@/services/cxComentariosService", async importar => ({
  ...await importar<typeof import("@/services/cxComentariosService")>(), obtenerRevisionComentario: vi.fn(), guardarRevisionComentario: vi.fn(),
}));
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(obtenerRevisionComentario).mockResolvedValue({ revision_esperada: 0, tono: "NO_CONCLUYENTE", aspectos: [],
    intenciones: [], sugerencia_explicita: null, puede_revisar: true, metodo: "REVISION_HUMANA" });
});

it("guarda evidencia con revisión esperada y confirma solo tras éxito", async () => {
  vi.mocked(guardarRevisionComentario).mockResolvedValue();
  const guardado = vi.fn();
  render(<RevisionComentario id="c1" alGuardar={guardado} />);
  fireEvent.click(await screen.findByRole("button", { name: "Agregar aspecto" }));
  fireEvent.change(screen.getByLabelText("Tema 1"), { target: { value: "Atención" } });
  fireEvent.change(screen.getByLabelText("Evidencia del aspecto 1"), { target: { value: "Muy amable" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar revisión" }));
  expect(await screen.findByText("Revisión guardada")).toBeInTheDocument();
  expect(guardarRevisionComentario).toHaveBeenCalledWith("c1", expect.objectContaining({ revision_esperada: 0,
    aspectos: [{ tema: "Atención", tono: "NO_CONCLUYENTE", evidencia: "Muy amable" }] }));
  expect(guardado).toHaveBeenCalledOnce();
});

it("no anuncia éxito ni descarta edición tras conflicto", async () => {
  vi.mocked(guardarRevisionComentario).mockRejectedValue({ response: { status: 409, data: { detail: "Otra persona revisó este comentario" } } });
  const guardado = vi.fn();
  render(<RevisionComentario id="c1" alGuardar={guardado} />);
  fireEvent.click(await screen.findByRole("button", { name: "Guardar revisión" }));
  expect(await screen.findByText("Otra persona revisó este comentario")).toBeInTheDocument();
  expect(screen.queryByText("Revisión guardada")).toBeNull();
  expect(guardado).not.toHaveBeenCalled();
});

it("el permiso de lectura no habilita el de clasificación", async () => {
  vi.mocked(obtenerRevisionComentario).mockResolvedValue({ revision_esperada: 1, tono: "MIXTO", aspectos: [],
    intenciones: [], sugerencia_explicita: null, puede_revisar: false, metodo: "REVISION_HUMANA" });
  render(<RevisionComentario id="c1" alGuardar={vi.fn()} />);
  expect(await screen.findByText("Solo lectura")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Guardar revisión" })).toBeNull();
  expect(screen.getByLabelText("Tono general")).toBeDisabled();
});
