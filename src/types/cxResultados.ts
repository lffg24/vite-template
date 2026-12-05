export type TipoIndicadorCx = "NPS_RELACIONAL" | "NPS_EXPERIENCIA" | "CSAT" | "CES";
export type IndicadorCx = {
  tipo: TipoIndicadorCx;
  valor: number | null;
  n: number;
  distribucion: Record<string, number>;
  histograma: Record<string, number> | null;
};

export type DimensionCx = "sede" | "servicio" | "punto" | "campana" | "encuesta";
export type GrupoNpsCx = "promotores" | "pasivos" | "detractores";
export type MediaCx = { media: number | null; n: number };

export type DimensionResultadoCx = { id: string; nombre: string; n_envios: number; indicador: IndicadorCx | null };
export type FactorResultadoCx = { id: string; nombre: string; media: number | null; n: number; distribucion: Record<string, number> };
export type PalancaResultadoCx = { id: string; nombre: string; brecha: number | null } & Record<GrupoNpsCx, MediaCx>;
export type OpcionResultadoCx = [string, string];
export type FiltrosResultadoCx = {
  encuesta_id?: string; sede_id?: string; servicio_id?: string; punto_id?: string;
  campana_id?: string; desde?: string; hasta?: string; n_minimo?: number;
  tipo_indicador?: TipoIndicadorCx;
};
export type TrazaResultadoCx = {
  campana_id: string; campana: string; estado: string; encuesta: string; version: number; n: number;
  primera_fecha: string; ultima_fecha: string; contactos: number;
};
export type ResumenResultadosCx = {
  total_envios: number; contactos: number; periodo: { desde: string | null; hasta: string | null };
  n_minimo: number; indicador_principal: IndicadorCx | null; indicadores: IndicadorCx[];
  comparacion: { desde: string; hasta: string; indicador: IndicadorCx; variacion: number | null } | null;
  factores: FactorResultadoCx[]; palancas: PalancaResultadoCx[];
  mensual: { mes: string; indicador: IndicadorCx }[];
  desglose: Record<DimensionCx, DimensionResultadoCx[]>;
  trazas: TrazaResultadoCx[];
  opciones: Record<DimensionCx, OpcionResultadoCx[]>;
};
