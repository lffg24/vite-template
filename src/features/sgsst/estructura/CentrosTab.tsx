// Centros de trabajo: dónde se trabaja y con qué clase de riesgo.
import { useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { useListadoCursor } from "@/hooks/useListadoCursor";
import { cambiarEstado, guardarCentro, listarCentros, type Centro, type DatosCentro } from "@/services/estructuraService";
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

const VACIO: DatosCentro = { codigo: "", nombre: "", tipo_valor_id: "", clase_riesgo_valor_id: "", municipio_id: null, direccion: null };

export function CentrosTab() {
  const puede = usePuedeGestionarEstructura();
  const [buscar, setBuscar] = useState("");
  const [soloActivos, setSoloActivos] = useState(true);
  const lista = useListadoCursor<Centro>(
    (cursor) => listarCentros({ buscar, activo: soloActivos ? true : null, cursor }),
    `${buscar}|${soloActivos}`,
  );
  const tipos = useValoresCatalogo("tipo_centro_trabajo", true);
  const riesgos = useValoresCatalogo("clase_riesgo", true);
  const [edicion, setEdicion] = useState<{ id: string | null; datos: DatosCentro } | null>(null);
  const [aCambiar, setACambiar] = useState<Centro | null>(null);
  const [cambiando, setCambiando] = useState(false);

  const editar = (c: Centro) =>
    setEdicion({
      id: c.id,
      datos: {
        codigo: c.codigo,
        nombre: c.nombre,
        tipo_valor_id: c.tipo_valor_id,
        clase_riesgo_valor_id: c.clase_riesgo_valor_id,
        municipio_id: c.municipio_id,
        direccion: c.direccion,
      },
    });
  const poner = (cambios: Partial<DatosCentro>) => setEdicion((e) => (e ? { ...e, datos: { ...e.datos, ...cambios } } : e));

  const confirmar = async () => {
    if (!aCambiar) return;
    setCambiando(true);
    try {
      await cambiarEstado("centros", aCambiar.id, !aCambiar.activo);
      lista.recargar();
    } catch (e) {
      toast({ title: "No se cambió el estado", description: (e as Error).message, variant: "destructive" });
    } finally {
      setCambiando(false);
      setACambiar(null);
    }
  };

  const columnas: ColumnaTabla<Centro>[] = [
    { clave: "nombre", titulo: "Centro de trabajo", movil: "titular", celda: (c) => <CeldaPrincipal titulo={c.nombre} apoyo={c.codigo} alAbrir={() => editar(c)} /> },
    { clave: "tipo", titulo: "Tipo", celda: (c) => c.tipo_etiqueta },
    { clave: "riesgo", titulo: "Clase de riesgo", celda: (c) => c.clase_riesgo_etiqueta },
    { clave: "estado", titulo: "Estado", celda: (c) => <Pill tono={c.activo ? "exito" : "neutro"}>{c.activo ? "Activo" : "Inactivo"}</Pill> },
    {
      clave: "acciones",
      titulo: "Acciones",
      soloAcciones: true,
      alineacion: "derecha",
      celda: (c) => (
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="relOutline" onClick={() => editar(c)}>Editar</Button>
          <Button type="button" variant="relGhost" onClick={() => setACambiar(c)}>{c.activo ? "Desactivar" : "Activar"}</Button>
        </div>
      ),
    },
  ];

  const datos = edicion?.datos ?? VACIO;
  const completo = Boolean(datos.codigo.trim() && datos.nombre.trim() && datos.tipo_valor_id && datos.clase_riesgo_valor_id);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-rel-muted">Sedes, plantas u obras donde trabaja la gente, con su clase de riesgo.</p>
        {puede ? (
          <Button type="button" variant="rel" onClick={() => setEdicion({ id: null, datos: VACIO })}>
            <Plus aria-hidden="true" />
            Nuevo centro
          </Button>
        ) : null}
      </div>
      <ErrorDeCarga mensaje={lista.error || tipos.error || riesgos.error} reintentar={() => { lista.recargar(); tipos.recargar(); riesgos.recargar(); }} />
      <TablaDatos
        filas={lista.filas}
        columnas={columnas}
        claveFila={(c) => c.id}
        etiquetaTabla="Centros de trabajo"
        etiquetaElemento="centros"
        cargando={lista.cargando}
        vacio="No hay centros de trabajo para este filtro."
        control={lista.control}
        cabecera={<BuscadorListado etiqueta="Buscar centro" alBuscar={setBuscar} estado={{ soloActivos, alCambiar: setSoloActivos }} />}
      />

      {edicion ? (
        <PanelEdicion
          abierto
          titulo={edicion.id ? "Editar centro de trabajo" : "Nuevo centro de trabajo"}
          alCerrar={() => setEdicion(null)}
          completo={completo}
          alGuardar={() => guardarCentro(edicion.id, { ...datos, direccion: datos.direccion?.trim() || null })}
          alGuardado={() => {
            setEdicion(null);
            lista.recargar();
            toast({ title: "Centro guardado" });
          }}
        >
          <Campo id="centro-codigo" etiqueta="Código" obligatorio ayuda={edicion.id ? "El código no se cambia." : "Corto y único, por ejemplo PL01."}>
            <Input id="centro-codigo" value={datos.codigo} maxLength={40} disabled={Boolean(edicion.id)} onChange={(e) => poner({ codigo: e.target.value.toUpperCase() })} />
          </Campo>
          <Campo id="centro-nombre" etiqueta="Nombre" obligatorio>
            <Input id="centro-nombre" value={datos.nombre} maxLength={160} onChange={(e) => poner({ nombre: e.target.value })} />
          </Campo>
          <Campo id="centro-tipo" etiqueta="Tipo" obligatorio>
            <Desplegable id="centro-tipo" value={datos.tipo_valor_id} onChange={(e) => poner({ tipo_valor_id: e.target.value })}>
              <OpcionesDeValor valores={tipos.valores} actual={datos.tipo_valor_id} />
            </Desplegable>
          </Campo>
          <Campo id="centro-riesgo" etiqueta="Clase de riesgo" obligatorio>
            <Desplegable id="centro-riesgo" value={datos.clase_riesgo_valor_id} onChange={(e) => poner({ clase_riesgo_valor_id: e.target.value })}>
              <OpcionesDeValor valores={riesgos.valores} actual={datos.clase_riesgo_valor_id} />
            </Desplegable>
          </Campo>
          <Campo id="centro-direccion" etiqueta="Dirección">
            <Input id="centro-direccion" value={datos.direccion ?? ""} maxLength={200} onChange={(e) => poner({ direccion: e.target.value })} />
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
