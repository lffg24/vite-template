// Puente: la consulta vive en `hooks/useConsulta`; aquí solo se fija el tipo de
// error que devuelve el API de Capacitaciones.
import { useConsulta as useConsultaBase, type Consulta as ConsultaBase } from "@/hooks/useConsulta";
import type { ErrorApi } from "@/types/capacitaciones";

export type { FaseConsulta } from "@/hooks/useConsulta";
export type Consulta<T> = ConsultaBase<T, ErrorApi>;

export const useConsulta = <T,>(pedir: () => Promise<T>, deps: unknown[] = []): Consulta<T> =>
  useConsultaBase<T, ErrorApi>(pedir, deps);
