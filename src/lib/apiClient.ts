// src/lib/apiClient.ts
import axios from "axios";
import { API_URL } from "@/lib/config";
import { emitSessionExpired } from "@/lib/sessionEvents";
import {
  debeAfirmarContexto,
  emitirContextoRoto,
  leerEmpresaActiva,
} from "@/features/contexto/contextoEventos";

// Sesión definitiva: cookie HttpOnly enviada por el navegador.
// No se guarda ni se inyecta JWT en JavaScript.
export const setAuthToken = (_token: string | null) => {
  // noop intencional por compatibilidad con imports existentes durante la transición de código.
};

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// Aserción de empresa activa (ver contextoEventos.ts). Sin contexto conocido o
// fuera de los módulos que la usan, la petición sale exactamente como antes.
api.interceptors.request.use((config) => {
  const empresa = leerEmpresaActiva();
  if (empresa && debeAfirmarContexto(config.url)) {
    config.headers.set("X-Abril-Empresa", empresa);
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error?.response?.status;
    if (status === 401) {
      emitSessionExpired();
    }
    const code = error?.response?.data?.detail?.code;
    if (status === 409 && code === "CONTEXTO_DESFASADO") emitirContextoRoto("desfasado");
    if (status === 403 && code === "CONTEXTO_REVOCADO") emitirContextoRoto("revocado");
    return Promise.reject(error);
  }
);
