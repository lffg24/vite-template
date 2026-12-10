// src/features/contexto/contextoService.ts
import { api } from "@/lib/apiClient";

export interface EmpresaContexto {
  empresa_id: string;
  nombre: string;
  es_propia: boolean;
  /** Módulos contratados vigentes. Informativo: el acceso lo decide el servidor. */
  modulos: string[];
  /** Rutas del API; ausentes si la empresa no ha cargado ese logo. */
  logos?: { principal: string | null; sobre_oscuro: string | null };
}

export interface ListaContextos {
  activo: { empresa_id: string; nombre: string };
  contexto_revocado: boolean;
  puede_cambiar: boolean;
  items: EmpresaContexto[];
  hay_mas: boolean;
}

export interface ResultadoCambio {
  empresa_id: string;
  nombre: string;
  /** El menú de la empresa nueva, en la misma respuesta: ahorra un viaje. */
  destinos: string[];
}

export async function listarContextos(q?: string, signal?: AbortSignal): Promise<ListaContextos> {
  const { data } = await api.get<ListaContextos>("/acceso/contextos", {
    params: q ? { q } : undefined,
    signal,
  });
  return data;
}

export async function cambiarContexto(empresaId: string): Promise<ResultadoCambio> {
  const { data } = await api.post<ResultadoCambio>("/acceso/contexto", { empresa_id: empresaId });
  return data;
}
