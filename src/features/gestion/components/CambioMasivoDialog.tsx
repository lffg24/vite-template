import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { DatePicker } from "@/shared/ui/DatePicker";
import { Desplegable } from "@/shared/ui/Desplegable";
import { Pill } from "@/shared/ui/Pill";
import { cambiarIssuesEnLoteGestion, type AmbitoGestion } from "@/features/gestion/api";
import type { CambiosEnLote, MiembroGestion, PeticionLote, RespuestaLote } from "@/features/gestion/types";

const SIN_CAMBIO = "";
const NADIE = "nadie";

/**
 * Cambio en lote en dos pasos: elegir y revisar, después aplicar. La revisión es
 * del servidor y no escribe; dice qué issue no se puede cambiar y por qué.
 */
export function CambioMasivoDialog({ abierto, alCerrar, alAplicar, ids, espacioId, proyectoId, ambito, estados, miembros }: {
  abierto: boolean;
  alCerrar: () => void;
  alAplicar: () => void;
  ids: string[];
  espacioId: string;
  proyectoId: string;
  ambito: AmbitoGestion;
  estados: { codigo: string; nombre: string }[];
  miembros: MiembroGestion[];
}) {
  const [estado, setEstado] = useState(SIN_CAMBIO);
  const [responsable, setResponsable] = useState(SIN_CAMBIO);
  const [prioridad, setPrioridad] = useState(SIN_CAMBIO);
  const [vence, setVence] = useState("");
  const [comentario, setComentario] = useState("");
  const [revision, setRevision] = useState<RespuestaLote | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hayCambios = Boolean(estado || responsable || prioridad || vence);

  function peticion(simular: boolean): PeticionLote {
    const cambios: CambiosEnLote = {
      ...(responsable ? { asignado_a: responsable === NADIE ? null : Number(responsable) } : {}),
      ...(prioridad ? { prioridad } : {}),
      ...(vence ? { fecha_vencimiento: vence } : {}),
    };
    return {
      ids, cambios, simular,
      ...(estado ? { estado_destino: estado } : {}),
      ...(estado && comentario.trim() ? { comentario: comentario.trim() } : {}),
    };
  }

  function cerrar() {
    const aplicado = revision?.simulado === false;
    setEstado(""); setResponsable(""); setPrioridad(""); setVence(""); setComentario("");
    setRevision(null); setError(null);
    if (aplicado) alAplicar(); else alCerrar();
  }

  async function enviar(simular: boolean) {
    setOcupado(true);
    setError(null);
    try {
      setRevision(await cambiarIssuesEnLoteGestion(espacioId, proyectoId, peticion(simular), ambito));
    } catch (e) {
      setError(isAxiosError(e) && typeof e.response?.data?.detail === "string" ? e.response.data.detail : "No pudimos hacer el cambio. Inténtalo de nuevo.");
    } finally {
      setOcupado(false);
    }
  }

  function revisar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    void enviar(true);
  }

  const problemas = revision?.resultados.filter((r) => r.estado === "ERROR") ?? [];

  return (
    <Dialog open={abierto} onOpenChange={(valor) => { if (!valor && !ocupado) cerrar(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Cambiar {ids.length} {ids.length === 1 ? "issue" : "issues"}</DialogTitle>
          <DialogDescription>Solo cambia lo que elijas. Primero verás qué va a pasar.</DialogDescription>
        </DialogHeader>
        {error ? <Aviso titulo="No se pudo hacer el cambio">{error}</Aviso> : null}

        {revision ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2" role="status">
              <Pill tono="exito">{revision.simulado ? "Cambiarán" : "Cambiados"}: {revision.cambian}</Pill>
              <Pill tono="neutro">Ya estaban así: {revision.sin_cambios}</Pill>
              {revision.con_error ? <Pill tono="atencion">No se pueden: {revision.con_error}</Pill> : null}
            </div>
            {problemas.map((p) => (
              <Caja key={p.id} papel="fila" como="div">
                <p className="font-semibold text-rel-dark">{p.clave ?? "Issue"} {p.titulo}</p>
                <p className="text-sm text-rel-muted">{p.motivo}</p>
              </Caja>
            ))}
            <DialogFooter>
              {revision.simulado ? <>
                <Button type="button" variant="relOutline" disabled={ocupado} onClick={() => setRevision(null)}>Volver</Button>
                <Button type="button" variant="rel" disabled={ocupado || revision.cambian === 0} onClick={() => void enviar(false)}>
                  {ocupado ? "Aplicando…" : `Aplicar a ${revision.cambian}`}
                </Button>
              </> : <Button type="button" variant="rel" onClick={cerrar}>Listo</Button>}
            </DialogFooter>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={revisar}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="lote-estado">Mover a estado</Label>
                <Desplegable id="lote-estado" value={estado} onChange={(e) => setEstado(e.target.value)}>
                  <option value={SIN_CAMBIO}>No cambiar</option>
                  {estados.map((e) => <option key={e.codigo} value={e.codigo}>{e.nombre}</option>)}
                </Desplegable>
              </div>
              <div className="space-y-2">
                <Label htmlFor="lote-responsable">Persona asignada</Label>
                <Desplegable id="lote-responsable" value={responsable} onChange={(e) => setResponsable(e.target.value)}>
                  <option value={SIN_CAMBIO}>No cambiar</option>
                  <option value={NADIE}>Dejar sin asignar</option>
                  {miembros.filter((m) => m.rol !== "OBSERVADOR").map((m) => <option key={m.usuario_id} value={m.usuario_id}>{m.nombre}</option>)}
                </Desplegable>
              </div>
              <div className="space-y-2">
                <Label htmlFor="lote-prioridad">Prioridad</Label>
                <Desplegable id="lote-prioridad" value={prioridad} onChange={(e) => setPrioridad(e.target.value)}>
                  <option value={SIN_CAMBIO}>No cambiar</option>
                  <option value="CRITICA">Crítica</option>
                  <option value="ALTA">Alta</option>
                  <option value="MEDIA">Media</option>
                  <option value="BAJA">Baja</option>
                </Desplegable>
              </div>
              <DatePicker id="lote-vence" label="Fecha de vencimiento" value={vence} onChange={setVence} />
            </div>
            {estado ? (
              <div className="space-y-2">
                <Label htmlFor="lote-comentario">Comentario del cambio de estado (si el flujo lo pide)</Label>
                <Textarea id="lote-comentario" value={comentario} maxLength={4000} onChange={(e) => setComentario(e.target.value)} />
              </div>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="relOutline" onClick={cerrar}>Cancelar</Button>
              <Button type="submit" variant="rel" disabled={ocupado || !hayCambios}>{ocupado ? "Revisando…" : "Revisar cambios"}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
