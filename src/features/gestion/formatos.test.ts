import { describe, expect, it } from "vitest";

import { fechaCorta, horas, nombreCliente, numeroParaEditar } from "./formatos";
import { iconoDeTipo } from "./iconosTipo";
import { adaptarIssueATarea } from "./adaptador";
import { issueDePrueba } from "./pruebas";

describe("formatos de Gestión", () => {
  it("fechaCorta usa el día local, sin saltos de zona horaria", () => {
    expect(fechaCorta("2026-12-01")).toBe("1 dic 2026");
    expect(fechaCorta("2026-01-31")).toBe("31 ene 2026");
    expect(fechaCorta(null)).toBe("");
    expect(fechaCorta("no-es-fecha")).toBe("no-es-fecha");
  });

  it("horas y numeroParaEditar", () => {
    expect(horas(20.5)).toBe("20,5 h");
    expect(horas(null)).toBe("");
    expect(numeroParaEditar(8)).toBe("8");
    expect(numeroParaEditar(null)).toBe("");
  });

  it("nombreCliente no revela una empresa sin acceso", () => {
    const base = { cliente_empresa_id: null, cliente_empresa_nombre: null, cliente_empresa_disponible: true, cliente_etiqueta: null };
    expect(nombreCliente(base)).toBeNull();
    expect(nombreCliente({ ...base, cliente_etiqueta: "Andes" })).toBe("Andes");
    expect(nombreCliente({ ...base, cliente_empresa_id: "c", cliente_empresa_nombre: "ACME" })).toBe("ACME");
    expect(nombreCliente({ ...base, cliente_empresa_id: "c", cliente_empresa_nombre: "ACME", cliente_empresa_disponible: false }))
      .toBe("Empresa no disponible");
  });
});

describe("iconos por tipo de issue", () => {
  it("cada tipo conocido tiene su icono y son distintos entre sí", () => {
    const codigos = ["SGSST", "PESV", "PSICOSOCIAL", "SERVICE_COACHING", "AUDITORIA", "TALLERES"];
    expect(new Set(codigos.map((c) => iconoDeTipo(c))).size).toBe(codigos.length);
  });

  it("un tipo desconocido nunca queda sin icono: cae según sea subtarea", () => {
    expect(iconoDeTipo("PERSONALIZADO")).toBeTruthy();
    expect(iconoDeTipo("PERSONALIZADO", true)).not.toBe(iconoDeTipo("PERSONALIZADO", false));
    expect(iconoDeTipo("SUBTAREA")).toBe(iconoDeTipo("OTRO_SUBTIPO", true));
  });

  it("el adaptador pone el icono y el vencimiento en la tarjeta", () => {
    const tarea = adaptarIssueATarea(issueDePrueba({ tipo_codigo: "PESV" }));
    expect(tarea.icono).toBe(iconoDeTipo("PESV"));
    expect(tarea.vence).toBe("2026-12-30");
    expect(adaptarIssueATarea(issueDePrueba({ fecha_vencimiento: null })).vence).toBeUndefined();
  });

  it("una subtarea (con padre) usa el icono de subtarea si su tipo no está registrado", () => {
    const tarea = adaptarIssueATarea(issueDePrueba({ tipo_codigo: "RARO", padre_issue_id: "i-1" }));
    expect(tarea.icono).toBe(iconoDeTipo("RARO", true));
  });
});
