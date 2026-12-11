// src/features/marca/marcaService.ts
//
// Cliente de la marca de la empresa (logos). El servidor decide todo: aquí no
// se valida más que lo que ahorra un viaje (tipo y peso), y el rechazo real
// llega como mensaje legible en `detail`.

import { api } from "@/lib/apiClient";
import { API_URL } from "@/lib/config";

export type VarianteLogo = "PRINCIPAL" | "HORIZONTAL" | "SOBRE_OSCURO";
export const VARIANTES: VarianteLogo[] = ["PRINCIPAL", "HORIZONTAL", "SOBRE_OSCURO"];

export interface LogoDato {
  variante: VarianteLogo;
  /** Ruta relativa al API; la URL lleva el hash, así que nunca cambia de contenido. */
  url: string;
  ancho: number;
  alto: number;
  actualizado_en: string;
}

export interface Marca {
  puede_gestionar: boolean;
  max_bytes: number;
  logos: Record<VarianteLogo, LogoDato | null>;
}

const BASE = "/empresa/marca";

/** Las imágenes las pide el navegador, no axios: necesitan la dirección completa. */
export function urlAbsolutaLogo(url: string): string {
  return /^https?:\/\//.test(url) ? url : `${API_URL}${url}`;
}

function mensaje(e: unknown, porDefecto: string): Error {
  const detalle = (e as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
  return new Error(typeof detalle === "string" && detalle ? detalle : porDefecto);
}

export async function obtenerMarca(): Promise<Marca> {
  try {
    const { data } = await api.get<Marca>(BASE);
    return data;
  } catch (e) {
    throw mensaje(e, "No pudimos cargar la marca de la empresa.");
  }
}

export async function cambiarLogo(variante: VarianteLogo, archivo: File): Promise<Marca> {
  const cuerpo = new FormData();
  cuerpo.append("archivo", archivo);
  try {
    const { data } = await api.put<Marca>(`${BASE}/${variante}`, cuerpo);
    return data;
  } catch (e) {
    throw mensaje(e, "No pudimos guardar el logo.");
  }
}

export async function retirarLogo(variante: VarianteLogo): Promise<Marca> {
  try {
    const { data } = await api.delete<Marca>(`${BASE}/${variante}`);
    return data;
  } catch (e) {
    throw mensaje(e, "No pudimos quitar el logo.");
  }
}

/** Revisión previa en el navegador: ahorra el viaje cuando el archivo evidentemente no sirve. */
export function revisarArchivo(archivo: File, maxBytes: number): string | null {
  if (archivo.type !== "image/png") return "El logo debe ser un archivo PNG.";
  if (archivo.size > maxBytes) return "El archivo supera 1 MB. Exporta el logo con menos peso.";
  return null;
}
