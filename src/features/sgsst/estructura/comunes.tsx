// Lo que comparten las cuatro pestañas de la estructura.
import { useCallback, useEffect, useState } from "react";

import { listarValores, type ValorCatalogo } from "@/services/estructuraService";

export function useValoresCatalogo(catalogo: string, incluirDeprecados = false) {
  const [valores, setValores] = useState<ValorCatalogo[]>([]);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let vigente = true;
    setError("");
    listarValores(catalogo, incluirDeprecados)
      .then((v) => vigente && setValores(v))
      .catch((e: Error) => {
        if (!vigente) return;
        setValores([]);
        setError(e.message);
      });
    return () => {
      vigente = false;
    };
  }, [catalogo, incluirDeprecados, revision]);
  return { valores, error, recargar: useCallback(() => setRevision((n) => n + 1), []) };
}

/** Los valores vigentes y, al editar, el que ya tenía aunque esté en desuso. */
export function OpcionesDeValor({ valores, actual }: { valores: ValorCatalogo[]; actual?: string }) {
  return (
    <>
      <option value="">Elige una opción</option>
      {valores
        .filter((v) => v.vigente || v.id === actual)
        .map((v) => (
          <option key={v.id} value={v.id}>
            {v.etiqueta}
          </option>
        ))}
    </>
  );
}
