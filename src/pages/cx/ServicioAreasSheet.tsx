import { useEffect, useState } from "react";
import { EsqueletoTexto, ZonaCargando } from "@/shared/ui/Esqueleto";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { guardarAreasServicioCx, obtenerAreasServicioCx } from "@/services/cxAreasService";
import type { ServicioAreasCx } from "@/types/cxAreas";
import type { ServicioCx } from "@/types/cxContextos";
import CamposAreasServicioCx, { type AsignacionAreasCx } from "./CamposAreasServicioCx";

export default function ServicioAreasSheet({ servicio, cerrar }: { servicio: ServicioCx | null; cerrar: () => void }) {
  const { toast } = useToast();
  const [actual, setActual] = useState<ServicioAreasCx | null>(null);
  const [valor, setValor] = useState<AsignacionAreasCx>({ principal_area_id: null, colaboradora_area_ids: [] });
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [altaAbierta, setAltaAbierta] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    setActual(null); setAltaAbierta(false);
    if (!servicio) return;
    let vigente = true;
    setCargando(true); setError("");
    obtenerAreasServicioCx(servicio.id).then(resultado => {
      if (!vigente) return;
      setActual(resultado);
      setValor({ principal_area_id: resultado.principal_area_id, colaboradora_area_ids: resultado.colaboradora_area_ids });
    }).catch((e: Error) => { if (vigente) setError(e.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [servicio, revision]);
  async function guardar() {
    if (!servicio || !actual || altaAbierta || guardando) return;
    setGuardando(true); setError("");
    try {
      await guardarAreasServicioCx(servicio.id, valor);
      toast({ title: "Responsabilidad guardada" }); cerrar();
    } catch (e) { setError((e as Error).message); }
    finally { setGuardando(false); }
  }
  return <Sheet open={servicio !== null} onOpenChange={v => { if (!v && !guardando && !altaAbierta) cerrar(); }}>
    <SheetContent className="rel-scope w-full overflow-y-auto bg-rel-surface font-rel-body sm:max-w-lg">
      <SheetHeader><SheetTitle>Áreas de {servicio?.nombre}</SheetTitle><SheetDescription>Asigna un área responsable y las colaboradoras. Los cambios conservan el historial.</SheetDescription></SheetHeader>
      <div className="mt-6 space-y-5">
        {cargando ? <ZonaCargando cargando etiqueta="Cargando responsabilidad" esqueleto={<EsqueletoTexto lineas={3} />}><span /></ZonaCargando> : null}
        {error ? <div role="alert" className="text-sm text-rel-danger">{error}<Button type="button" variant="relOutline" size="sm" className="ml-2" disabled={guardando} onClick={() => setRevision(n => n + 1)}>Reintentar</Button></div> : null}
        {!cargando && actual ? <>
          <CamposAreasServicioCx key={servicio?.id} valor={valor} alCambiar={setValor} deshabilitado={guardando} alOcuparse={setAltaAbierta}
            iniciales={actual.items.map(a => ({ id: a.area_id, nombre: a.nombre, activo: true, descripcion: null }))} />
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="relOutline" disabled={guardando || altaAbierta} onClick={cerrar}>Cancelar</Button>
            <Button type="button" variant="rel" disabled={guardando || altaAbierta || valor.colaboradora_area_ids.length + Number(valor.principal_area_id !== null) > 50} onClick={() => void guardar()}>{guardando ? "Guardando…" : "Guardar áreas"}</Button>
          </div>
        </> : null}
      </div>
    </SheetContent>
  </Sheet>;
}
