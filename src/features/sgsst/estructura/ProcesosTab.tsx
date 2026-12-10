// Mapa de procesos: se recorre por niveles; al buscar se ven todos.
import { useState } from "react";
import { ChevronRight, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { useListadoCursor } from "@/hooks/useListadoCursor";
import { cambiarEstado, guardarProceso, listarProcesos, type DatosProceso, type Proceso } from "@/services/estructuraService";
import { BuscadorListado } from "@/shared/ui/BuscadorListado";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";
import { Campo } from "@/shared/ui/Campo";
import { Desplegable } from "@/shared/ui/Desplegable";
import { DialogoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import { Pill } from "@/shared/ui/Pill";
import { CeldaPrincipal, TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";

import { OpcionesDeValor, useValoresCatalogo } from "./comunes";
import { usePuedeGestionarEstructura } from "./permiso";

export function ProcesosTab() {
  const puede = usePuedeGestionarEstructura();
  const [buscar, setBuscar] = useState("");
  const [soloActivos, setSoloActivos] = useState(true);
  const [camino, setCamino] = useState<Proceso[]>([]);
  const padre = camino.at(-1) ?? null;
  const lista = useListadoCursor<Proceso>(
    (cursor) => listarProcesos({ buscar, activo: soloActivos ? true : null, cursor, padre_id: padre?.id ?? null }),
    `${buscar}|${soloActivos}|${padre?.id ?? ""}`,
  );
  const tipos = useValoresCatalogo("tipo_proceso", true);
  const [edicion, setEdicion] = useState<{ id: string | null; datos: DatosProceso } | null>(null);
  const [aCambiar, setACambiar] = useState<Proceso | null>(null);
  const [cambiando, setCambiando] = useState(false);

  const nuevo = () => setEdicion({ id: null, datos: { codigo: "", nombre: "", tipo_valor_id: "", padre_id: padre?.id ?? null } });
  const editar = (p: Proceso) =>
    setEdicion({ id: p.id, datos: { codigo: p.codigo, nombre: p.nombre, tipo_valor_id: p.tipo_valor_id, padre_id: p.padre_id } });
  const poner = (cambios: Partial<DatosProceso>) => setEdicion((e) => (e ? { ...e, datos: { ...e.datos, ...cambios } } : e));

  const confirmar = async () => {
    if (!aCambiar) return;
    setCambiando(true);
    try {
      await cambiarEstado("procesos", aCambiar.id, !aCambiar.activo);
      lista.recargar();
    } catch (e) {
      toast({ title: "No se cambió el estado", description: (e as Error).message, variant: "destructive" });
    } finally {
      setCambiando(false);
      setACambiar(null);
    }
  };

  const columnas: ColumnaTabla<Proceso>[] = [
    { clave: "nombre", titulo: "Proceso", movil: "titular", celda: (p) => <CeldaPrincipal titulo={p.nombre} apoyo={p.codigo} alAbrir={() => editar(p)} /> },
    { clave: "tipo", titulo: "Tipo", celda: (p) => p.tipo_etiqueta },
    {
      clave: "subprocesos",
      titulo: "Subprocesos",
      celda: (p) => (
        <Button type="button" variant="relGhost" onClick={() => { setCamino((c) => [...c, p]); setBuscar(""); }} aria-label={`Ver subprocesos de ${p.nombre}`}>
          {p.subprocesos ?? 0}
          <ChevronRight aria-hidden="true" />
        </Button>
      ),
    },
    { clave: "estado", titulo: "Estado", celda: (p) => <Pill tono={p.activo ? "exito" : "neutro"}>{p.activo ? "Activo" : "Inactivo"}</Pill> },
    {
      clave: "acciones",
      titulo: "Acciones",
      soloAcciones: true,
      alineacion: "derecha",
      celda: (p) => (
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="relOutline" onClick={() => editar(p)}>Editar</Button>
          <Button type="button" variant="relGhost" onClick={() => setACambiar(p)}>{p.activo ? "Desactivar" : "Activar"}</Button>
        </div>
      ),
    },
  ];

  const datos = edicion?.datos;
  const completo = Boolean(datos?.codigo.trim() && datos.nombre.trim() && datos.tipo_valor_id);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-rel-muted">El mapa de procesos de la empresa, con sus subprocesos.</p>
        {puede ? (
          <Button type="button" variant="rel" onClick={nuevo}>
            <Plus aria-hidden="true" />
            {padre ? "Nuevo subproceso" : "Nuevo proceso"}
          </Button>
        ) : null}
      </div>
      {camino.length ? (
        <nav aria-label="Nivel del mapa de procesos" className="flex flex-wrap items-center gap-1">
          <Button type="button" variant="relGhost" onClick={() => setCamino([])}>Todos los procesos</Button>
          {camino.map((p, i) => (
            <span key={p.id} className="flex items-center gap-1">
              <ChevronRight aria-hidden="true" className="size-4 text-rel-muted" />
              <Button type="button" variant="relGhost" aria-current={i === camino.length - 1 ? "page" : undefined} onClick={() => setCamino(camino.slice(0, i + 1))}>
                {p.nombre}
              </Button>
            </span>
          ))}
        </nav>
      ) : null}
      <ErrorDeCarga mensaje={lista.error || tipos.error} reintentar={() => { lista.recargar(); tipos.recargar(); }} />
      <TablaDatos
        filas={lista.filas}
        columnas={columnas}
        claveFila={(p) => p.id}
        etiquetaTabla="Procesos"
        etiquetaElemento="procesos"
        cargando={lista.cargando}
        vacio={padre ? "Este proceso no tiene subprocesos." : "No hay procesos para este filtro."}
        control={lista.control}
        cabecera={<BuscadorListado etiqueta="Buscar proceso" alBuscar={setBuscar} estado={{ soloActivos, alCambiar: setSoloActivos }} />}
      />

      {edicion && datos ? (
        <PanelEdicion
          abierto
          titulo={edicion.id ? "Editar proceso" : "Nuevo proceso"}
          descripcion={!edicion.id && padre ? `Dependerá de ${padre.nombre}.` : undefined}
          alCerrar={() => setEdicion(null)}
          completo={completo}
          alGuardar={() => guardarProceso(edicion.id, datos)}
          alGuardado={() => {
            setEdicion(null);
            lista.recargar();
            toast({ title: "Proceso guardado" });
          }}
        >
          <Campo id="proceso-codigo" etiqueta="Código" obligatorio ayuda={edicion.id ? "El código no se cambia." : "Corto y único; puede aparecer en el código de los documentos."}>
            <Input id="proceso-codigo" value={datos.codigo} maxLength={40} disabled={Boolean(edicion.id)} onChange={(e) => poner({ codigo: e.target.value.toUpperCase() })} />
          </Campo>
          <Campo id="proceso-nombre" etiqueta="Nombre" obligatorio>
            <Input id="proceso-nombre" value={datos.nombre} maxLength={160} onChange={(e) => poner({ nombre: e.target.value })} />
          </Campo>
          <Campo id="proceso-tipo" etiqueta="Tipo" obligatorio>
            <Desplegable id="proceso-tipo" value={datos.tipo_valor_id} onChange={(e) => poner({ tipo_valor_id: e.target.value })}>
              <OpcionesDeValor valores={tipos.valores} actual={datos.tipo_valor_id} />
            </Desplegable>
          </Campo>
        </PanelEdicion>
      ) : null}

      <DialogoConfirmacion
        abierto={aCambiar !== null}
        alCerrar={() => setACambiar(null)}
        tono={aCambiar?.activo ? "peligro" : "neutro"}
        titulo={`${aCambiar?.activo ? "Desactivar" : "Activar"} ${aCambiar?.nombre ?? ""}`}
        descripcion={aCambiar?.activo ? "No se borra: deja de poder asignarse y su historial se conserva." : "Volverá a poder asignarse."}
        ocupado={cambiando}
        etiquetaOcupado="Actualizando…"
        alConfirmar={() => void confirmar()}
      />
    </div>
  );
}
