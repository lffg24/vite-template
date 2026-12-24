// Datos de prueba comunes a las pruebas de Gestión.
import type { DefinicionGestion, IssueGestion, MiembroGestion } from "./types";

export function issueDePrueba(cambios: Partial<IssueGestion> = {}): IssueGestion {
  return {
    id: "i-1", clave: "RELC-1", numero: 1, tipo_codigo: "SGSST", tipo_nombre: "SGSST",
    estado_codigo: "POR_HACER", estado_nombre: "Por hacer", estado_categoria: "POR_HACER",
    padre_issue_id: null, titulo: "Actualizar matriz de peligros", descripcion: "Revisar con el COPASST.",
    prioridad: "MEDIA", asignado_a: 7, fecha_inicio: "2026-12-01", fecha_vencimiento: "2026-12-30",
    horas_estimadas: 20.5, horas_contratadas: null, link_entrega: null, servicio_id: null, servicio_codigo: null, servicio_nombre: null,
    cliente_empresa_id: null, cliente_empresa_nombre: null, cliente_empresa_disponible: true, cliente_etiqueta: null,
    cliente_correos: [], descripcion_rica: null,
    campos: {}, orden: "a", version: 3, estado_registro: "ACTIVO", creado_por: 7,
    creado_en: "2026-11-20T10:00:00Z", actualizado_en: "2026-11-21T10:00:00Z",
    ...cambios,
  };
}

export const MIEMBROS: MiembroGestion[] = [
  { usuario_id: 7, rol: "ADMIN_PROYECTO", creado_en: "2026-11-01T00:00:00Z", nombre: "Luis Freitez" },
  { usuario_id: 9, rol: "MIEMBRO", creado_en: "2026-11-01T00:00:00Z", nombre: "Ana Pérez" },
];

export const DEFINICION: DefinicionGestion = {
  profundidad_maxima: 2,
  tipos: [
    { codigo: "SGSST", nombre: "SGSST", es_subtarea: false, archivado: false, orden: 1 },
    { codigo: "SUBTAREA", nombre: "Subtarea", es_subtarea: true, archivado: false, orden: 2 },
  ],
  jerarquia: [{ padre: "SGSST", hijo: "SUBTAREA" }],
  campos: [],
  flujos: [
    {
      tipo: "SGSST",
      estados: [
        { codigo: "POR_HACER", nombre: "Por hacer", categoria: "POR_HACER", inicial: true, archivado: false, orden: 1 },
        { codigo: "EN_CURSO", nombre: "En curso", categoria: "EN_CURSO", inicial: false, archivado: false, orden: 2 },
        { codigo: "HECHO", nombre: "Hecho", categoria: "HECHO", inicial: false, archivado: false, orden: 3 },
      ],
      transiciones: [
        { desde: "POR_HACER", hacia: "EN_CURSO", condiciones: {} },
        { desde: "EN_CURSO", hacia: "HECHO", condiciones: { comentario_requerido: true } },
      ],
    },
  ],
};
