import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import { clonarVersionCx, editarEncuestaCx, obtenerEncuestaCx, publicarEncuestaCx } from "@/services/cxEncuestasService";
import ConstructorEncuestaCxPage from "./ConstructorEncuestaCxPage";

vi.mock("@/services/cxEncuestasService", () => ({
  obtenerEncuestaCx: vi.fn(), editarEncuestaCx: vi.fn(), publicarEncuestaCx: vi.fn(), clonarVersionCx: vi.fn(),
}));
beforeEach(() => vi.clearAllMocks());

const encuesta = { id: "123", codigo: "CX-01", titulo: "Servicio", borrador: [{ tipo: "CSAT" as const, enunciado: "¿Qué opinas?", obligatorio: true }], contacto: null, versiones: [] };

it("permite volver a encuestas desde la carga y tras un error aunque se abra el editor por enlace directo", async () => {
  vi.mocked(obtenerEncuestaCx).mockRejectedValue(new Error("No pudimos abrir la encuesta"));
  render(<MemoryRouter initialEntries={["/cx/encuestas/123/editar"]}><Routes>
    <Route path="/cx/encuestas/:id/editar" element={<ConstructorEncuestaCxPage />} />
    <Route path="/cx/encuestas" element={<h1>Listado de encuestas</h1>} />
  </Routes></MemoryRouter>);

  expect(screen.getByRole("link", { name: "Volver a encuestas" })).toHaveAttribute("href", "/cx/encuestas");
  expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos abrir la encuesta");
  fireEvent.click(screen.getByRole("link", { name: "Volver a encuestas" }));
  expect(await screen.findByRole("heading", { name: "Listado de encuestas" })).toBeVisible();
});

it("muestra la vista móvil y publica tras confirmación", async () => {
  vi.mocked(obtenerEncuestaCx).mockResolvedValue(encuesta);
  vi.mocked(publicarEncuestaCx).mockResolvedValue({ ...encuesta, borrador: [], versiones: [{ id: "v1", numero: 1, publicado_en: "2026-11-12T10:00:00Z", items: encuesta.borrador, contacto: null }] });
  render(<MemoryRouter initialEntries={["/cx/encuestas/123/editar"]}><Routes><Route path="/cx/encuestas/:id/editar" element={<ConstructorEncuestaCxPage />} /></Routes></MemoryRouter>);
  expect(await screen.findByText("Vista previa móvil")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Publicar versión" }));
  fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
  await waitFor(() => expect(publicarEncuestaCx).toHaveBeenCalledWith("123"));
  expect(await screen.findByText(/Nueva versión publicada/)).toBeInTheDocument();
  expect(screen.getByText("Versión 1 publicada · simulación sin registrar respuestas")).toBeVisible();
  expect(screen.queryByRole("button", { name: /Datos de contacto del encuestado/ })).not.toBeInTheDocument();
  const marco = screen.getByTitle("Vista previa móvil") as HTMLIFrameElement;
  fireEvent.load(marco);
  await waitFor(() => expect(within(marco.contentDocument!.body).getByText("¿Qué opinas?")).toBeVisible());
  expect(within(marco.contentDocument!.body).queryByText("Añade una pregunta")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Volver a encuestas" })).toHaveAttribute("href", "/cx/encuestas");
});

it("explica que la versión publicada no se edita y ofrece clonarla en primer plano", async () => {
  const versionPublicada = {
    id: "v1",
    numero: 1,
    publicado_en: "2026-11-12T10:00:00Z",
    items: encuesta.borrador,
    contacto: null,
  };
  vi.mocked(obtenerEncuestaCx).mockResolvedValue({ ...encuesta, borrador: [], versiones: [versionPublicada] });
  vi.mocked(clonarVersionCx).mockResolvedValue({ ...encuesta, versiones: [versionPublicada] });

  render(<MemoryRouter initialEntries={["/cx/encuestas/123/editar"]}><Routes><Route path="/cx/encuestas/:id/editar" element={<ConstructorEncuestaCxPage />} /></Routes></MemoryRouter>);

  expect(await screen.findByText("La versión 1 está publicada")).toBeInTheDocument();
  expect(screen.getByText("Versión 1 publicada · simulación sin registrar respuestas")).toBeVisible();
  expect(screen.getByText(/Consulta sus 1 preguntas/)).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Última versión publicada" })).toBeVisible();
  expect(screen.getByText("Escala")).toBeVisible();
  expect(screen.getByText("CSAT · 1 a 5")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Agregar indicador principal" })).not.toBeInTheDocument();
  expect(screen.getByLabelText("Título *")).toBeDisabled();
  expect(editarEncuestaCx).not.toHaveBeenCalled();
  expect(screen.queryByText("El borrador está vacío")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Crear versión 2 desde la última" }));
  await waitFor(() => expect(clonarVersionCx).toHaveBeenCalledWith("123"));
  expect(await screen.findByText(/Borrador creado desde la última versión/)).toBeInTheDocument();
  expect(screen.getByText("Borrador local · simulación sin registrar respuestas")).toBeVisible();
  expect(screen.getByText("Versión 1")).toBeInTheDocument();
});

it("impide publicar cambios sin guardar y muestra error al guardar", async () => {
  vi.mocked(obtenerEncuestaCx).mockResolvedValue(encuesta);
  vi.mocked(editarEncuestaCx).mockRejectedValue(new Error("Sin permiso de edición"));
  render(<MemoryRouter initialEntries={["/cx/encuestas/123/editar"]}><Routes><Route path="/cx/encuestas/:id/editar" element={<ConstructorEncuestaCxPage />} /></Routes></MemoryRouter>);
  const input = await screen.findByLabelText("Título *");
  fireEvent.change(input, { target: { value: "Otro" } });
  expect(screen.getByRole("button", { name: "Publicar versión" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Guardar borrador" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Sin permiso de edición");
});

it("nace anónima y solo pide contacto si se activa a propósito", async () => {
  vi.mocked(obtenerEncuestaCx).mockResolvedValue(encuesta);
  vi.mocked(editarEncuestaCx).mockResolvedValue({ ...encuesta, contacto: { pide_telefono: true } });
  render(<MemoryRouter initialEntries={["/cx/encuestas/123/editar"]}><Routes><Route path="/cx/encuestas/:id/editar" element={<ConstructorEncuestaCxPage />} /></Routes></MemoryRouter>);

  fireEvent.click(await screen.findByRole("button", { name: /Datos de contacto del encuestado/ }));
  const activar = await screen.findByRole("checkbox", { name: /pedir datos de contacto/i });
  expect(activar).not.toBeChecked();
  // Apagada, la opción del teléfono no existe: no hay configuración que tocar.
  expect(screen.queryByRole("checkbox", { name: /pedir también el teléfono/i })).toBeNull();

  fireEvent.click(activar);
  fireEvent.click(screen.getByRole("checkbox", { name: /pedir también el teléfono/i }));
  fireEvent.click(screen.getByRole("button", { name: "Guardar borrador" }));

  await waitFor(() => expect(editarEncuestaCx).toHaveBeenCalledWith("123", expect.objectContaining({
    contacto: { pide_telefono: true },
  })));
});

it("guarda null cuando la captura se apaga", async () => {
  vi.mocked(obtenerEncuestaCx).mockResolvedValue({ ...encuesta, contacto: { pide_telefono: false } });
  vi.mocked(editarEncuestaCx).mockResolvedValue(encuesta);
  render(<MemoryRouter initialEntries={["/cx/encuestas/123/editar"]}><Routes><Route path="/cx/encuestas/:id/editar" element={<ConstructorEncuestaCxPage />} /></Routes></MemoryRouter>);

  fireEvent.click(await screen.findByRole("button", { name: /Datos de contacto del encuestado/ }));
  const activar = await screen.findByRole("checkbox", { name: /pedir datos de contacto/i });
  expect(activar).toBeChecked();
  fireEvent.click(activar);
  fireEvent.click(screen.getByRole("button", { name: "Guardar borrador" }));

  await waitFor(() => expect(editarEncuestaCx).toHaveBeenCalledWith("123", expect.objectContaining({
    contacto: null,
  })));
});

it("consulta la última versión con varias preguntas y clona toda su configuración", async () => {
  const items = [encuesta.borrador[0], { tipo: "FACTOR" as const, enunciado: "¿Cómo fue la espera?", obligatorio: false, factor_id: "factor" }];
  const actual = { id: "v2", numero: 2, publicado_en: "2026-12-11T12:00:00Z", items,
    contacto: { pide_telefono: true }, pregunta_texto: { enunciado: "¿Qué mejorarías?" } };
  const anterior = { ...actual, id: "v1", numero: 1, items: [{ ...items[0], enunciado: "Pregunta antigua" }], contacto: null };
  vi.mocked(obtenerEncuestaCx).mockResolvedValue({ ...encuesta, borrador: [], versiones: [actual, anterior] });
  vi.mocked(clonarVersionCx).mockResolvedValue({ ...encuesta, borrador: items, contacto: actual.contacto, pregunta_texto: actual.pregunta_texto, versiones: [actual, anterior] });
  render(<MemoryRouter initialEntries={["/cx/encuestas/123/editar"]}><Routes><Route path="/cx/encuestas/:id/editar" element={<ConstructorEncuestaCxPage />} /></Routes></MemoryRouter>);
  expect(await screen.findByText("La versión 2 está publicada")).toBeVisible();
  expect(screen.queryByText("Pregunta antigua")).not.toBeInTheDocument();
  expect(screen.getByText("¿Qué mejorarías?")).toBeVisible();
  expect(screen.getByText(/Nombre y correo requeridos con consentimiento; teléfono opcional/)).toBeVisible();
  const principal = screen.getByRole("button", { name: /Indicador principal/ });
  const factor = screen.getByRole("button", { name: /Factor 1.*Cómo fue la espera/ });
  expect(principal).toHaveAttribute("aria-expanded", "true");
  fireEvent.click(factor);
  expect(factor).toHaveAttribute("aria-expanded", "true");
  expect(principal).toHaveAttribute("aria-expanded", "false");
  expect(screen.getByText("Factor · 1 a 5")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Quitar factor 1" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Crear versión 3 desde la última" }));
  expect(await screen.findByText(/Borrador creado desde la última versión/)).toBeVisible();
  expect(screen.getByLabelText("Título *")).toBeEnabled();
  fireEvent.click(screen.getByRole("button", { name: /Datos de contacto del encuestado/ }));
  expect(screen.getByRole("checkbox", { name: /Pedir también el teléfono/ })).toBeChecked();
  expect(clonarVersionCx).toHaveBeenCalledWith("123");
  expect(editarEncuestaCx).not.toHaveBeenCalled();
});
