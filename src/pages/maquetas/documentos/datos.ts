// Datos de EJEMPLO para las maquetas del control documental. Nada se guarda.
import type { ContenidoDocumento, DatoAutomatico } from "@/shared/ui/EditorDocumento";
import type { EstadoDocumento } from "@/shared/ui/EncabezadoDocumento";

export const EMPRESA = "Empresa de ejemplo S.A.S.";

export const SISTEMAS = [
  { sigla: "SST", nombre: "Seguridad y salud en el trabajo" },
  { sigla: "PESV", nombre: "Seguridad vial" },
  { sigla: "CAL", nombre: "Calidad" },
  { sigla: "AMB", nombre: "Ambiental" },
  { sigla: "SIG", nombre: "Integrado" },
];

export const TIPOS = [
  { sigla: "PO", nombre: "Política", secciones: ["Declaración", "Compromisos", "Alcance"] },
  { sigla: "OB", nombre: "Objetivos", secciones: ["Objetivo", "Meta e indicador", "Responsable y plazo"] },
  { sigla: "RG", nombre: "Reglamento", secciones: ["Disposiciones generales", "Obligaciones", "Prohibiciones"] },
  { sigla: "MA", nombre: "Manual", secciones: ["Objetivo", "Alcance", "Estructura", "Anexos"] },
  { sigla: "CP", nombre: "Caracterización de proceso", secciones: ["Objetivo del proceso", "Entradas y proveedores", "Actividades", "Salidas y clientes"] },
  { sigla: "PR", nombre: "Procedimiento", secciones: ["Objetivo", "Alcance", "Definiciones", "Responsables", "Desarrollo", "Registros", "Anexos"] },
  { sigla: "IN", nombre: "Instructivo", secciones: ["Objetivo", "Materiales", "Pasos", "Precauciones"] },
  { sigla: "GU", nombre: "Guía", secciones: ["Contexto", "Recomendaciones"] },
  { sigla: "PT", nombre: "Protocolo", secciones: ["Cuándo se activa", "Pasos", "Responsables y contactos"] },
  { sigla: "PG", nombre: "Programa", secciones: ["Objetivo", "Alcance", "Actividades", "Cronograma", "Indicadores"] },
  { sigla: "PL", nombre: "Plan", secciones: ["Objetivo", "Actividades", "Recursos", "Cronograma"] },
  { sigla: "MZ", nombre: "Matriz", secciones: ["Metodología", "Matriz"] },
  { sigla: "FO", nombre: "Formato", secciones: ["Instrucciones", "Campos"] },
  { sigla: "EX", nombre: "Documento externo", secciones: ["Fuente y vigencia"] },
];

export type DocumentoEjemplo = {
  codigo: string;
  titulo: string;
  sistema: string;
  tipo: string;
  version: string;
  estado: EstadoDocumento;
  vigencia?: string;
  revision?: string;
};

const fila = (
  codigo: string,
  titulo: string,
  version: string,
  estado: EstadoDocumento,
  vigencia?: string,
  revision?: string,
): DocumentoEjemplo => {
  const [sistema, tipo] = codigo.split("-");
  return { codigo, titulo, sistema, tipo, version, estado, vigencia, revision };
};

export const DOCUMENTOS: DocumentoEjemplo[] = [
  fila("SST-PO-001", "Política de seguridad y salud en el trabajo", "3", "vigente", "15 ene 2026", "15 ene 2027"),
  fila("SST-OB-001", "Objetivos del SG-SST 2026", "1", "vigente", "15 ene 2026", "31 dic 2026"),
  fila("SST-RG-001", "Reglamento de higiene y seguridad industrial", "2", "vigente", "2 mar 2025", "2 mar 2027"),
  fila("SST-PR-001", "Reporte e investigación de accidentes", "2", "aprobacion"),
  fila("SST-PR-002", "Inspecciones de seguridad", "1", "borrador"),
  fila("SST-PL-001", "Plan de prevención y respuesta ante emergencias", "4", "revision"),
  fila("SST-FO-001", "Formato de inspección de extintores", "2", "vigente", "10 jun 2026", "10 jun 2027"),
  fila("PESV-PO-001", "Política de seguridad vial", "1", "vigente", "4 abr 2026", "4 abr 2027"),
  fila("CAL-MA-001", "Manual de calidad", "5", "obsoleto", "1 feb 2023"),
];

export const nombreTipo = (sigla: string) => TIPOS.find((t) => t.sigla === sigla)?.nombre ?? sigla;
export const nombreSistema = (sigla: string) => SISTEMAS.find((s) => s.sigla === sigla)?.nombre ?? sigla;

export function siguienteCodigo(sistema: string, tipo: string): string {
  const prefijo = `${sistema}-${tipo}-`;
  const usados = DOCUMENTOS.filter((d) => d.codigo.startsWith(prefijo)).map((d) => Number(d.codigo.slice(prefijo.length)));
  return prefijo + String(Math.max(0, ...usados) + 1).padStart(3, "0");
}

export const DATOS: DatoAutomatico[] = [
  { clave: "razon_social", etiqueta: "Razón social", valor: EMPRESA },
  { clave: "nit", etiqueta: "NIT", valor: "900.000.000-0" },
  { clave: "representante", etiqueta: "Representante legal", valor: "Nombre del representante" },
  { clave: "ciudad", etiqueta: "Ciudad", valor: "Bogotá D.C." },
];

const parrafo = (texto: string) => ({ type: "paragraph", content: [{ type: "text", text: texto }] });

export const doc = (...textos: string[]): ContenidoDocumento => ({
  type: "doc",
  content: textos.length ? textos.map(parrafo) : [{ type: "paragraph" }],
});

export const CONTENIDO_EJEMPLO: Record<string, ContenidoDocumento> = {
  Objetivo: doc(
    "Definir cómo se planean, ejecutan y cierran las inspecciones de seguridad, para identificar condiciones que puedan causar accidentes o enfermedades.",
  ),
  Alcance: {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Aplica a todos los centros de trabajo de " },
          { type: "datoAutomatico", attrs: { clave: "razon_social", texto: EMPRESA } },
          { type: "text", text: ", incluidos contratistas y visitantes." },
        ],
      },
    ],
  },
  Responsables: {
    type: "doc",
    content: [
      {
        type: "table",
        content: [
          ["Rol", "Responsabilidad"],
          ["COPASST", "Participa en las inspecciones"],
          ["Profesional SG-SST", "Programa y hace seguimiento"],
        ].map((celdas, i) => ({
          type: "tableRow",
          content: celdas.map((celda) => ({ type: i === 0 ? "tableHeader" : "tableCell", content: [parrafo(celda)] })),
        })),
      },
    ],
  },
};

export const ACUERDO =
  "Texto de ejemplo, pendiente de revisión jurídica. Acepto que la firma electrónica de este sistema, confirmada con un código de un solo uso enviado a mi correo, me identifica y expresa mi aprobación del documento y la versión que se muestran. Me comprometo a no compartir mis credenciales ni los códigos.";
