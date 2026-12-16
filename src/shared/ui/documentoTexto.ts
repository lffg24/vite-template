// Utilidades de los documentos del editor (JSON de Tiptap) que no dependen del
// editor: se pueden usar sin cargar Tiptap.

import type { JSONContent } from "@tiptap/react";

/** Un documento con un párrafo por línea. Para mostrar o editar texto plano antiguo. */
export function documentoDesdeTexto(texto: string): JSONContent {
  const lineas = texto.replace(/\r\n/g, "\n").split("\n");
  return {
    type: "doc",
    content: lineas.map((linea) => (
      linea === "" ? { type: "paragraph" } : { type: "paragraph", content: [{ type: "text", text: linea }] }
    )),
  };
}

/** `true` si el documento no tiene texto ni tablas: solo párrafos vacíos. */
export function documentoVacio(documento: JSONContent | null | undefined): boolean {
  if (!documento) return true;
  if (documento.type === "text") return !(documento.text ?? "").trim();
  if (documento.type === "table" || documento.type === "horizontalRule") return false;
  return (documento.content ?? []).every(documentoVacio);
}
