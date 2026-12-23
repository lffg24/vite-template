// El bloque de subtareas de un issue: avance, creación rápida, tabla por tandas
// y menú «⋯». Los datos los trae `useSubtareas`.

import { useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BarraProgreso } from "@/shared/ui/Progreso";
import { Aviso } from "@/shared/ui/Aviso";
import { CreacionRapida } from "@/shared/ui/CreacionRapida";
import { MenuOpciones } from "@/shared/ui/MenuOpciones";
import type { useSubtareas } from "../hooks/useSubtareas";
import type { IssueGestion } from "../types";
import { TablaSubtareas } from "./TablaSubtareas";

export function SubtareasIssue({
  subtareas,
  nombres,
  tipos,
  alAbrir,
  alCrearRapida,
  alCrearCompleta,
}: {
  subtareas: ReturnType<typeof useSubtareas>;
  nombres: ReadonlyMap<number, string>;
  /** Tipos de subtarea que admite este issue. */
  tipos: ReadonlyArray<{ valor: string; etiqueta: string }>;
  alAbrir: (issue: IssueGestion) => void;
  /** Si no se da, el tipo no admite subtareas. */
  alCrearRapida?: (datos: { titulo: string; descripcion: string; opcion: string }) => Promise<void>;
  alCrearCompleta?: () => void;
}) {
  const [creando, setCreando] = useState(false);
  const { items, total, cerradas, cargando, error, ocultarCerradas, hayMas } = subtareas;
  const visibles = ocultarCerradas ? total - cerradas : total;
  const avance = total ? Math.round((cerradas / total) * 100) : 0;

  return (
    <section aria-label="Subtareas" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-rel-heading text-base font-bold text-rel-dark">
          Subtareas <span className="text-sm font-normal text-rel-muted">({total})</span>
        </h3>
        <div className="flex items-center gap-2">
          {alCrearRapida && !creando ? (
            <Button type="button" variant="relOutline" onClick={() => setCreando(true)}>
              <Plus aria-hidden="true" />Nueva subtarea
            </Button>
          ) : null}
          <MenuOpciones
            etiqueta="Opciones de subtareas"
            filtros={[{ id: "ocultar", texto: "Ocultar finalizadas", marcado: ocultarCerradas, alCambiar: subtareas.cambiarOcultar }]}
            acciones={alCrearCompleta ? [{ id: "completa", texto: "Crear con todos los campos", alElegir: alCrearCompleta }] : []}
          />
        </div>
      </div>

      {total > 0 ? (
        <div className="space-y-1">
          <BarraProgreso valor={cerradas / total} etiqueta="Avance de las subtareas" tamano="sm" />
          <p className="text-xs text-rel-muted">{cerradas} de {total} finalizadas ({avance} %)</p>
        </div>
      ) : null}

      {creando && alCrearRapida ? (
        <CreacionRapida etiqueta="subtarea" opciones={tipos} alCrear={alCrearRapida} alCerrar={() => setCreando(false)} />
      ) : null}

      {error ? (
        <Aviso titulo="No pudimos cargar las subtareas" acciones={<Button type="button" size="sm" variant="relOutline" onClick={subtareas.reintentar}>Reintentar</Button>}>{error}</Aviso>
      ) : null}

      {items.length > 0 ? (
        <TablaSubtareas subtareas={items} nombres={nombres} alAbrir={alAbrir} />
      ) : cargando ? (
        <p role="status" className="text-sm text-rel-muted">Cargando subtareas…</p>
      ) : !error ? (
        <p className="rounded-rel-card border border-dashed border-rel-border p-4 text-sm text-rel-muted">
          {total > 0 ? "Todas las subtareas están finalizadas y ocultas." : "Este issue todavía no tiene subtareas."}
        </p>
      ) : null}

      {hayMas ? (
        <Button type="button" variant="relOutline" className="w-full" disabled={cargando} onClick={subtareas.cargarMas}>
          {cargando ? "Cargando…" : `Cargar más (${Math.max(visibles - items.length, 0)} restantes)`}
        </Button>
      ) : null}
    </section>
  );
}
