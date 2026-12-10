import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { projectNavigation, type NavigationEntry } from "./navigationTree";
import { useContextoOpcional } from "@/features/contexto/ProveedorContexto";
import { fetchEffectiveDestinations } from "./effectiveNavigationService";

type Result = {
  items: NavigationEntry[];
  destinations: string[];
  loading: boolean;
  error: string | null;
  retry: () => void;
};

export function useEffectiveNavigation(): Result {
  const { userId, tenantId, roles, permissions } = useAuth();
  const accessSignature = `${userId}:${tenantId}:${roles.join(",")}:${permissions.join(",")}`;
  // Opcional: el psicosocial no monta el proveedor y no cambia en nada.
  const contexto = useContextoOpcional();
  const epoch = contexto?.epoch ?? 0;
  const semilla = contexto?.semilla ?? null;
  const consumida = useRef(0);
  const [revision, setRevision] = useState(0);
  const [items, setItems] = useState<NavigationEntry[]>([]);
  const [destinations, setDestinations] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    // Tras un cambio de empresa el servidor ya devolvió el menú nuevo en la misma
    // respuesta: se usa una vez y se evita un viaje.
    if (semilla && semilla.epoch === epoch && consumida.current !== epoch) {
      consumida.current = epoch;
      setDestinations(semilla.destinos);
      setItems(projectNavigation(semilla.destinos));
      setError(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetchEffectiveDestinations(controller.signal)
      .then((destinos) => {
        if (!controller.signal.aborted) {
          setDestinations(destinos);
          setItems(projectNavigation(destinos));
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setDestinations([]);
          setItems([]);
          setError("No pudimos cargar tu navegación.");
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision, accessSignature, epoch, semilla]);
  useEffect(() => {
    const refresh = () => setRevision(value => value + 1);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  return { items, destinations, loading, error, retry: () => setRevision((value) => value + 1) };
}
