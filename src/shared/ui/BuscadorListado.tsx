// src/shared/ui/BuscadorListado.tsx
//
// Buscar en un listado que pagina el servidor: texto que se envía y, si el
// registro se puede desactivar, el filtro de activos.
//
// Va en la `cabecera` de `TablaDatos`. Busca al enviar y no en cada tecla,
// porque cada búsqueda es una consulta. Para filtrar un reporte se usa
// `BarraFiltros`, que es otra cosa.

import { useState } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { Desplegable } from "./Desplegable";

export function BuscadorListado({
  etiqueta,
  alBuscar,
  estado,
}: {
  /** Nombre del campo y texto de ejemplo: «Buscar centro». */
  etiqueta: string;
  alBuscar: (texto: string) => void;
  estado?: { soloActivos: boolean; alCambiar: (soloActivos: boolean) => void };
}) {
  const [texto, setTexto] = useState("");
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <form
        role="search"
        className="flex min-w-0 flex-1 gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          alBuscar(texto.trim());
        }}
      >
        <Input type="search" aria-label={etiqueta} placeholder={etiqueta} value={texto} maxLength={80} onChange={(e) => setTexto(e.target.value)} />
        <Button type="submit" variant="relOutline" aria-label="Buscar">
          <Search aria-hidden="true" />
        </Button>
      </form>
      {estado ? (
        <Desplegable
          aria-label="Estado"
          className="sm:w-44"
          value={estado.soloActivos ? "activos" : "todos"}
          onChange={(e) => estado.alCambiar(e.target.value === "activos")}
        >
          <option value="activos">Solo activos</option>
          <option value="todos">Todos</option>
        </Desplegable>
      ) : null}
    </div>
  );
}
