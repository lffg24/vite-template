// Cómo se escriben los datos de un issue. Un solo lugar para que la tarjeta, la
// tabla de subtareas y el detalle no formateen cada uno a su manera.

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/**
 * `2026-12-03` → «3 dic 2026». Se arma a mano: nada de saltos por zona horaria
 * y nada que cambie según la versión de ICU del navegador.
 */
export function fechaCorta(iso: string | null | undefined): string {
  if (!iso) return "";
  const [a, m, d] = iso.split("-").map(Number);
  if (!a || !m || !d || m > 12) return iso;
  return `${d} ${MESES[m - 1]} ${a}`;
}

/** `20.5` → «20,5 h». */
export function horas(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return "";
  return `${valor.toLocaleString("es-CO", { maximumFractionDigits: 2 })} h`;
}

/** El texto con que se edita un número: sin unidades y con punto decimal. */
export function numeroParaEditar(valor: number | null | undefined): string {
  return valor === null || valor === undefined ? "" : String(valor);
}

/** El nombre del cliente de un issue, o `null` si no tiene ninguno. */
export function nombreCliente(issue: {
  cliente_empresa_id: string | null;
  cliente_empresa_nombre: string | null;
  cliente_empresa_disponible: boolean;
  cliente_etiqueta: string | null;
}): string | null {
  if (issue.cliente_empresa_id) {
    return issue.cliente_empresa_disponible && issue.cliente_empresa_nombre
      ? issue.cliente_empresa_nombre
      : "Empresa no disponible";
  }
  return issue.cliente_etiqueta;
}
