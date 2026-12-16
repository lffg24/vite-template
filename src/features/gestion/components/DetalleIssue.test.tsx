import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DEFINICION, MIEMBROS, issueDePrueba } from "../pruebas";
import type { IssueGestion } from "../types";
import { DetalleIssue } from "./DetalleIssue";

function montar(issue: IssueGestion = issueDePrueba(), extra: Partial<Parameters<typeof DetalleIssue>[0]> = {}) {
  const props = {
    issue, padre: null, subtareas: [], definicion: DEFINICION, miembros: MIEMBROS,
    servicios: [{ id: "s-1", codigo: "ASESORIA", nombre: "Asesoría SG-SST", orden: 1 }],
    clientes: [{ id: "c-1", nombre: "AEROPUERTOS DEL ORIENTE" }],
    actividad: [], cargandoActividad: false, errorActividad: null,
    alEditar: vi.fn().mockResolvedValue(undefined),
    alTransicionar: vi.fn().mockResolvedValue(undefined),
    alComentar: vi.fn().mockResolvedValue(undefined),
    alAbrirIssue: vi.fn(),
    alNuevaSubtarea: vi.fn(),
    disposicion: "modal" as const,
    ...extra,
  };
  render(<DetalleIssue {...props} />);
  return props;
}

describe("DetalleIssue", () => {
  it("no tiene botón «Editar»: todo se edita en su lugar", () => {
    montar();
    expect(screen.queryByRole("button", { name: /^editar( issue)?$/i })).toBeNull();
  });

  it("el estado aparece una sola vez y solo ofrece los destinos del flujo", () => {
    montar();
    const estado = screen.getByRole("combobox", { name: "Estado" });
    expect(screen.getAllByText("Estado")).toHaveLength(1);
    const opciones = within(estado).getAllByRole("option").map((o) => o.textContent);
    expect(opciones).toEqual(["Por hacer", "En curso"]);
  });

  it("cambiar de estado llama a transicionar con el destino", async () => {
    const p = montar();
    fireEvent.change(screen.getByRole("combobox", { name: "Estado" }), { target: { value: "EN_CURSO" } });
    await waitFor(() => expect(p.alTransicionar).toHaveBeenCalledWith("EN_CURSO"));
  });

  it("una transición que exige comentario lo pide antes de pasar", async () => {
    const p = montar(issueDePrueba({ estado_codigo: "EN_CURSO", estado_nombre: "En curso" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Estado" }), { target: { value: "HECHO" } });
    expect(p.alTransicionar).not.toHaveBeenCalled();
    const campo = await screen.findByRole("textbox", { name: "Comentario" });
    fireEvent.change(campo, { target: { value: "Entregado al cliente" } });
    fireEvent.click(screen.getByRole("button", { name: /cambiar estado/i }));
    await waitFor(() => expect(p.alTransicionar).toHaveBeenCalledWith("HECHO", "Entregado al cliente"));
  });

  it("editar el resumen guarda solo ese campo", async () => {
    const p = montar();
    fireEvent.click(screen.getByRole("button", { name: /actualizar matriz.*editar resumen/i }));
    const campo = screen.getByRole("textbox", { name: "Resumen" });
    fireEvent.change(campo, { target: { value: "Matriz 2027" } });
    fireEvent.keyDown(campo, { key: "Enter" });
    await waitFor(() => expect(p.alEditar).toHaveBeenCalledWith({ titulo: "Matriz 2027" }));
  });

  it("asignar a otra persona y dejar sin asignar", async () => {
    const p = montar();
    fireEvent.click(screen.getByRole("combobox", { name: "Persona asignada" }));
    fireEvent.click(await screen.findByText("Ana Pérez"));
    await waitFor(() => expect(p.alEditar).toHaveBeenCalledWith({ asignado_a: 9 }));
  });

  it("las horas se muestran con unidad y se editan como número", async () => {
    const p = montar();
    fireEvent.click(screen.getByRole("button", { name: /20,5 h.*editar horas estimadas/i }));
    const campo = screen.getByRole("spinbutton", { name: "Horas estimadas" });
    expect(campo).toHaveValue(20.5);
    fireEvent.change(campo, { target: { value: "8" } });
    fireEvent.keyDown(campo, { key: "Enter" });
    await waitFor(() => expect(p.alEditar).toHaveBeenCalledWith({ horas_estimadas: 8 }));
  });

  it("elegir una empresa como cliente limpia la etiqueta libre", async () => {
    const p = montar();
    fireEvent.click(screen.getByRole("combobox", { name: "Cliente" }));
    fireEvent.click(await screen.findByText("AEROPUERTOS DEL ORIENTE"));
    await waitFor(() => expect(p.alEditar).toHaveBeenCalledWith({ cliente_empresa_id: "c-1", cliente_etiqueta: null }));
  });

  it("un cliente de nombre libre se ve y se puede dejar sin cliente", async () => {
    const p = montar(issueDePrueba({ cliente_etiqueta: "Constructora Andes" }));
    const control = screen.getByRole("combobox", { name: "Cliente" });
    expect(control).toHaveTextContent("Constructora Andes");
    fireEvent.click(control);
    fireEvent.click(await screen.findByText("Sin cliente"));
    await waitFor(() => expect(p.alEditar).toHaveBeenCalledWith({ cliente_empresa_id: null, cliente_etiqueta: null }));
  });

  it("una empresa a la que ya no se tiene acceso no revela su nombre", () => {
    montar(issueDePrueba({ cliente_empresa_id: "c-9", cliente_empresa_nombre: null, cliente_empresa_disponible: false }));
    expect(screen.getByRole("combobox", { name: "Cliente" })).toHaveTextContent("Empresa no disponible");
  });

  it("el servicio prestado sale del catálogo", async () => {
    const p = montar();
    fireEvent.click(screen.getByRole("combobox", { name: "Servicio prestado" }));
    fireEvent.click(await screen.findByText("Asesoría SG-SST"));
    await waitFor(() => expect(p.alEditar).toHaveBeenCalledWith({ servicio_id: "s-1" }));
  });

  it("el link de entrega exige https antes de llamar al servidor", async () => {
    const p = montar();
    fireEvent.click(screen.getByRole("button", { name: /editar link de entrega/i }));
    const campo = screen.getByRole("textbox", { name: "Link de entrega" });
    fireEvent.change(campo, { target: { value: "http://drive.google.com/x" } });
    fireEvent.keyDown(campo, { key: "Enter" });
    expect(await screen.findByRole("alert")).toHaveTextContent(/https:\/\//);
    expect(p.alEditar).not.toHaveBeenCalled();
  });

  it("con link de entrega muestra su tipo y la vista previa bajo demanda", () => {
    montar(issueDePrueba({ link_entrega: "https://drive.google.com/drive/folders/1PZYu8t7kyJ5SbU9iMyFN6pwsr9_biHGE" }));
    expect(screen.getByText("Carpeta de Google Drive")).toBeInTheDocument();
    expect(screen.queryByTitle(/vista previa/i)).toBeNull();
    expect(screen.getByRole("button", { name: /ver vista previa/i })).toBeInTheDocument();
  });

  it("un issue padre lista sus subtareas y permite crear otra", () => {
    const hija = issueDePrueba({ id: "i-2", clave: "RELC-2", titulo: "Visitar planta", padre_issue_id: "i-1", tipo_codigo: "SUBTAREA", tipo_nombre: "Subtarea" });
    const p = montar(issueDePrueba(), { subtareas: [hija] });
    expect(screen.getByText("Visitar planta")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /nueva subtarea/i }));
    expect(p.alNuevaSubtarea).toHaveBeenCalled();
  });

  it("una subtarea no lista subtareas y enlaza a su padre", () => {
    const padre = issueDePrueba();
    const hija = issueDePrueba({ id: "i-2", clave: "RELC-2", titulo: "Visitar planta", padre_issue_id: "i-1", tipo_codigo: "SUBTAREA", tipo_nombre: "Subtarea" });
    const p = montar(hija, { padre, alNuevaSubtarea: undefined, disposicion: "lateral" });
    expect(screen.queryByText(/^Subtareas/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /subtarea de relc-1/i }));
    expect(p.alAbrirIssue).toHaveBeenCalledWith(padre);
  });

  it("comentar publica el texto y limpia el campo", async () => {
    const p = montar();
    const campo = screen.getByRole("textbox", { name: "Agregar comentario" });
    fireEvent.change(campo, { target: { value: "Listo para revisión" } });
    fireEvent.click(screen.getByRole("button", { name: "Comentar" }));
    await waitFor(() => expect(p.alComentar).toHaveBeenCalledWith("Listo para revisión"));
    await waitFor(() => expect(campo).toHaveValue(""));
  });

  it("si comentar falla conserva el texto y explica por qué", async () => {
    montar(issueDePrueba(), { alComentar: vi.fn().mockRejectedValue(new Error("No tienes permiso para comentar.")) });
    const campo = screen.getByRole("textbox", { name: "Agregar comentario" });
    fireEvent.change(campo, { target: { value: "Hola" } });
    fireEvent.click(screen.getByRole("button", { name: "Comentar" }));
    expect(await screen.findByText("No tienes permiso para comentar.")).toBeInTheDocument();
    expect(campo).toHaveValue("Hola");
  });

  describe("descripción con formato, correos y selección múltiple", () => {
    const conNormas = {
      ...DEFINICION,
      campos: [{
        codigo: "normas", tipo: "seleccion_multiple" as const, etiqueta: "Normas", opciones: ["ISO 9001", "ISO 45001"],
        archivado: false, orden: 1, asignaciones: [{ tipo: "SGSST", requerido: false, orden: 1 }],
      }],
    };

    it("la descripción antigua en texto plano se muestra con formato y se puede editar", async () => {
      montar();
      expect(await screen.findByText("Revisar con el COPASST.")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Editar Descripción" }));
      expect(await screen.findByRole("toolbar", { name: /formato de descripción/i })).toBeInTheDocument();
    });

    it("la descripción con formato tiene prioridad sobre el texto plano", async () => {
      montar(issueDePrueba({
        descripcion: "texto plano",
        descripcion_rica: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Texto con formato" }] }] },
      }));
      expect(await screen.findByText("Texto con formato")).toBeInTheDocument();
      expect(screen.queryByText("texto plano")).toBeNull();
    });

    it("agregar un correo guarda la lista completa, normalizada", async () => {
      const p = montar(issueDePrueba({ cliente_correos: ["ana@cliente.com"] }));
      const campo = screen.getByRole("textbox", { name: /agregar correos del cliente/i });
      fireEvent.change(campo, { target: { value: "Luis@Cliente.co" } });
      fireEvent.keyDown(campo, { key: "Enter" });
      await waitFor(() => expect(p.alEditar).toHaveBeenCalledWith({ cliente_correos: ["ana@cliente.com", "luis@cliente.co"] }));
    });

    it("un correo inválido se explica y no se envía", async () => {
      const p = montar();
      const campo = screen.getByRole("textbox", { name: /agregar correos del cliente/i });
      fireEvent.change(campo, { target: { value: "no-es-correo" } });
      fireEvent.keyDown(campo, { key: "Enter" });
      expect(await screen.findByRole("alert")).toHaveTextContent("no parece un correo");
      expect(p.alEditar).not.toHaveBeenCalled();
    });

    it("quitar un correo guarda la lista sin él", async () => {
      const p = montar(issueDePrueba({ cliente_correos: ["a@x.co", "b@x.co"] }));
      fireEvent.click(screen.getByRole("button", { name: "Quitar a@x.co" }));
      await waitFor(() => expect(p.alEditar).toHaveBeenCalledWith({ cliente_correos: ["b@x.co"] }));
    });

    it("la subtarea no pide correos del cliente", () => {
      montar(issueDePrueba({ tipo_codigo: "SUBTAREA", padre_issue_id: "i-0" }), { padre: issueDePrueba({ id: "i-0" }) });
      expect(screen.queryByRole("group", { name: "Correos del cliente" })).toBeNull();
    });

    it("una selección múltiple se edita agregando y quitando opciones", async () => {
      const p = montar(issueDePrueba({ campos: { normas: ["ISO 9001"] } }), { definicion: conNormas });
      fireEvent.change(screen.getByRole("combobox", { name: /agregar normas/i }), { target: { value: "ISO 45001" } });
      await waitFor(() => expect(p.alEditar).toHaveBeenCalledWith({ campos: { normas: ["ISO 9001", "ISO 45001"] } }));
    });

    it("al quitar la última opción el campo queda sin valor", async () => {
      const p = montar(issueDePrueba({ campos: { normas: ["ISO 9001"] } }), { definicion: conNormas });
      fireEvent.click(screen.getByRole("button", { name: "Quitar ISO 9001" }));
      await waitFor(() => expect(p.alEditar).toHaveBeenCalledWith({ campos: {} }));
    });
  });
});
