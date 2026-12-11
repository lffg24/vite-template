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

/** Las imágenes las pide el navegador, no axios: necesitan la dirección completa. */
export function urlAbsolutaLogo(url: string): string {
  return /^https?:\/\//.test(url) ? url : `${API_URL}${url}`;
}

function mensaje(e: unknown, porDefecto: string): Error {
  const detalle = (e as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
  return new Error(typeof detalle === "string" && detalle ? detalle : porDefecto);
}

/**
 * De dónde sale y a dónde va la marca. Dos orígenes con la misma forma:
 * la empresa ACTIVA de la sesión (quien administra su propia empresa) y una
 * empresa concreta por su id (administración de la plataforma).
 */
export interface OrigenMarca {
  obtener: () => Promise<Marca>;
  cambiar: (variante: VarianteLogo, archivo: File) => Promise<Marca>;
  retirar: (variante: VarianteLogo) => Promise<Marca>;
}

function crearOrigen(base: string): OrigenMarca {
  return {
    async obtener() {
      try {
        const { data } = await api.get<Marca>(base);
        return data;
      } catch (e) {
        throw mensaje(e, "No pudimos cargar la marca de la empresa.");
      }
    },
    async cambiar(variante, archivo) {
      const cuerpo = new FormData();
      cuerpo.append("archivo", archivo);
      try {
        const { data } = await api.put<Marca>(`${base}/${variante}`, cuerpo);
        return data;
      } catch (e) {
        throw mensaje(e, "No pudimos guardar el logo.");
      }
    },
    async retirar(variante) {
      try {
        const { data } = await api.delete<Marca>(`${base}/${variante}`);
        return data;
      } catch (e) {
        throw mensaje(e, "No pudimos quitar el logo.");
      }
    },
  };
}

export const marcaDeLaEmpresaActiva: OrigenMarca = crearOrigen("/empresa/marca");
export const marcaDeLaEmpresa = (empresaId: string): OrigenMarca =>
  crearOrigen(`/superadmin/empresas/${empresaId}/marca`);

export interface PerfilEmpresa {
  id: string;
  nombre: string;
  razon_social: string | null;
  nit: string | null;
  direccion: string | null;
  ciudad: string | null;
  pais: string | null;
  telefono: string | null;
  correo_contacto: string | null;
  sitio_web: string | null;
  representante_legal: string | null;
  actividad_economica: string | null;
}

export async function obtenerPerfil(): Promise<PerfilEmpresa> {
  try {
    const { data } = await api.get<PerfilEmpresa>("/empresa/perfil");
    return data;
  } catch (e) {
    throw mensaje(e, "No pudimos cargar los datos de la empresa.");
  }
}

/** Revisión previa en el navegador: ahorra el viaje cuando el archivo evidentemente no sirve. */
export function revisarArchivo(archivo: File, maxBytes: number): string | null {
  if (archivo.type !== "image/png") return "El logo debe ser un archivo PNG.";
  if (archivo.size > maxBytes) return "El archivo supera 1 MB. Exporta el logo con menos peso.";
  return null;
}
