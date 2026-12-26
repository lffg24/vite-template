// La ventana en la que se abre un issue.
//
//   - Issue padre → modal central y grande (`Dialog`).
//   - Subtarea    → panel lateral (`Sheet`), con la misma información.
//
// Las dos pueden estar abiertas a la vez: la subtarea se abre SOBRE el padre
// desde su tabla de subtareas. Radix apila las capas, así que el foco, Escape y
// el clic fuera afectan solo a la de arriba.
//
// Aquí vive la conversación con el servidor de UN issue abierto: guardar un
// cambio con su versión, pasar de estado, comentar. Un conflicto de versión
// (otra persona editó antes) recarga el issue y avisa con un mensaje claro; lo
// que la persona escribió en el campo NO se pierde porque `CampoEnLinea` sigue
// abierto mientras `alEditar` lance error.

import { useCallback, useMemo } from "react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import {
  crearComentarioGestion, crearIssueGestion, editarIssueGestion, transicionarIssueGestion, type AmbitoGestion,
} from "../api";
import { esConflicto, MENSAJE_CONFLICTO, mensajeError } from "../errores";
import { useActividadIssue } from "../hooks/useActividadIssue";
import { useSubtareas, type CambioIssue } from "../hooks/useSubtareas";
import type {
  ClienteGestion, DefinicionGestion, FichaIssueEditable, IssueGestion, MiembroGestion, ServicioGestion,
} from "../types";
import { ActividadIssuePanel } from "./ActividadIssuePanel";
import { DetalleIssue } from "./DetalleIssue";
import { SubtareasIssue } from "./SubtareasIssue";

export interface ContextoVentanaIssue {
  espacioId: string;
  proyectoId: string;
  ambito: AmbitoGestion;
  definicion: DefinicionGestion;
  issues: IssueGestion[];
  miembros: MiembroGestion[];
  servicios: ServicioGestion[];
  clientes: ClienteGestion[];
  /** Observador: consulta sin poder cambiar nada. */
  soloLectura?: boolean;
  /** Último issue creado o editado: actualiza las subtareas ya cargadas. */
  cambio: CambioIssue | null;
  /** Se creó un issue desde esta ventana. */
  alCreado: (issue: IssueGestion) => void;
  /** El servidor devolvió el issue actualizado. */
  alActualizar: (issue: IssueGestion) => void;
  /** Hubo un conflicto: hay que volver a pedir los issues. */
  alConflicto: () => void;
  alAbrirIssue: (issue: IssueGestion) => void;
  alNuevaSubtarea: (padre: IssueGestion) => void;
}

export function VentanaIssue({
  issue,
  disposicion,
  alCerrar,
  contexto,
}: {
  /** `null` = cerrada. */
  issue: IssueGestion | null;
  disposicion: "modal" | "lateral";
  alCerrar: () => void;
  contexto: ContextoVentanaIssue;
}) {
  const { espacioId, proyectoId, ambito, definicion, issues } = contexto;
  const { toast } = useToast();
  const actividad = useActividadIssue(espacioId, proyectoId, ambito, issue?.id ?? null);
  const { recargar } = actividad;
  const tiposHijo = definicion.tipos
    .filter((t) => !t.archivado && t.es_subtarea
      && definicion.jerarquia.some((r) => r.padre === issue?.tipo_codigo && r.hijo === t.codigo))
    .map((t) => ({ valor: t.codigo, etiqueta: t.nombre }));
  const esSubtarea = Boolean(definicion.tipos.find((t) => t.codigo === issue?.tipo_codigo)?.es_subtarea);
  const subtareas = useSubtareas(
    espacioId, proyectoId, ambito, issue && !esSubtarea ? issue.id : null, contexto.cambio);
  const nombres = useMemo(() => new Map(contexto.miembros.map((m) => [m.usuario_id, m.nombre])), [contexto.miembros]);

  const aplicar = useCallback(async <T,>(operacion: () => Promise<T>): Promise<T> => {
    try {
      return await operacion();
    } catch (e) {
      if (esConflicto(e)) {
        contexto.alConflicto();
        toast({ variant: "destructive", title: "El issue cambió", description: MENSAJE_CONFLICTO });
        throw new Error(MENSAJE_CONFLICTO);
      }
      throw new Error(mensajeError(e));
    }
  }, [contexto, toast]);

  const alEditar = useCallback(async (cambios: FichaIssueEditable) => {
    if (!issue) return;
    const actualizado = await aplicar(() =>
      editarIssueGestion(espacioId, proyectoId, issue.id, { version_esperada: issue.version, ...cambios }, ambito));
    contexto.alActualizar(actualizado);
    recargar();
  }, [issue, aplicar, espacioId, proyectoId, ambito, contexto, recargar]);

  const alTransicionar = useCallback(async (destino: string, comentario?: string) => {
    if (!issue) return;
    const actualizado = await aplicar(() =>
      transicionarIssueGestion(espacioId, proyectoId, issue.id, {
        version_esperada: issue.version, estado_destino: destino, ...(comentario ? { comentario } : {}),
      }, ambito));
    contexto.alActualizar(actualizado);
    recargar();
  }, [issue, aplicar, espacioId, proyectoId, ambito, contexto, recargar]);

  const alComentar = useCallback(async (texto: string) => {
    if (!issue) return;
    await aplicar(() => crearComentarioGestion(espacioId, proyectoId, issue.id, texto, ambito));
    recargar();
  }, [issue, aplicar, espacioId, proyectoId, ambito, recargar]);

  const padre = issue?.padre_issue_id ? (issues.find((i) => i.id === issue.padre_issue_id) ?? null) : null;
  const soloLectura = Boolean(contexto.soloLectura);
  const crearRapida = !soloLectura && issue && tiposHijo.length > 0 ? async (datos: { titulo: string; descripcion: string; opcion: string }) => {
    const creada = await aplicar(() => crearIssueGestion(espacioId, proyectoId, {
      tipo_codigo: datos.opcion || tiposHijo[0].valor, titulo: datos.titulo, prioridad: "MEDIA",
      padre_issue_id: issue.id, ...(datos.descripcion ? { descripcion: datos.descripcion } : {}),
    }, ambito));
    contexto.alCreado(creada);
  } : undefined;

  const cuerpo = issue ? (
    <DetalleIssue
      issue={issue}
      padre={padre}
      esSubtarea={esSubtarea}
      subtareas={esSubtarea ? null : (
        <SubtareasIssue
          key={`subtareas-${issue.id}`}
          subtareas={subtareas}
          nombres={nombres}
          tipos={tiposHijo}
          alAbrir={contexto.alAbrirIssue}
          alCrearRapida={crearRapida}
          alCrearCompleta={!soloLectura && tiposHijo.length > 0 ? () => contexto.alNuevaSubtarea(issue) : undefined}
        />
      )}
      definicion={definicion}
      miembros={contexto.miembros}
      servicios={contexto.servicios}
      clientes={contexto.clientes}
      actividad={<ActividadIssuePanel key={`actividad-${issue.id}`} datos={actividad} alComentar={soloLectura ? undefined : alComentar} />}
      alEditar={alEditar}
      alTransicionar={alTransicionar}
      alAbrirIssue={contexto.alAbrirIssue}
      disposicion={disposicion}
      soloLectura={soloLectura}
    />
  ) : null;

  const descripcionOculta = `Detalle de ${issue?.clave ?? "issue"}. ${contexto.soloLectura ? "Solo lectura." : "Los datos se editan haciendo clic sobre ellos."}`;

  if (disposicion === "modal") {
    return (
      <Dialog open={issue !== null} onOpenChange={(abierto) => { if (!abierto) alCerrar(); }}>
        <DialogContent className="max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-6xl content-start overflow-y-auto p-4 sm:p-6">
          <DialogTitle className="sr-only">{issue?.titulo ?? "Issue"}</DialogTitle>
          <DialogDescription className="sr-only">{descripcionOculta}</DialogDescription>
          {cuerpo}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Sheet open={issue !== null} onOpenChange={(abierto) => { if (!abierto) alCerrar(); }}>
      <SheetContent side="right" className="w-full overflow-y-auto p-4 sm:max-w-2xl sm:p-6">
        <SheetTitle className="sr-only">{issue?.titulo ?? "Subtarea"}</SheetTitle>
        <SheetDescription className="sr-only">{descripcionOculta}</SheetDescription>
        {cuerpo}
      </SheetContent>
    </Sheet>
  );
}
