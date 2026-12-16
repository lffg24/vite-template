/** Misma forma que acepta el servidor (`validar_correos_cliente`): sin espacios ni separadores. */
const CORREO = /^[^@\s<>"',;]{1,64}@[^@\s<>"',;]{1,255}\.[^@\s<>"',;]{2,63}$/;

/** El motivo si no sirve como correo, o `null`. */
export function validarCorreo(valor: string): string | null {
  const limpio = valor.trim();
  return limpio.length <= 254 && CORREO.test(limpio) ? null : `«${limpio.slice(0, 60)}» no parece un correo válido.`;
}

export const MAX_CORREOS_CLIENTE = 20;
