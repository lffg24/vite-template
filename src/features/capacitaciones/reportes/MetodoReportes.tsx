import { PanelLateral } from "@/shared/ui/PanelLateral";

import { reglasDelMetodo } from "./metodo";

export function MetodoReportes({ abierto, alCerrar, minimo }: { abierto: boolean; alCerrar: () => void; minimo?: number }) {
  return (
    <PanelLateral abierto={abierto} alCerrar={alCerrar} titulo="Cómo se calcula" descripcion="Qué cuenta cada cifra y qué no.">
      <ul className="list-disc space-y-3 pl-5 text-sm text-rel-dark">
        {reglasDelMetodo(minimo).map((regla) => (
          <li key={regla}>{regla}</li>
        ))}
      </ul>
    </PanelLateral>
  );
}
