import { useEffect, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { Trash2, UserPlus, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { Desplegable } from "@/shared/ui/Desplegable";
import { DialogoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import { Pill } from "@/shared/ui/Pill";
import {
  cambiarRolInvitadoGestion, compartirProyectoGestion, listarMiembrosGestion, retirarInvitadoGestion,
} from "@/features/gestion/api";
import type { MiembroGestion, RolCompartidoGestion } from "@/features/gestion/types";

const ROLES: { valor: RolCompartidoGestion; texto: string }[] = [
  { valor: "MIEMBRO", texto: "Miembro: crea y edita" },
  { valor: "OBSERVADOR", texto: "Observador: solo lee" },
];

function mensajeError(error: unknown) {
  if (isAxiosError(error) && typeof error.response?.data?.detail === "string") return error.response.data.detail;
  return "No pudimos actualizar el acceso. Inténtalo de nuevo.";
}

/**
 * Compartir un proyecto personal. Se invita por correo exacto: aquí no hay
 * buscador porque las personas pueden ser de cualquier empresa.
 */
export function CompartirProyectoDialog({ abierto, alCambiar, espacioId, proyectoId, alActualizar }: {
  abierto: boolean;
  alCambiar: (abierto: boolean) => void;
  espacioId: string;
  proyectoId: string;
  /** El equipo cambió: quien usa el diálogo recarga sus responsables. */
  alActualizar: (miembros: MiembroGestion[]) => void;
}) {
  const [miembros, setMiembros] = useState<MiembroGestion[]>([]);
  const [correo, setCorreo] = useState("");
  const [rol, setRol] = useState<RolCompartidoGestion>("MIEMBRO");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [porRetirar, setPorRetirar] = useState<MiembroGestion | null>(null);

  useEffect(() => {
    if (!abierto) return;
    const controller = new AbortController();
    setError(null);
    listarMiembrosGestion(espacioId, proyectoId, controller.signal, 0, "personal")
      .then((pagina) => setMiembros(pagina.items))
      .catch((e: unknown) => { if (!controller.signal.aborted) setError(mensajeError(e)); });
    return () => controller.abort();
  }, [abierto, espacioId, proyectoId]);

  function aplicar(siguientes: MiembroGestion[]) {
    setMiembros(siguientes);
    alActualizar(siguientes);
  }

  async function intentar(accion: () => Promise<void>) {
    setOcupado(true);
    setError(null);
    try { await accion(); }
    catch (e) { setError(mensajeError(e)); }
    finally { setOcupado(false); }
  }

  function compartir(evento: FormEvent<HTMLElement>) {
    evento.preventDefault();
    void intentar(async () => {
      const nuevo = await compartirProyectoGestion(espacioId, proyectoId, correo.trim(), rol);
      aplicar([...miembros.filter((m) => m.usuario_id !== nuevo.usuario_id), nuevo]);
      setCorreo("");
    });
  }

  return <>
    <Dialog open={abierto} onOpenChange={alCambiar}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Users aria-hidden="true" className="size-5 text-rel-primary" />Compartir proyecto</DialogTitle>
          <DialogDescription>Quien invites verá solo este proyecto. Necesita una cuenta de ABRIL con Gestión de proyectos activa.</DialogDescription>
        </DialogHeader>
        {error ? <Aviso titulo="No se pudo actualizar el acceso">{error}</Aviso> : null}
        <Caja como="form" tono="hundida" className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem_auto] sm:items-end" onSubmit={compartir}>
          <div className="space-y-2">
            <Label htmlFor="gestion-compartir-correo">Correo de la persona</Label>
            <Input id="gestion-compartir-correo" type="email" required autoComplete="off" maxLength={254} value={correo} onChange={(e) => setCorreo(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="gestion-compartir-rol">Puede</Label>
            <Desplegable id="gestion-compartir-rol" value={rol} onChange={(e) => setRol(e.target.value as RolCompartidoGestion)}>
              {ROLES.map((r) => <option key={r.valor} value={r.valor}>{r.texto}</option>)}
            </Desplegable>
          </div>
          <Button type="submit" variant="rel" disabled={ocupado || !correo.trim()}><UserPlus aria-hidden="true" />Compartir</Button>
        </Caja>
        <section aria-label="Personas con acceso" className="space-y-3">
          {miembros.map((miembro) => (
            <Caja key={miembro.usuario_id} papel="fila" como="div" className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem_auto] sm:items-center">
              <p className="min-w-0 truncate font-semibold text-rel-dark">{miembro.nombre}</p>
              {miembro.rol === "ADMIN_PROYECTO" ? <Pill tono="info">Propietario</Pill> : <>
                <Desplegable aria-label={`Rol de ${miembro.nombre}`} value={miembro.rol} disabled={ocupado} onChange={(e) => void intentar(async () => {
                  const cambiado = await cambiarRolInvitadoGestion(espacioId, proyectoId, miembro.usuario_id, e.target.value as RolCompartidoGestion);
                  aplicar(miembros.map((m) => m.usuario_id === cambiado.usuario_id ? cambiado : m));
                })}>
                  {ROLES.map((r) => <option key={r.valor} value={r.valor}>{r.texto}</option>)}
                </Desplegable>
                <Button type="button" variant="relGhost" size="icon" aria-label={`Quitar el acceso a ${miembro.nombre}`} disabled={ocupado} onClick={() => setPorRetirar(miembro)}><Trash2 aria-hidden="true" /></Button>
              </>}
            </Caja>
          ))}
        </section>
        <DialogFooter><Button type="button" variant="relOutline" onClick={() => alCambiar(false)}>Cerrar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    <DialogoConfirmacion abierto={Boolean(porRetirar)} alCerrar={() => setPorRetirar(null)} titulo={`Quitar el acceso a ${porRetirar?.nombre ?? "esta persona"}`} descripcion="Dejará de ver el proyecto de inmediato. Su actividad e historial se conservan." tono="peligro" etiquetaConfirmar="Quitar acceso" etiquetaOcupado="Quitando…" ocupado={ocupado} alConfirmar={() => void intentar(async () => {
      if (!porRetirar) return;
      await retirarInvitadoGestion(espacioId, proyectoId, porRetirar.usuario_id);
      aplicar(miembros.filter((m) => m.usuario_id !== porRetirar.usuario_id));
      setPorRetirar(null);
    })} />
  </>;
}
