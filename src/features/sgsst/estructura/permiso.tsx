// Dice a las pestañas de Estructura si quien mira puede crear y editar.
// Por omisión sí: el servidor es quien decide; esto solo evita ofrecer lo que va a negar.
import { createContext, useContext } from "react";

const PuedeGestionar = createContext(true);

export const ProveedorPermisoEstructura = PuedeGestionar.Provider;
export const usePuedeGestionarEstructura = () => useContext(PuedeGestionar);
