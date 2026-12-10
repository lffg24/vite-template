// Listas de la empresa: la base viene dada; la empresa añade lo suyo.
import { useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { crearValor, editarValor, type ValorCatalogo } from "@/services/estructuraService";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";
import { Campo } from "@/shared/ui/Campo";
import { Desplegable } from "@/shared/ui/Desplegable";
import { Pill } from "@/shared/ui/Pill";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";

import { useValoresCatalogo } from "./comunes";
import { usePuedeGestionarEstructura } from "./permiso";

const CATALOGOS = [
  { codigo: "tipo_centro_trabajo", nombre: "Tipos de centro de trabajo", admitePropios: true },
  { codigo: "tipo_proceso", nombre: "Tipos de proceso", admitePropios: true },
  { codigo: "clase_riesgo", nombre: "Clases de riesgo", admitePropios: false },
];

/**
 * Retirar deja hoy como último día de uso. Nunca antes del inicio de vigencia:
 * el servidor lo rechaza, y puede ir un día por delante del navegador.
 */
function ultimoDia(v: ValorCatalogo): string {
  const d = new Date();
  const dos = (n: number) => String(n).padStart(2, "0");
  const hoy = `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  return hoy > v.vigente_desde ? hoy : v.vigente_desde;
}

const fecha = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" });

function EstadoDeValor({ valor }: { valor: ValorCatalogo }) {
  if (!valor.vigente) return <Pill tono="neutro">Retirado</Pill>;
  if (valor.vigente_hasta) return <Pill tono="atencion">Se usa hasta el {fecha(valor.vigente_hasta)}</Pill>;
  return <Pill tono="exito">En uso</Pill>;
}

export function CatalogosTab() {
  const puede = usePuedeGestionarEstructura();
  const [codigo, setCodigo] = useState(CATALOGOS[0].codigo);
  const catalogo = CATALOGOS.find((c) => c.codigo === codigo)!;
  const { valores, error, recargar } = useValoresCatalogo(codigo, true);
  const [edicion, setEdicion] = useState<{ id: string | null; codigo: string; etiqueta: string } | null>(null);

  const cambiarVigencia = async (v: ValorCatalogo) => {
    try {
      await editarValor(v.id, { vigente_hasta: v.vigente_hasta ? null : ultimoDia(v) });
      recargar();
    } catch (e) {
      toast({ title: "No se pudo cambiar", description: (e as Error).message, variant: "destructive" });
    }
  };

  const columnas: ColumnaTabla<ValorCatalogo>[] = [
    { clave: "etiqueta", titulo: "Nombre", movil: "titular", celda: (v) => <span className="font-bold text-rel-dark">{v.etiqueta}</span> },
    { clave: "origen", titulo: "Origen", celda: (v) => <Pill tono={v.propio ? "marca" : "neutro"}>{v.propio ? "De la empresa" : "Base"}</Pill> },
    { clave: "estado", titulo: "Estado", celda: (v) => <EstadoDeValor valor={v} /> },
    {
      clave: "acciones",
      titulo: "Acciones",
      soloAcciones: true,
      alineacion: "derecha",
      celda: (v) =>
        v.propio ? (
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="relOutline" onClick={() => setEdicion({ id: v.id, codigo: v.codigo, etiqueta: v.etiqueta })}>Editar</Button>
            <Button type="button" variant="relGhost" onClick={() => void cambiarVigencia(v)}>{v.vigente_hasta ? "Reactivar" : "Retirar"}</Button>
          </div>
        ) : (
          <span className="text-xs text-rel-muted">No se modifica</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Desplegable aria-label="Lista" className="sm:w-72" value={codigo} onChange={(e) => setCodigo(e.target.value)}>
          {CATALOGOS.map((c) => (
            <option key={c.codigo} value={c.codigo}>{c.nombre}</option>
          ))}
        </Desplegable>
        {catalogo.admitePropios ? (
          puede ? (
            <Button type="button" variant="rel" onClick={() => setEdicion({ id: null, codigo: "", etiqueta: "" })}>
              <Plus aria-hidden="true" />
              Agregar valor
            </Button>
          ) : null
        ) : (
          <p className="text-sm text-rel-muted">Las define la norma: no se agregan valores.</p>
        )}
      </div>
      <ErrorDeCarga mensaje={error} reintentar={recargar} />
      <TablaDatos filas={valores} columnas={columnas} claveFila={(v) => v.id} etiquetaTabla={catalogo.nombre} etiquetaElemento="valores" vacio="Sin valores." pieSoloSiExcede />

      {edicion ? (
        <PanelEdicion
          abierto
          titulo={edicion.id ? "Editar valor" : "Agregar valor"}
          descripcion={catalogo.nombre}
          alCerrar={() => setEdicion(null)}
          completo={Boolean(edicion.etiqueta.trim() && (edicion.id || edicion.codigo.trim()))}
          alGuardar={() =>
            edicion.id
              ? editarValor(edicion.id, { etiqueta: edicion.etiqueta.trim() })
              : crearValor(codigo, { codigo: edicion.codigo.trim(), etiqueta: edicion.etiqueta.trim() })
          }
          alGuardado={() => {
            setEdicion(null);
            recargar();
            toast({ title: "Valor guardado" });
          }}
        >
          <Campo id="valor-etiqueta" etiqueta="Nombre" obligatorio>
            <Input id="valor-etiqueta" value={edicion.etiqueta} maxLength={200} onChange={(e) => setEdicion({ ...edicion, etiqueta: e.target.value })} />
          </Campo>
          {edicion.id ? null : (
            <Campo id="valor-codigo" etiqueta="Código" obligatorio ayuda="Letras, números o guion bajo. No se cambia después.">
              <Input id="valor-codigo" value={edicion.codigo} maxLength={58} onChange={(e) => setEdicion({ ...edicion, codigo: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, "_") })} />
            </Campo>
          )}
        </PanelEdicion>
      ) : null}
    </div>
  );
}
