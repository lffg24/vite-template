// Áreas de la empresa: se crean aquí y se ubican en un centro y un proceso.
import { useEffect, useState } from "react";

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { useListadoCursor } from "@/hooks/useListadoCursor";
import { guardarMaestra, listarAreas, listarCentros, listarProcesos, ubicarArea, type AreaUbicada } from "@/services/estructuraService";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";
import { Campo } from "@/shared/ui/Campo";
import { Desplegable } from "@/shared/ui/Desplegable";
import { Pill } from "@/shared/ui/Pill";
import { TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import { usePuedeGestionarEstructura } from "./permiso";

type Opcion = { id: string; texto: string };

const sinUbicar = <span className="text-rel-muted">Sin ubicar</span>;

export function AreasTab() {
  const puede = usePuedeGestionarEstructura();
  const lista = useListadoCursor<AreaUbicada, number>((cursor) => listarAreas(cursor), "areas");
  const [edicion, setEdicion] = useState<{ area: AreaUbicada; centro: string; proceso: string } | null>(null);
  const [destinos, setDestinos] = useState<{ centros: Opcion[]; procesos: Opcion[]; hayMas: boolean; error: string }>({
    centros: [], procesos: [], hayMas: false, error: "",
  });
  const [nueva, setNueva] = useState<{ nombre: string; detalle: string } | null>(null);
  const abierto = edicion !== null;

  useEffect(() => {
    if (!abierto) return;
    let vigente = true;
    // Con `buscar` vacío los procesos llegan por nivel: se pide el primero.
    Promise.all([listarCentros({ activo: true }), listarProcesos({ activo: true })])
      .then(([c, p]) => {
        if (!vigente) return;
        const opcion = (x: { id: string; codigo: string; nombre: string }) => ({ id: x.id, texto: `${x.codigo} · ${x.nombre}` });
        setDestinos({
          centros: c.items.map(opcion),
          procesos: p.items.map(opcion),
          hayMas: Boolean(c.siguiente_cursor || p.siguiente_cursor),
          error: "",
        });
      })
      .catch((e: Error) => vigente && setDestinos({ centros: [], procesos: [], hayMas: false, error: e.message }));
    return () => {
      vigente = false;
    };
  }, [abierto]);

  /** La ubicación actual siempre se ofrece, aunque no esté en la primera página. */
  const conActual = (opciones: Opcion[], id: string | null, texto: string | null) =>
    id && !opciones.some((o) => o.id === id) ? [{ id, texto: texto ?? "Actual" }, ...opciones] : opciones;

  const abrir = (area: AreaUbicada) => setEdicion({ area, centro: area.centro_trabajo_id ?? "", proceso: area.proceso_id ?? "" });

  const columnas: ColumnaTabla<AreaUbicada>[] = [
    { clave: "nombre", titulo: "Área", movil: "titular", celda: (a) => <span className="font-bold text-rel-dark">{a.nombre}</span> },
    { clave: "centro", titulo: "Centro de trabajo", celda: (a) => a.centro_trabajo ?? sinUbicar },
    { clave: "proceso", titulo: "Proceso", celda: (a) => a.proceso ?? sinUbicar },
    { clave: "estado", titulo: "Estado", celda: (a) => <Pill tono={a.activo ? "exito" : "neutro"}>{a.activo ? "Activa" : "Inactiva"}</Pill> },
    {
      clave: "acciones",
      titulo: "Acciones",
      soloAcciones: true,
      alineacion: "derecha",
      celda: (a) => <Button type="button" variant="relOutline" onClick={() => abrir(a)} aria-label={`Ubicar ${a.nombre}`}>Ubicar</Button>,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-rel-muted">Las áreas son las mismas de toda la empresa. Aquí se indica en qué centro y proceso está cada una.</p>
        {puede ? (
          <Button type="button" variant="rel" onClick={() => setNueva({ nombre: "", detalle: "" })}>
            <Plus aria-hidden="true" />
            Nueva área
          </Button>
        ) : null}
      </div>
      <ErrorDeCarga mensaje={lista.error} reintentar={lista.recargar} />
      <TablaDatos
        filas={lista.filas}
        columnas={columnas}
        claveFila={(a) => String(a.area_id)}
        etiquetaTabla="Áreas de la empresa"
        etiquetaElemento="áreas"
        cargando={lista.cargando}
        vacio="La empresa todavía no tiene áreas."
        control={lista.control}
      />

      {nueva ? (
        <PanelEdicion
          abierto
          titulo="Nueva área"
          alCerrar={() => setNueva(null)}
          completo={Boolean(nueva.nombre.trim())}
          alGuardar={() => guardarMaestra("areas", null, { nombre: nueva.nombre, detalle: nueva.detalle.trim() || null })}
          alGuardado={() => {
            setNueva(null);
            lista.recargar();
            toast({ title: "Área creada", description: "Ahora puedes ubicarla en un centro y un proceso." });
          }}
        >
          <Campo id="area-nombre" etiqueta="Nombre" obligatorio>
            <Input id="area-nombre" value={nueva.nombre} maxLength={160} onChange={(e) => setNueva({ ...nueva, nombre: e.target.value })} />
          </Campo>
          <Campo id="area-descripcion" etiqueta="Descripción" ayuda="Opcional.">
            <Input id="area-descripcion" value={nueva.detalle} maxLength={500} onChange={(e) => setNueva({ ...nueva, detalle: e.target.value })} />
          </Campo>
        </PanelEdicion>
      ) : null}

      {edicion ? (
        <PanelEdicion
          abierto
          titulo={`Ubicar ${edicion.area.nombre}`}
          alCerrar={() => setEdicion(null)}
          completo
          alGuardar={() =>
            ubicarArea(edicion.area.area_id, {
              centro_trabajo_id: edicion.centro || null,
              proceso_id: edicion.proceso || null,
            })
          }
          alGuardado={() => {
            setEdicion(null);
            lista.recargar();
            toast({ title: "Ubicación guardada" });
          }}
        >
          {destinos.error ? <ErrorDeCarga mensaje={destinos.error} reintentar={() => setEdicion({ ...edicion })} /> : null}
          <Campo id="area-centro" etiqueta="Centro de trabajo">
            <Desplegable id="area-centro" value={edicion.centro} onChange={(e) => setEdicion({ ...edicion, centro: e.target.value })}>
              <option value="">Sin ubicar</option>
              {conActual(destinos.centros, edicion.area.centro_trabajo_id, edicion.area.centro_trabajo).map((o) => (
                <option key={o.id} value={o.id}>{o.texto}</option>
              ))}
            </Desplegable>
          </Campo>
          <Campo id="area-proceso" etiqueta="Proceso">
            <Desplegable id="area-proceso" value={edicion.proceso} onChange={(e) => setEdicion({ ...edicion, proceso: e.target.value })}>
              <option value="">Sin ubicar</option>
              {conActual(destinos.procesos, edicion.area.proceso_id, edicion.area.proceso).map((o) => (
                <option key={o.id} value={o.id}>{o.texto}</option>
              ))}
            </Desplegable>
          </Campo>
          {destinos.hayMas ? <p className="text-xs text-rel-muted">Se muestran los primeros 25 de cada lista.</p> : null}
        </PanelEdicion>
      ) : null}
    </div>
  );
}
