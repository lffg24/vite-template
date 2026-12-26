// Crear un issue. Pide lo mínimo —el resumen— y deja a mano todos los datos de
// la ficha por si ya se conocen; cada uno se puede completar después, en el
// detalle, haciendo clic sobre él.
//
// Es un diálogo ancho de dos columnas en escritorio y una sola en móvil; el
// cuerpo desplaza dentro del diálogo, nunca la página.
//
// No habla con el servidor: arma el contenido (`NuevoIssue`) y se lo entrega a
// `alCrear`. Si `alCrear` lanza, el diálogo sigue abierto con todo lo escrito.

import { Suspense, lazy, useEffect, useMemo, useState, type FormEvent } from "react";
import type { JSONContent } from "@tiptap/react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/shared/ui/DatePicker";
import { Desplegable } from "@/shared/ui/Desplegable";
import { documentoVacio } from "@/shared/ui/documentoTexto";
import { EtiquetasEnLinea } from "@/shared/ui/EtiquetasEnLinea";
import { Seleccion } from "@/shared/ui/Seleccion";
import { MAX_CORREOS_CLIENTE, validarCorreo } from "../validacion";
import type {
  ClienteGestion, DefinicionGestion, IssueGestion, MiembroGestion, ServicioGestion,
} from "../types";
import { CamposIssueForm, camposRequeridosCompletos } from "./CamposIssueForm";
import { CampoCliente, type ClienteElegido } from "./CampoCliente";

const Editor = lazy(() => import("@/shared/ui/EditorDocumento").then((m) => ({ default: m.EditorDocumento })));

export interface NuevoIssue {
  tipo_codigo: string;
  titulo: string;
  prioridad: IssueGestion["prioridad"];
  padre_issue_id?: string;
  descripcion_rica?: JSONContent;
  asignado_a?: number;
  fecha_inicio?: string;
  fecha_vencimiento?: string;
  horas_estimadas?: number;
  horas_contratadas?: number;
  servicio_id?: string;
  cliente_empresa_id?: string;
  cliente_etiqueta?: string;
  cliente_correos?: string[];
  link_entrega?: string;
  campos?: Record<string, unknown>;
}

const DOC_VACIO: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

export function FormularioNuevoIssue({
  abierto,
  alCerrar,
  alCrear,
  definicion,
  issues,
  miembros,
  servicios,
  clientes,
  tipoInicial,
  padreInicial,
}: {
  abierto: boolean;
  alCerrar: () => void;
  /** Si lanza, el diálogo sigue abierto y muestra el mensaje. */
  alCrear: (datos: NuevoIssue) => Promise<void>;
  definicion: DefinicionGestion;
  issues: IssueGestion[];
  miembros: MiembroGestion[];
  servicios: ServicioGestion[];
  clientes: ClienteGestion[];
  tipoInicial: string;
  padreInicial: string;
}) {
  const tipos = useMemo(() => definicion.tipos.filter((t) => !t.archivado), [definicion]);
  const [tipoCodigo, setTipoCodigo] = useState(tipoInicial);
  const [padreId, setPadreId] = useState(padreInicial);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState<JSONContent>(DOC_VACIO);
  const [prioridad, setPrioridad] = useState<IssueGestion["prioridad"]>("MEDIA");
  const [asignado, setAsignado] = useState("");
  const [inicio, setInicio] = useState("");
  const [fin, setFin] = useState("");
  const [horas, setHoras] = useState("");
  const [contratadas, setContratadas] = useState("");
  const [servicio, setServicio] = useState("");
  const [cliente, setCliente] = useState<ClienteElegido>({ empresaId: null, etiqueta: null });
  const [correos, setCorreos] = useState<string[]>([]);
  const [link, setLink] = useState("");
  const [camposIssue, setCamposIssue] = useState<Record<string, unknown>>({});
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cada vez que se abre, el formulario nace limpio con el tipo y el padre pedidos.
  useEffect(() => {
    if (!abierto) return;
    setTipoCodigo(tipoInicial); setPadreId(padreInicial); setTitulo(""); setDescripcion(DOC_VACIO);
    setPrioridad("MEDIA"); setAsignado(""); setInicio(""); setFin(""); setHoras(""); setContratadas(""); setServicio("");
    setCliente({ empresaId: null, etiqueta: null }); setCorreos([]); setLink(""); setCamposIssue({});
    setError(null);
  }, [abierto, tipoInicial, padreInicial]);

  const tipo = tipos.find((t) => t.codigo === tipoCodigo);
  const esSubtarea = Boolean(tipo?.es_subtarea);
  const padresElegibles = useMemo(() => {
    if (!tipo) return [];
    const permitidos = new Set(definicion.jerarquia.filter((r) => r.hijo === tipo.codigo).map((r) => r.padre));
    return issues.filter((i) => permitidos.has(i.tipo_codigo) && i.estado_registro === "ACTIVO");
  }, [definicion, issues, tipo]);
  const camposDelTipo = definicion.campos.filter((c) => !c.archivado && c.asignaciones.some((a) => a.tipo === tipoCodigo));

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!tipo) return;
    if (!titulo.trim()) { setError("Escribe el resumen del issue."); return; }
    if (esSubtarea && !padreId) { setError("Selecciona el issue padre para crear una subtarea."); return; }
    if (!camposRequeridosCompletos(camposDelTipo, tipoCodigo, camposIssue)) {
      setError("Completa los campos adicionales obligatorios para guardar este issue.");
      return;
    }
    if (link.trim() && !/^https:\/\/\S+$/i.test(link.trim())) {
      setError("El link de entrega debe empezar por https:// y no llevar espacios.");
      return;
    }
    if (inicio && fin && fin < inicio) { setError("El vencimiento no puede ser anterior al inicio."); return; }
    const contratadasNumero = esSubtarea || contratadas.trim() === "" ? undefined : Number(contratadas);
    if (contratadasNumero !== undefined && (!Number.isFinite(contratadasNumero) || contratadasNumero < 0 || contratadasNumero > 99999.99)) {
      setError("Las horas contratadas deben ser un número entre 0 y 99999,99.");
      return;
    }
    const horasNumero = horas.trim() === "" ? undefined : Number(horas);
    if (horasNumero !== undefined && (!Number.isFinite(horasNumero) || horasNumero < 0 || horasNumero > 99999.99)) {
      setError("Las horas estimadas deben ser un número entre 0 y 99999,99.");
      return;
    }
    const valoresPermitidos = Object.fromEntries(camposDelTipo
      .filter((c) => Object.prototype.hasOwnProperty.call(camposIssue, c.codigo))
      .map((c) => [c.codigo, camposIssue[c.codigo]]));
    const datos: NuevoIssue = {
      tipo_codigo: tipoCodigo,
      titulo: titulo.trim(),
      prioridad,
      campos: valoresPermitidos,
      ...(esSubtarea ? { padre_issue_id: padreId } : {}),
      ...(documentoVacio(descripcion) ? {} : { descripcion_rica: descripcion }),
      ...(asignado ? { asignado_a: Number(asignado) } : {}),
      ...(inicio ? { fecha_inicio: inicio } : {}),
      ...(fin ? { fecha_vencimiento: fin } : {}),
      ...(horasNumero !== undefined ? { horas_estimadas: horasNumero } : {}),
      ...(contratadasNumero !== undefined ? { horas_contratadas: contratadasNumero } : {}),
      ...(servicio ? { servicio_id: servicio } : {}),
      ...(cliente.empresaId ? { cliente_empresa_id: cliente.empresaId } : {}),
      ...(cliente.etiqueta ? { cliente_etiqueta: cliente.etiqueta } : {}),
      ...(!esSubtarea && correos.length ? { cliente_correos: correos } : {}),
      ...(link.trim() ? { link_entrega: link.trim() } : {}),
    };
    setGuardando(true);
    setError(null);
    try {
      await alCrear(datos);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos crear el issue.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog open={abierto} onOpenChange={(a) => { if (!a) alCerrar(); }}>
      <DialogContent className="max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-4xl content-start overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>{esSubtarea ? "Nueva subtarea" : "Crear issue"}</DialogTitle>
          <DialogDescription>
            Solo el resumen es obligatorio. Lo demás puedes completarlo ahora o después, en el detalle del issue.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-5" onSubmit={enviar} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="nuevo-issue-tipo">Tipo de issue</Label>
              <Desplegable id="nuevo-issue-tipo" value={tipoCodigo} onChange={(e) => { setTipoCodigo(e.target.value); setPadreId(""); setCamposIssue({}); }}>
                {tipos.map((t) => <option key={t.codigo} value={t.codigo}>{t.nombre}</option>)}
              </Desplegable>
            </div>
            {esSubtarea ? (
              <div className="space-y-2">
                <Label htmlFor="nuevo-issue-padre">Issue padre *</Label>
                <Desplegable id="nuevo-issue-padre" value={padreId} onChange={(e) => setPadreId(e.target.value)}>
                  <option value="">Seleccionar issue padre</option>
                  {padresElegibles.map((i) => <option key={i.id} value={i.id}>{i.clave} · {i.titulo}</option>)}
                </Desplegable>
                {padresElegibles.length === 0 ? <p className="text-sm text-rel-muted">Falta un issue padre compatible: primero crea uno permitido por la jerarquía.</p> : null}
              </div>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="nuevo-issue-titulo">Resumen *</Label>
            <Input id="nuevo-issue-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={240} autoFocus aria-required="true" />
          </div>

          <div className="space-y-2">
            <Label id="nuevo-issue-descripcion">Descripción</Label>
            <Suspense fallback={<p role="status" className="text-sm text-rel-muted">Cargando editor…</p>}>
              <Editor valor={descripcion} alCambiar={setDescripcion} etiqueta="Descripción" />
            </Suspense>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="nuevo-issue-asignado">Persona asignada</Label>
              <Desplegable id="nuevo-issue-asignado" value={asignado} onChange={(e) => setAsignado(e.target.value)}>
                <option value="">Sin asignar</option>
                {miembros.filter((m) => m.rol !== "OBSERVADOR").map((m) => <option key={m.usuario_id} value={m.usuario_id}>{m.nombre}</option>)}
              </Desplegable>
            </div>
            <div className="space-y-2">
              <Label htmlFor="nuevo-issue-prioridad">Prioridad</Label>
              <Desplegable id="nuevo-issue-prioridad" value={prioridad} onChange={(e) => setPrioridad(e.target.value as IssueGestion["prioridad"])}>
                <option value="BAJA">Baja</option><option value="MEDIA">Media</option>
                <option value="ALTA">Alta</option><option value="CRITICA">Crítica</option>
              </Desplegable>
            </div>
            <DatePicker id="nuevo-issue-inicio" label="Fecha de inicio" value={inicio} onChange={setInicio} max={fin || undefined} />
            <DatePicker id="nuevo-issue-fin" label="Fecha de vencimiento" value={fin} onChange={setFin} min={inicio || undefined} />
            <div className="space-y-2">
              <Label htmlFor="nuevo-issue-horas">Horas estimadas</Label>
              <Input id="nuevo-issue-horas" type="number" inputMode="decimal" min={0} step={0.5} value={horas} onChange={(e) => setHoras(e.target.value)} />
            </div>
            {!esSubtarea ? (
              <div className="space-y-2">
                <Label htmlFor="nuevo-issue-contratadas">Horas contratadas</Label>
                <Input id="nuevo-issue-contratadas" type="number" inputMode="decimal" min={0} step={0.5} value={contratadas} onChange={(e) => setContratadas(e.target.value)} />
              </div>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="nuevo-issue-servicio">Servicio prestado</Label>
              <Seleccion
                id="nuevo-issue-servicio"
                valor={servicio}
                placeholder="Sin servicio"
                buscable
                textoBusqueda="Buscar servicio…"
                opciones={[{ valor: "", etiqueta: "Sin servicio" }, ...servicios.map((s) => ({ valor: s.id, etiqueta: s.nombre }))]}
                alCambiar={setServicio}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nuevo-issue-cliente">Cliente</Label>
              <CampoCliente id="nuevo-issue-cliente" clientes={clientes} valor={cliente} alCambiar={setCliente} />
            </div>
            {!esSubtarea ? (
              <div className="space-y-2">
                <Label>Correos del cliente</Label>
                <EtiquetasEnLinea
                  etiqueta="Correos del cliente"
                  valores={correos}
                  validar={validarCorreo}
                  normalizar={(v) => v.trim().toLowerCase()}
                  maximo={MAX_CORREOS_CLIENTE}
                  placeholder="correo@cliente.com"
                  alGuardar={setCorreos}
                />
              </div>
            ) : null}
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="nuevo-issue-link">Link de entrega</Label>
              <Input id="nuevo-issue-link" type="url" inputMode="url" maxLength={4096} placeholder="https://drive.google.com/…" value={link} onChange={(e) => setLink(e.target.value)} />
            </div>
          </div>

          <CamposIssueForm
            campos={definicion.campos}
            tipoCodigo={tipoCodigo}
            valores={camposIssue}
            alCambiar={(codigo, valor) => setCamposIssue((actual) => ({ ...actual, [codigo]: valor }))}
          />

          {error ? <p role="alert" className="rounded-rel-card border border-rel-danger/40 bg-rel-danger-subtle p-3 text-sm text-rel-danger">{error}</p> : null}
          <DialogFooter className="gap-2">
            <Button type="button" variant="relOutline" onClick={alCerrar}>Cancelar</Button>
            <Button type="submit" variant="rel" disabled={guardando || (esSubtarea && padresElegibles.length === 0)}>
              {guardando ? "Creando…" : esSubtarea ? "Crear subtarea" : "Crear issue"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
