// Lo que comparten las cuatro pestañas de la estructura.
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listarValores, type ValorCatalogo } from "@/services/estructuraService";
import { Aviso } from "@/shared/ui/Aviso";
import { Desplegable } from "@/shared/ui/Desplegable";
import { PanelLateral } from "@/shared/ui/PanelLateral";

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

export function ErrorDeCarga({ mensaje, reintentar }: { mensaje: string; reintentar: () => void }) {
  if (!mensaje) return null;
  return (
    <Aviso
      titulo="No pudimos cargar esta información"
      acciones={
        <Button type="button" variant="relOutline" size="sm" onClick={reintentar}>
          Reintentar
        </Button>
      }
    >
      {mensaje}
    </Aviso>
  );
}

export function BuscadorYEstado({
  etiqueta,
  alBuscar,
  soloActivos,
  alCambiarEstado,
}: {
  etiqueta: string;
  alBuscar: (texto: string) => void;
  soloActivos: boolean;
  alCambiarEstado: (soloActivos: boolean) => void;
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
      <Desplegable aria-label="Estado" className="sm:w-44" value={soloActivos ? "activos" : "todos"} onChange={(e) => alCambiarEstado(e.target.value === "activos")}>
        <option value="activos">Solo activos</option>
        <option value="todos">Todos</option>
      </Desplegable>
    </div>
  );
}

/** Alta y edición: mismo panel, con el error del servidor junto a los campos. */
export function PanelDeEdicion({
  abierto,
  alCerrar,
  titulo,
  descripcion,
  alGuardar,
  alGuardado,
  completo,
  children,
}: {
  abierto: boolean;
  alCerrar: () => void;
  titulo: string;
  descripcion?: ReactNode;
  alGuardar: () => Promise<unknown>;
  alGuardado: () => void;
  /** Falso mientras falte un dato obligatorio. */
  completo: boolean;
  children: ReactNode;
}) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!completo || guardando) return;
    setGuardando(true);
    setError("");
    try {
      await alGuardar();
      alGuardado();
    } catch (fallo) {
      setError((fallo as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <PanelLateral
      abierto={abierto}
      alCerrar={() => !guardando && alCerrar()}
      titulo={titulo}
      descripcion={descripcion}
      alEnviar={(e) => void enviar(e)}
      acciones={
        <>
          <Button type="button" variant="relGhost" disabled={guardando} onClick={alCerrar}>
            Cancelar
          </Button>
          <Button type="submit" variant="rel" disabled={!completo || guardando}>
            {guardando ? "Guardando…" : "Guardar"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error ? <Aviso titulo="No se guardó">{error}</Aviso> : null}
        {children}
      </div>
    </PanelLateral>
  );
}
