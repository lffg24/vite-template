import { createContext } from "react";

/** Informa al layout participante cuánto espacio reservar bajo el footer. */
export const BarraAccionesContext = createContext<((alto: number | null) => void) | null>(null);
