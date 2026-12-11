import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { FichaExamenes, PaginaPersonas, ResumenExamenes } from "@/services/examenesService";

import ExamenesPage from "./ExamenesPage";

const servicio = vi.hoisted(() => ({
  obtenerPermisosExamenes: vi.fn(),
  obtenerCatalogosExamenes: vi.fn(),
  obtenerResumenExamenes: vi.fn(),
  listarPerfilesExamenes: vi.fn(),
  listarPersonasExamenes: vi.fn(),
  obtenerFichaExamenes: vi.fn(),
  crearEvaluacion: vi.fn(),
  editarEvaluacion: vi.fn(),
  eliminarEvaluacion: vi.fn(),
  guardarPerfilExamenes: vi.fn(),
  analizarExamenes: vi.fn(),
  aplicarExamenes: vi.fn(),
}));
vi.mock("@/services/examenesService", () => servicio);
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ tenantId: "empresa-1" }) }));

const catalogos = {
  tipos: [{ valor: "PERIODICA", etiqueta: "Periódica" }, { valor: "INGRESO", etiqueta: "Ingreso" }],
  conceptos: [{ valor: "APTO", etiqueta: "Apto" }, { valor: "APTO_CON_RESTRICCIONES", etiqueta: "Apto con restricciones" }, { valor: "SIN_CLASIFICAR", etiqueta: "Sin clasificar" }],
  enfasis: [{ valor: "audiometria", etiqueta: "Audiometría" }, { valor: "osteomuscular", etiqueta: "Osteomuscular" }],
  periodicidad_por_defecto: 12,
  por_vencer_dias: 30,
};
const resumen: ResumenExamenes = {
  total: 4,
  estados: { vigente: 1, por_vencer: 1, vencido: 1, sin_examen: 1 },
  cobertura: { valor: 0.5, cubiertas: 2, n: 4 },
  con_restricciones: 1,
  recomendaciones_pendientes: 2,
  conceptos: { APTO: 2 },
  por_cargo: [{ cargo_id: 1, cargo: "Operario", total: 4, cubiertas: 2, cobertura: 0.5 }],
  vencimientos: Array.from({ length: 12 }, (_, i) => ({ mes: `2026-${String(i + 1).padStart(2, "0")}`, cantidad: i === 0 ? 1 : 0 })),
};
const pagina: PaginaPersonas = {
  total: 2, pagina: 1, tamano: 25,
  items: [
    { empleado_id: 7, cedula: "10001", nombre: "Ana Pérez", cargo_id: 1, cargo: "Operario", estado: "vencido", tipo_evaluacion: "PERIODICA", fecha_examen: "2025-01-10", proxima_fecha: "2026-01-10", concepto: "APTO_CON_RESTRICCIONES", tiene_restricciones: true, recomendaciones_enviadas: false },
    { empleado_id: 8, cedula: "10002", nombre: "Beto Ruiz", cargo_id: 1, cargo: "Operario", estado: "sin_examen", tipo_evaluacion: null, fecha_examen: null, proxima_fecha: null, concepto: null, tiene_restricciones: false, recomendaciones_enviadas: null },
  ],
};
const ficha: FichaExamenes = {
  persona: { empleado_id: 7, cedula: "10001", nombre: "Ana Pérez", cargo_id: 1, cargo: "Operario" },
  estado: "vencido",
  perfil: { periodicidad_meses: 12, enfasis: [], definido: false },
  historial: [{ id: "e1", tipo_evaluacion: "PERIODICA", fecha_examen: "2025-01-10", proxima_fecha: "2026-01-10", concepto: "APTO_CON_RESTRICCIONES", enfasis: ["audiometria"], restricciones: "Sin cargas mayores a 10 kg", recomendaciones: "Pausas activas", recomendaciones_enviadas: false, entidad: "IPS Salud", soporte_url: "https://ejemplo.test/cert.pdf", origen: "manual" }],
};

function pantalla(ruta = "/") {
  return render(<MemoryRouter initialEntries={[ruta]}><ExamenesPage /></MemoryRouter>);
}

beforeEach(() => {
  vi.clearAllMocks();
  servicio.obtenerPermisosExamenes.mockResolvedValue({ gestionar: true });
  servicio.obtenerCatalogosExamenes.mockResolvedValue(catalogos);
  servicio.obtenerResumenExamenes.mockResolvedValue(resumen);
  servicio.listarPerfilesExamenes.mockResolvedValue([{ cargo_id: 1, cargo: "Operario", colaboradores: 4, definido: false, periodicidad_meses: 12, enfasis: [] }]);
  servicio.listarPersonasExamenes.mockResolvedValue(pagina);
  servicio.obtenerFichaExamenes.mockResolvedValue(ficha);
});

describe("exámenes médicos", () => {
  it("muestra la cobertura y los estados que calcula el servidor", async () => {
    pantalla();
    expect((await screen.findAllByText("50 %")).length).toBeGreaterThan(0);
    expect(screen.getByText("2 de 4 colaboradores con evaluación al día")).toBeInTheDocument();
    expect(screen.getByText("Cobertura por cargo")).toBeInTheDocument();
  });

  it("dice «Sin datos» y no 0 % cuando no hay colaboradores", async () => {
    servicio.obtenerResumenExamenes.mockResolvedValue({ ...resumen, total: 0, cobertura: { valor: null, cubiertas: 0, n: 0 }, estados: { vigente: 0, por_vencer: 0, vencido: 0, sin_examen: 0 }, por_cargo: [] });
    pantalla();
    expect(await screen.findByText("Sin datos")).toBeInTheDocument();
    expect(screen.getByText(/Aún no hay colaboradores/)).toBeInTheDocument();
  });

  it("lista a los colaboradores sin el texto de las restricciones", async () => {
    pantalla("/?vista=colaboradores");
    expect(await screen.findByText("Ana Pérez")).toBeInTheDocument();
    expect(screen.getByLabelText("Tiene restricciones")).toBeInTheDocument();
    expect(screen.queryByText(/Sin cargas/)).not.toBeInTheDocument();
  });

  it("la ficha sí muestra las restricciones y permite registrar", async () => {
    pantalla("/?vista=colaboradores");
    fireEvent.click(await screen.findByRole("button", { name: "Ana Pérez" }));
    const panel = await screen.findByRole("dialog");
    expect(await within(panel).findByText(/Sin cargas mayores a 10 kg/)).toBeInTheDocument();
    expect(within(panel).getByRole("link", { name: /Ver certificado/ })).toHaveAttribute("href", "https://ejemplo.test/cert.pdf");
    expect(servicio.obtenerFichaExamenes).toHaveBeenCalledWith(7);
    fireEvent.click(within(panel).getByRole("button", { name: /Registrar evaluación/ }));
    expect(await screen.findByText(/No escribas el diagnóstico/)).toBeInTheDocument();
    expect(screen.getAllByText(/Fecha del examen/).length).toBeGreaterThan(0);
  });

  it("quien solo puede ver no tiene acciones de gestión", async () => {
    servicio.obtenerPermisosExamenes.mockResolvedValue({ gestionar: false });
    pantalla("/?vista=colaboradores");
    fireEvent.click(await screen.findByRole("button", { name: "Ana Pérez" }));
    const panel = await screen.findByRole("dialog");
    await within(panel).findByText(/Sin cargas mayores a 10 kg/);
    expect(within(panel).queryByRole("button", { name: /Registrar evaluación/ })).not.toBeInTheDocument();
    expect(within(panel).queryByRole("button", { name: /Eliminar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Importar" })).not.toBeInTheDocument();
  });

  it("explica que no hay permiso cuando el servidor responde 403", async () => {
    servicio.obtenerResumenExamenes.mockRejectedValue(new Error("No tienes permiso para esta acción."));
    pantalla();
    expect(await screen.findByText("No tienes permiso para esta acción.")).toBeInTheDocument();
    expect(screen.queryByText("50 %")).not.toBeInTheDocument();
  });

  it("importa: primero analiza, avisa de las cédulas ausentes y solo entonces aplica", async () => {
    servicio.analizarExamenes.mockResolvedValue({
      resumen: { CREA: 2, EXISTE: 0, SIN_COLABORADOR: 1, RECHAZADA: 0, DUPLICADA: 0, total: 3 },
      filas: [{ fila: 8, cedula: "99999", resultado: "SIN_COLABORADOR", error: "Esa cédula no está en Colaboradores.", colaborador: null, fecha_examen: "2026-05-01", concepto: "APTO" }],
      truncada: false, cedulas_sin_colaborador: ["99999"], archivo_hash: "x",
    });
    servicio.aplicarExamenes.mockResolvedValue({ creadas: 2, omitidas: 1, total: 3 });
    pantalla("/?vista=importar");
    fireEvent.click(await screen.findByRole("button", { name: "Cargar archivo" }));
    expect(screen.getAllByRole("link", { name: /Descargar formato/ }).every((a) => a.getAttribute("href") === "/templates/plantilla_carga_examenes_medicos.xlsx")).toBe(true);
    const entrada = document.querySelector("input[type=file]") as HTMLInputElement;
    const archivo = new File(["x"], "examenes.xlsx");
    fireEvent.change(entrada, { target: { files: [archivo] } });
    expect(await screen.findByText(/1 cédula no está en Colaboradores/)).toBeInTheDocument();
    expect(servicio.aplicarExamenes).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Importar 2 evaluaciones" }));
    await waitFor(() => expect(servicio.aplicarExamenes).toHaveBeenCalledWith(archivo));
    expect(await screen.findByText(/Se registraron 2 evaluaciones/)).toBeInTheDocument();
  });

  it("no sube un archivo que no es Excel ni CSV", async () => {
    pantalla("/?vista=importar");
    fireEvent.click(await screen.findByRole("button", { name: "Cargar archivo" }));
    fireEvent.change(document.querySelector("input[type=file]") as HTMLInputElement, { target: { files: [new File(["x"], "examenes.pdf")] } });
    expect(await screen.findByText(/debe ser \.xlsx/)).toBeInTheDocument();
    expect(servicio.analizarExamenes).not.toHaveBeenCalled();
  });

  it("sin colaboradores, la tabla ofrece ir a registrarlos", async () => {
    servicio.obtenerResumenExamenes.mockResolvedValue({ ...resumen, total: 0, cobertura: { valor: null, cubiertas: 0, n: 0 }, estados: { vigente: 0, por_vencer: 0, vencido: 0, sin_examen: 0 }, por_cargo: [] });
    servicio.listarPersonasExamenes.mockResolvedValue({ total: 0, pagina: 1, tamano: 25, items: [] });
    pantalla("/?vista=colaboradores");
    const enlace = await screen.findByRole("link", { name: /Registrar colaboradores/ });
    expect(enlace.getAttribute("href")).toMatch(/^\/psicosocial\/empresas/);
    expect(screen.getByText("Aún no hay colaboradores en esta empresa")).toBeInTheDocument();
  });

  it("un clic en cualquier parte de la fila abre la ficha", async () => {
    pantalla("/?vista=colaboradores");
    fireEvent.click(await screen.findByText("10001", { exact: false }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(servicio.obtenerFichaExamenes).toHaveBeenCalledWith(7);
  });
});
