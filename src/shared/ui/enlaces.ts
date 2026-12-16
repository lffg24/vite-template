// src/shared/ui/enlaces.ts
//
// Reconoce QUÉ es un enlace sin pedirlo a nadie: mira solo su forma.
//
// ## Por qué existe
//
// El «link de entrega» de un issue casi siempre apunta a Google Drive: una
// carpeta, un archivo, una hoja de cálculo. Quien lo lee quiere saber qué va a
// abrir antes de hacer clic. Esa información ya está en la propia URL, así que
// se deduce aquí, en el navegador, sin descargar nada.
//
// ## Qué NO hace
//
// - No hace ninguna petición: ni el servidor ni el navegador descargan la URL
//   para «averiguar» el título. Hacerlo desde el servidor abriría una puerta
//   a SSRF (que el servidor pida direcciones internas); desde el navegador,
//   filtraría quién mira el enlace.
// - No valida que el archivo exista ni que la persona tenga permiso.
// - Compara el host por IGUALDAD EXACTA con una lista cerrada. Un sufijo
//   (`drive.google.com.otro.com`) no pasa.

export type TipoEnlace = "carpeta" | "archivo" | "hoja" | "documento" | "presentacion" | "formulario" | "enlace";

export interface EnlaceClasificado {
  /** `false` si no es una URL https utilizable: no se debe convertir en enlace. */
  valido: boolean;
  tipo: TipoEnlace;
  /** «Carpeta de Google Drive», «Hoja de cálculo de Google»… */
  etiqueta: string;
  /** El host, sin `www.`, para mostrarlo corto. */
  host: string;
  /** URL de una vista incrustable, o `null` si el sitio no la ofrece. */
  vistaPrevia: string | null;
}

const NO_VALIDO: EnlaceClasificado = { valido: false, tipo: "enlace", etiqueta: "Enlace no válido", host: "", vistaPrevia: null };
const ID = "([A-Za-z0-9_-]{10,})";

export const ETIQUETA_TIPO: Record<TipoEnlace, string> = {
  carpeta: "Carpeta de Google Drive",
  archivo: "Archivo de Google Drive",
  hoja: "Hoja de cálculo de Google",
  documento: "Documento de Google",
  presentacion: "Presentación de Google",
  formulario: "Formulario de Google",
  enlace: "Enlace externo",
};

export function clasificarEnlace(entrada: string | null | undefined): EnlaceClasificado {
  if (!entrada) return NO_VALIDO;
  let url: URL;
  try {
    url = new URL(entrada.trim());
  } catch {
    return NO_VALIDO;
  }
  if (url.protocol !== "https:" || url.username || url.password) return NO_VALIDO;

  const host = url.hostname.toLowerCase();
  const visible = host.replace(/^www\./, "");
  const ruta = url.pathname;
  const hacia = (tipo: TipoEnlace, vistaPrevia: string | null = null): EnlaceClasificado => ({
    valido: true, tipo, etiqueta: ETIQUETA_TIPO[tipo], host: visible, vistaPrevia,
  });

  if (host === "drive.google.com") {
    const carpeta = ruta.match(new RegExp(`/folders/${ID}`));
    if (carpeta) return hacia("carpeta", `https://drive.google.com/embeddedfolderview?id=${carpeta[1]}#list`);
    const archivo = ruta.match(new RegExp(`/file/d/${ID}`));
    if (archivo) return hacia("archivo", `https://drive.google.com/file/d/${archivo[1]}/preview`);
    const abierto = url.searchParams.get("id");
    if (ruta === "/open" && abierto && new RegExp(`^${ID}$`).test(abierto)) {
      return hacia("archivo", `https://drive.google.com/file/d/${abierto}/preview`);
    }
    return hacia("enlace");
  }
  if (host === "docs.google.com") {
    const clases: Array<[string, TipoEnlace]> = [
      ["spreadsheets", "hoja"], ["document", "documento"], ["presentation", "presentacion"],
    ];
    for (const [segmento, tipo] of clases) {
      const m = ruta.match(new RegExp(`^/${segmento}/d/${ID}`));
      if (m) return hacia(tipo, `https://docs.google.com/${segmento}/d/${m[1]}/preview`);
    }
    if (ruta.startsWith("/forms/")) return hacia("formulario");
    return hacia("enlace");
  }
  return hacia("enlace");
}
