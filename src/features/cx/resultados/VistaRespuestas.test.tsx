import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { VistaRespuestas } from "./VistaRespuestas";
import { listarRespuestasCx, obtenerRespuestaCx, revelarContactoCx, leerComentarioRespuestaCx } from "@/services/cxRespuestasService";

vi.mock("@/services/cxRespuestasService", () => ({ listarRespuestasCx: vi.fn(), obtenerRespuestaCx: vi.fn(), revelarContactoCx: vi.fn(), leerComentarioRespuestaCx: vi.fn() }));
vi.mock("./RevisionComentario", () => ({ RevisionComentario: () => <p>Revisión humana</p> }));
const fila = { id: "envio", encuesta_id: "encuesta", campana_id: "campana", encuesta: "Atención", campana: "Sede centro", version: 2,
  enviado_en: "2026-12-11T13:00:00Z", tiene_contacto: true, tiene_comentario: true };
const detalle = { ...fila, preguntas: [{ orden: 1, tipo: "CSAT" as const, enunciado: "¿Cómo fue la atención?", obligatorio: true, valor: 5 }], puede_ver_contacto: true, puede_ver_comentario: true };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listarRespuestasCx).mockResolvedValue({ items: [fila], siguiente_cursor: null });
  vi.mocked(obtenerRespuestaCx).mockResolvedValue(detalle);
  vi.mocked(revelarContactoCx).mockResolvedValue({ nombre: "Persona sintética", correo: "persona@example.test", telefono: null, creado_en: fila.enviado_en });
  vi.mocked(leerComentarioRespuestaCx).mockResolvedValue({ id: "texto", enviado_en: fila.enviado_en, enunciado: "¿Qué mejorarías?", texto: "Más información", vencido: false });
});

it("separa respuestas, comentario y contacto; al cerrar retira datos revelados", async () => {
  render(<VistaRespuestas filtros={{ n_minimo: 5, campana_id: "campana" }} />);
  fireEvent.click(await screen.findByRole("button", { name: /Ver respuesta del/ }));
  expect(await screen.findByText("1. ¿Cómo fue la atención?")).toBeVisible();
  expect(screen.getByText("CSAT · Puntuación 5 de 5")).toBeVisible();
  expect(revelarContactoCx).not.toHaveBeenCalled();
  expect(leerComentarioRespuestaCx).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Revelar contacto" }));
  expect(await screen.findByText("persona@example.test")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Leer comentario" }));
  expect(await screen.findByText("Más información")).toBeVisible();
  const dialogo = screen.getByRole("dialog", { name: "Respuesta recibida" });
  fireEvent.click(within(dialogo).getByRole("button", { name: /Cerrar/ }));
  expect(screen.queryByText("persona@example.test")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Ver respuesta del/ }));
  expect(await screen.findByRole("button", { name: "Revelar contacto" })).toBeVisible();
  expect(screen.queryByText("persona@example.test")).not.toBeInTheDocument();
  expect(listarRespuestasCx).toHaveBeenCalledWith({ n_minimo: 5, campana_id: "campana" }, null);
});

it("respeta permisos privados separados y no intenta revelar contenido", async () => {
  vi.mocked(obtenerRespuestaCx).mockResolvedValue({ ...detalle, puede_ver_contacto: false, puede_ver_comentario: false });
  render(<VistaRespuestas filtros={{}} />);
  fireEvent.click(await screen.findByRole("button", { name: /Ver respuesta del/ }));
  expect(await screen.findByText(/Necesitas el permiso de contactos/)).toBeVisible();
  expect(screen.queryByRole("button", { name: "Revelar contacto" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Leer comentario" })).not.toBeInTheDocument();
  expect(revelarContactoCx).not.toHaveBeenCalled();
});

it("expone error real de auditoría sin inventar un contacto y permite reintentar", async () => {
  vi.mocked(revelarContactoCx).mockRejectedValueOnce(new Error("No se pudo auditar la lectura"));
  render(<VistaRespuestas filtros={{}} />);
  fireEvent.click(await screen.findByRole("button", { name: /Ver respuesta del/ }));
  fireEvent.click(await screen.findByRole("button", { name: "Revelar contacto" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo auditar la lectura");
  expect(screen.queryByText("persona@example.test")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Reintentar consulta" }));
  expect(await screen.findByText("persona@example.test")).toBeVisible();
});

it("retención oculta el comentario y no abre la revisión", async () => {
  vi.mocked(leerComentarioRespuestaCx).mockResolvedValue({ id: "texto", enviado_en: fila.enviado_en, enunciado: "Comentario", texto: null, vencido: true });
  render(<VistaRespuestas filtros={{}} />);
  fireEvent.click(await screen.findByRole("button", { name: /Ver respuesta del/ }));
  fireEvent.click(await screen.findByRole("button", { name: "Leer comentario" }));
  expect(await screen.findByText("Texto retirado por retención.")).toBeVisible();
  expect(screen.queryByText("Revisión humana")).not.toBeInTheDocument();
});

it("muestra vacío y error sin presentar datos de otra consulta", async () => {
  vi.mocked(listarRespuestasCx).mockRejectedValue(new Error("Sin permiso de respuestas"));
  render(<VistaRespuestas filtros={{}} />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Sin permiso de respuestas");
  vi.mocked(listarRespuestasCx).mockResolvedValue({ items: [], siguiente_cursor: null });
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  await waitFor(() => expect(screen.getByText("No hay respuestas en este corte.")).toBeVisible());
});
