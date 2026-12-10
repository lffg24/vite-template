// Lista de una maestra de la plataforma (cargos o áreas) con alta, edición y baja lógica.
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { useListadoCursor } from "@/hooks/useListadoCursor";
import { cambiarEstadoMaestra, guardarMaestra, listarMaestra, type Maestra, type TipoMaestra } from "@/services/estructuraService";
import { BuscadorListado } from "@/shared/ui/BuscadorListado";
import { Campo } from "@/shared/ui/Campo";
import { Seleccion } from "@/shared/ui/Seleccion";
import { DialogoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";
import { Pill } from "@/shared/ui/Pill";
import { CeldaPrincipal, TablaDatos, type ColumnaTabla } from "@/shared/ui/TablaDatos";
import { usePuedeGestionarEstructura } from "./permiso";

const TEXTOS: Record<TipoMaestra, { singular: string; nuevo: string; plural: string; detalle: string; ayuda: string; intro: string; vacio: string }> = {
  cargos: {
    singular: "Cargo",
    nuevo: "Nuevo cargo",
    plural: "cargos",
    detalle: "Nivel",
    ayuda: "Por ejemplo: operativo, profesional, directivo. Es opcional.",
    intro: "Los cargos son los mismos de toda la empresa: aquí se eligen para decir quién está expuesto a un peligro.",
    vacio: "La empresa todavía no tiene cargos.",
  },
  areas: {
    singular: "Área",
    nuevo: "Nueva área",
    plural: "áreas",
    detalle: "Descripción",
    ayuda: "Opcional.",
    intro: "",
    vacio: "La empresa todavía no tiene áreas.",
  },
};

export function MaestraTab({ tipo }: { tipo: TipoMaestra }) {
  const puede = usePuedeGestionarEstructura();
  const t = TEXTOS[tipo];
  const [buscar, setBuscar] = useState("");
  const [soloActivos, setSoloActivos] = useState(true);
  const lista = useListadoCursor<Maestra, number>(
    (cursor) => listarMaestra(tipo, { buscar, activo: soloActivos ? true : null, cursor }),
    `${tipo}|${buscar}|${soloActivos}`,
  );
  const [edicion, setEdicion] = useState<{ id: number | null; nombre: string; detalle: string; area_id: number | null } | null>(null);
  // Las áreas se ofrecen al editar un cargo: así cada cargo queda ligado a su área.
  const [areas, setAreas] = useState<Maestra[]>([]);
  useEffect(() => {
    if (tipo !== "cargos") return;
    void listarMaestra("areas", { activo: true }).then((p) => setAreas(p.items)).catch(() => setAreas([]));
  }, [tipo]);
  const [aCambiar, setACambiar] = useState<Maestra | null>(null);
  const [cambiando, setCambiando] = useState(false);

  const confirmar = async () => {
    if (!aCambiar) return;
    setCambiando(true);
    try {
      await cambiarEstadoMaestra(tipo, aCambiar.id, !aCambiar.activo);
      lista.recargar();
    } catch (e) {
      toast({ title: "No se cambió el estado", description: (e as Error).message, variant: "destructive" });
    } finally {
      setCambiando(false);
      setACambiar(null);
    }
  };

  const editar = (m: Maestra) => setEdicion({ id: m.id, nombre: m.nombre, detalle: m.detalle ?? "", area_id: m.area_id ?? null });

  const columnas: ColumnaTabla<Maestra>[] = [
    { clave: "nombre", titulo: t.singular, movil: "titular", celda: (m) => <CeldaPrincipal titulo={m.nombre} apoyo={tipo === "cargos" ? (areas.find((a) => a.id === m.area_id)?.nombre ?? undefined) : (m.detalle ?? undefined)} alAbrir={() => editar(m)} /> },
    { clave: "estado", titulo: "Estado", celda: (m) => <Pill tono={m.activo ? "exito" : "neutro"}>{m.activo ? "Activo" : "Inactivo"}</Pill> },
    {
      clave: "acciones",
      titulo: "Acciones",
      soloAcciones: true,
      alineacion: "derecha",
      celda: (m) => (
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="relOutline" onClick={() => editar(m)} aria-label={`Editar ${m.nombre}`}>Editar</Button>
          <Button type="button" variant="relGhost" onClick={() => setACambiar(m)} aria-label={`${m.activo ? "Desactivar" : "Activar"} ${m.nombre}`}>
            {m.activo ? "Desactivar" : "Activar"}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {t.intro ? <p className="text-sm text-rel-muted">{t.intro}</p> : <span />}
        {puede ? (
          <Button type="button" variant="rel" onClick={() => setEdicion({ id: null, nombre: "", detalle: "", area_id: null })}>
            <Plus aria-hidden="true" />
            {t.nuevo}
          </Button>
        ) : null}
      </div>
      <ErrorDeCarga mensaje={lista.error} reintentar={lista.recargar} />
      <TablaDatos
        filas={lista.filas}
        columnas={columnas}
        claveFila={(m) => String(m.id)}
        etiquetaTabla={t.singular === "Cargo" ? "Cargos de la empresa" : "Áreas de la empresa"}
        etiquetaElemento={t.plural}
        cargando={lista.cargando}
        vacio={buscar ? "Nada coincide con la búsqueda." : t.vacio}
        control={lista.control}
        cabecera={<BuscadorListado etiqueta={`Buscar ${t.singular.toLowerCase()}`} alBuscar={setBuscar} estado={{ soloActivos, alCambiar: setSoloActivos }} />}
      />

      {edicion ? (
        <PanelEdicion
          abierto
          titulo={edicion.id ? `Editar ${t.singular.toLowerCase()}` : t.nuevo}
          alCerrar={() => setEdicion(null)}
          completo={Boolean(edicion.nombre.trim())}
          alGuardar={() => guardarMaestra(tipo, edicion.id, { nombre: edicion.nombre, detalle: edicion.detalle.trim() || null, area_id: tipo === "cargos" ? edicion.area_id : undefined })}
          alGuardado={() => {
            setEdicion(null);
            lista.recargar();
            toast({ title: `${t.singular} guardado` });
          }}
        >
          <Campo id="maestra-nombre" etiqueta="Nombre" obligatorio>
            <Input id="maestra-nombre" value={edicion.nombre} maxLength={160} onChange={(e) => setEdicion({ ...edicion, nombre: e.target.value })} />
          </Campo>
          {tipo === "cargos" ? (
            <Campo id="maestra-area" etiqueta="Área" ayuda="Opcional. Sirve para saber a qué parte de la empresa pertenece el cargo.">
              <Seleccion
                id="maestra-area"
                opciones={areas.map((a) => ({ valor: String(a.id), etiqueta: a.nombre }))}
                valor={edicion.area_id === null ? "" : String(edicion.area_id)}
                alCambiar={(v) => setEdicion({ ...edicion, area_id: v ? Number(v) : null })}
                placeholder="Sin área"
              />
            </Campo>
          ) : null}
          {/* El nivel de un cargo lo usa Psicosocial: no se pide aquí, pero se conserva tal cual al editar. */}
          {tipo === "cargos" ? null : (
            <Campo id="maestra-detalle" etiqueta={t.detalle} ayuda={t.ayuda}>
              <Input id="maestra-detalle" value={edicion.detalle} maxLength={500} onChange={(e) => setEdicion({ ...edicion, detalle: e.target.value })} />
            </Campo>
          )}
        </PanelEdicion>
      ) : null}

      <DialogoConfirmacion
        abierto={aCambiar !== null}
        alCerrar={() => setACambiar(null)}
        tono={aCambiar?.activo ? "peligro" : "neutro"}
        titulo={`${aCambiar?.activo ? "Desactivar" : "Activar"} ${aCambiar?.nombre ?? ""}`}
        descripcion={aCambiar?.activo ? "No se borra: deja de poder asignarse y lo ya registrado se conserva." : "Volverá a poder asignarse."}
        ocupado={cambiando}
        etiquetaOcupado="Actualizando…"
        alConfirmar={() => void confirmar()}
      />
    </div>
  );
}
