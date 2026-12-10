// src/features/contexto/contextoEventos.ts
//
// Estado MÍNIMO que debe vivir fuera de React: la empresa activa que `apiClient`
// afirma en cada petición, y el aviso de que esa afirmación dejó de ser cierta.
//
// Vive aquí y no en el proveedor porque `apiClient` no puede importar React ni
// el proveedor sin crear un ciclo, y porque los interceptores de axios corren
// fuera de cualquier componente.
//
// La cabecera es una ASERCIÓN, no una selección: el servidor decide la empresa
// por el token. La cabecera solo le permite a una pestaña desactualizada
// enterarse (409) en vez de operar sobre la empresa equivocada.

let empresaActiva: string | null = null;

export function fijarEmpresaActiva(empresaId: string | null): void {
  empresaActiva = empresaId;
}

export function leerEmpresaActiva(): string | null {
  return empresaActiva;
}

/**
 * Solo los módulos que usan `get_empresa_activa` reciben la aserción.
 *
 * El psicosocial queda FUERA a propósito: selecciona su empresa con otro
 * mecanismo (`X-Empresa-Id`) y no debe enterarse de que existe un contexto. Las
 * rutas `/acceso/contexto*` también quedan fuera: cambiar o listar desde una
 * pestaña desactualizada es justo lo que debe poder hacerse para repararla.
 */
const PREFIJOS_CON_ASERCION = [
  "/capacitaciones",
  "/hseq",
  "/cx",
  "/sgsst",
  "/documentos",
  "/estructura",
  "/empresa/marca",
];

export function debeAfirmarContexto(url: string | undefined): boolean {
  if (!url) return false;
  const ruta = url.startsWith("http") ? new URL(url).pathname : url;
  return PREFIJOS_CON_ASERCION.some((p) => ruta === p || ruta.startsWith(`${p}/`));
}

export type MotivoContextoRoto = "desfasado" | "revocado";

const oyentes = new Set<(motivo: MotivoContextoRoto) => void>();

export function alRomperseContexto(oyente: (motivo: MotivoContextoRoto) => void): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

export function emitirContextoRoto(motivo: MotivoContextoRoto): void {
  oyentes.forEach((oyente) => oyente(motivo));
}

// --- guardas de formularios con cambios sin guardar ---------------------------
//
// Cambiar de empresa remonta el módulo entero; un formulario a medias se
// perdería sin aviso. Quien tiene datos sin guardar registra una guarda.

const guardas = new Set<() => boolean>();

export function registrarGuardaCambios(hayCambios: () => boolean): () => void {
  guardas.add(hayCambios);
  return () => guardas.delete(hayCambios);
}

export function hayCambiosSinGuardar(): boolean {
  for (const guarda of guardas) if (guarda()) return true;
  return false;
}
