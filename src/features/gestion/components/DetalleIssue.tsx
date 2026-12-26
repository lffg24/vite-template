// El detalle de un issue: todo lo que se sabe de él y todo editable en su lugar.
//
// Lo usan dos contenedores con la misma información (ver `VentanaIssue`):
//   - `modal`   : issue padre, grande y centrado, dos columnas.
//   - `lateral` : subtarea, panel a la derecha, una columna.
//
// No carga ni guarda nada por su cuenta: recibe los datos y avisa qué cambió
// (`alEditar`, `alTransicionar`, `alComentar`). Quien lo usa decide cómo hablar
// con el servidor, qué hacer ante un conflicto de versión y qué mostrar al fallar.
//
// El estado aparece UNA sola vez, arriba, como lista de los estados a los que
// este issue puede pasar hoy según su flujo. Si la transición exige un
// comentario, se pide antes de pasar.

import { useId, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { CornerDownRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CampoEnLinea } from "@/shared/ui/CampoEnLinea";
import { documentoDesdeTexto } from "@/shared/ui/documentoTexto";
import { EtiquetasEnLinea } from "@/shared/ui/EtiquetasEnLinea";
import { TextoEnriquecidoEnLinea } from "@/shared/ui/TextoEnriquecidoEnLinea";
import { Desplegable } from "@/shared/ui/Desplegable";
import { DialogoTransicion } from "@/shared/ui/tablero";
import { SeleccionEnLinea } from "@/shared/ui/SeleccionEnLinea";
import { VistaEnlace } from "@/shared/ui/VistaEnlace";
import { cn } from "@/lib/utils";
import { fechaCorta, horas, numeroParaEditar } from "../formatos";
import { iconoDeTipo } from "../iconosTipo";
import { MAX_CORREOS_CLIENTE, validarCorreo } from "../validacion";
import type {
  CampoConfiguradoGestion, ClienteGestion, DefinicionGestion, FichaIssueEditable, IssueGestion, MiembroGestion,
  ServicioGestion,
} from "../types";

const PRIORIDADES = [
  { valor: "BAJA", etiqueta: "Baja" },
  { valor: "MEDIA", etiqueta: "Media" },
  { valor: "ALTA", etiqueta: "Alta" },
  { valor: "CRITICA", etiqueta: "Crítica" },
];

function Fila({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-rel-muted">{etiqueta}</p>
      {children}
    </div>
  );
}

function exigirHttps(texto: string) {
  if (texto !== "" && !/^https:\/\/\S+$/i.test(texto)) {
    throw new Error("El enlace debe empezar por https:// y no llevar espacios.");
  }
  if (texto.length > 4096) throw new Error("El enlace es demasiado largo (máximo 4096 caracteres).");
}

export function DetalleIssue({
  issue,
  padre,
  subtareas,
  esSubtarea,
  definicion,
  miembros,
  servicios,
  clientes,
  actividad,
  alEditar,
  alTransicionar,
  alAbrirIssue,
  disposicion,
  soloLectura = false,
}: {
  issue: IssueGestion;
  padre: IssueGestion | null;
  /** El bloque de subtareas ya montado; `null` si este issue no las lleva. */
  subtareas: ReactNode;
  esSubtarea: boolean;
  definicion: DefinicionGestion;
  miembros: MiembroGestion[];
  servicios: ServicioGestion[];
  clientes: ClienteGestion[];
  actividad: ReactNode;
  /** Lanza un `Error` con el motivo en lenguaje claro si no se pudo guardar. */
  alEditar: (cambios: FichaIssueEditable) => Promise<void>;
  alTransicionar: (destino: string, comentario?: string) => Promise<void>;
  alAbrirIssue: (issue: IssueGestion) => void;
  disposicion: "modal" | "lateral";
  /** Quien solo observa lee los mismos datos, sin ningún control para cambiarlos. */
  soloLectura?: boolean;
}) {
  const esModal = disposicion === "modal";
  const idComentario = useId();
  const [destinoPendiente, setDestinoPendiente] = useState<string | null>(null);
  const [comentarioTransicion, setComentarioTransicion] = useState("");
  const [errorEstado, setErrorEstado] = useState<string | null>(null);
  const [nombreLibre, setNombreLibre] = useState(false);

  const nombres = useMemo(() => new Map(miembros.map((m) => [m.usuario_id, m.nombre])), [miembros]);
  const Icono = iconoDeTipo(issue.tipo_codigo, esSubtarea);

  const flujo = definicion.flujos.find((f) => f.tipo === issue.tipo_codigo);
  const nombreEstado = (codigo: string) => flujo?.estados.find((e) => e.codigo === codigo)?.nombre ?? codigo;
  const destinos = (flujo?.transiciones ?? []).filter((t) => t.desde === issue.estado_codigo);
  const pendiente = destinoPendiente ? destinos.find((t) => t.hacia === destinoPendiente) : undefined;

  async function cambiarEstado(destino: string) {
    if (destino === issue.estado_codigo) return;
    setErrorEstado(null);
    const transicion = destinos.find((t) => t.hacia === destino);
    if (transicion?.condiciones.comentario_requerido) {
      setComentarioTransicion("");
      setDestinoPendiente(destino);
      return;
    }
    try {
      await alTransicionar(destino);
    } catch (e) {
      setErrorEstado(e instanceof Error ? e.message : "No pudimos cambiar el estado.");
    }
  }

  const camposDelTipo = definicion.campos
    .filter((c) => !c.archivado)
    .flatMap((c) => {
      const a = c.asignaciones.find((x) => x.tipo === issue.tipo_codigo);
      return a ? [{ campo: c, requerido: a.requerido, orden: a.orden }] : [];
    })
    .sort((x, y) => x.orden - y.orden);

  const guardarCampo = (codigo: string, valor: unknown) => {
    const siguiente = { ...issue.campos };
    if (valor === null || valor === undefined || valor === "") delete siguiente[codigo];
    else siguiente[codigo] = valor;
    return alEditar({ campos: siguiente });
  };

  function campoPersonalizado(campo: CampoConfiguradoGestion, requerido: boolean) {
    const valor = issue.campos[campo.codigo];
    const comoTexto = valor === undefined || valor === null ? "" : String(valor);
    switch (campo.tipo) {
      case "texto":
      case "texto_largo":
        return (
          <CampoEnLinea
            soloLectura={soloLectura}
            etiqueta={campo.etiqueta}
            tipo={campo.tipo === "texto" ? "texto" : "textoLargo"}
            valor={comoTexto}
            obligatorio={requerido}
            alGuardar={(v) => guardarCampo(campo.codigo, v)}
          />
        );
      case "numero":
        return (
          <CampoEnLinea
            soloLectura={soloLectura}
            etiqueta={campo.etiqueta}
            tipo="numero"
            valor={comoTexto}
            obligatorio={requerido}
            alGuardar={(v) => guardarCampo(campo.codigo, v === "" ? null : Number(v))}
          />
        );
      case "fecha":
        return (
          <CampoEnLinea
            soloLectura={soloLectura}
            etiqueta={campo.etiqueta}
            tipo="fecha"
            valor={comoTexto}
            alGuardar={(v) => guardarCampo(campo.codigo, v === "" ? null : v)}
          />
        );
      case "seleccion":
        return (
          <SeleccionEnLinea
            soloLectura={soloLectura}
            etiqueta={campo.etiqueta}
            opciones={(campo.opciones ?? []).map((o) => ({ valor: o, etiqueta: o }))}
            valor={comoTexto}
            valorVisible={comoTexto}
            textoSinValor={requerido ? undefined : "Sin valor"}
            alGuardar={(v) => guardarCampo(campo.codigo, v)}
          />
        );
      case "booleano":
        return (
          <SeleccionEnLinea
            soloLectura={soloLectura}
            etiqueta={campo.etiqueta}
            opciones={[{ valor: "true", etiqueta: "Sí" }, { valor: "false", etiqueta: "No" }]}
            valor={valor === true ? "true" : valor === false ? "false" : ""}
            textoSinValor={requerido ? undefined : "Sin valor"}
            alGuardar={(v) => guardarCampo(campo.codigo, v === null ? null : v === "true")}
          />
        );
      case "seleccion_multiple":
        return (
          <EtiquetasEnLinea
            soloLectura={soloLectura}
            etiqueta={campo.etiqueta}
            valores={Array.isArray(valor) ? valor.map(String) : []}
            opciones={campo.opciones ?? []}
            vacio="Sin valores"
            alGuardar={(lista) => guardarCampo(campo.codigo, lista.length ? lista : null)}
          />
        );
      default:
        // Evidencia: referencia a un archivo ya cargado; adjuntar llega en una próxima versión.
        return (
          <p className="min-h-11 break-words py-2 text-sm text-rel-dark">
            {comoTexto ? "Evidencia adjunta" : <span className="text-rel-muted">Sin evidencia (se adjunta en una próxima versión)</span>}
          </p>
        );
    }
  }

  const estado = (
    <Fila etiqueta="Estado">
      <Desplegable
        aria-label="Estado"
        value={issue.estado_codigo}
        disabled={soloLectura || destinos.length === 0}
        onChange={(e) => { void cambiarEstado(e.target.value); }}
      >
        <option value={issue.estado_codigo}>{issue.estado_nombre}</option>
        {destinos.map((t) => <option key={t.hacia} value={t.hacia}>{nombreEstado(t.hacia)}</option>)}
      </Desplegable>
      {!soloLectura && destinos.length === 0 ? <p className="text-xs text-rel-muted">Este estado no tiene transiciones disponibles.</p> : null}
      {errorEstado ? <p role="alert" className="text-sm text-rel-danger">{errorEstado}</p> : null}
    </Fila>
  );

  const detalles = (
    <div className={cn("grid gap-4", !esModal && "sm:grid-cols-2")}>
      <Fila etiqueta="Persona asignada">
        <SeleccionEnLinea
          soloLectura={soloLectura}
          etiqueta="Persona asignada"
          opciones={miembros.filter((m) => m.rol !== "OBSERVADOR").map((m) => ({ valor: String(m.usuario_id), etiqueta: m.nombre }))}
          valor={issue.asignado_a === null ? "" : String(issue.asignado_a)}
          valorVisible={issue.asignado_a === null ? undefined : (nombres.get(issue.asignado_a) ?? `Usuario ${issue.asignado_a}`)}
          textoSinValor="Sin asignar"
          alGuardar={(v) => alEditar({ asignado_a: v === null ? null : Number(v) })}
        />
      </Fila>
      <Fila etiqueta="Prioridad">
        <SeleccionEnLinea
          soloLectura={soloLectura}
          etiqueta="Prioridad"
          opciones={PRIORIDADES}
          valor={issue.prioridad}
          alGuardar={(v) => alEditar({ prioridad: (v ?? "MEDIA") as IssueGestion["prioridad"] })}
        />
      </Fila>
      <Fila etiqueta="Fecha de inicio">
        <CampoEnLinea
          soloLectura={soloLectura}
          etiqueta="Fecha de inicio"
          tipo="fecha"
          valor={issue.fecha_inicio ?? ""}
          maxFecha={issue.fecha_vencimiento ?? undefined}
          alGuardar={(v) => alEditar({ fecha_inicio: v === "" ? null : v })}
        />
      </Fila>
      <Fila etiqueta="Fecha de vencimiento">
        <CampoEnLinea
          soloLectura={soloLectura}
          etiqueta="Fecha de vencimiento"
          tipo="fecha"
          valor={issue.fecha_vencimiento ?? ""}
          minFecha={issue.fecha_inicio ?? undefined}
          alGuardar={(v) => alEditar({ fecha_vencimiento: v === "" ? null : v })}
        />
      </Fila>
      <Fila etiqueta="Horas estimadas">
        <CampoEnLinea
          soloLectura={soloLectura}
          etiqueta="Horas estimadas"
          tipo="numero"
          minimo={0}
          paso={0.5}
          valor={numeroParaEditar(issue.horas_estimadas)}
          mostrar={() => horas(issue.horas_estimadas)}
          vacio="Sin estimar"
          alGuardar={(v) => alEditar({ horas_estimadas: v === "" ? null : Number(v) })}
        />
      </Fila>
      {!esSubtarea ? (
        <Fila etiqueta="Horas contratadas">
          <CampoEnLinea
            soloLectura={soloLectura}
            etiqueta="Horas contratadas"
            tipo="numero"
            minimo={0}
            paso={0.5}
            valor={numeroParaEditar(issue.horas_contratadas)}
            mostrar={() => horas(issue.horas_contratadas)}
            vacio="Sin definir"
            alGuardar={(v) => alEditar({ horas_contratadas: v === "" ? null : Number(v) })}
          />
        </Fila>
      ) : null}
      <Fila etiqueta="Servicio prestado">
        <SeleccionEnLinea
          soloLectura={soloLectura}
          etiqueta="Servicio prestado"
          opciones={servicios.map((s) => ({ valor: s.id, etiqueta: s.nombre }))}
          valor={issue.servicio_id ?? ""}
          valorVisible={issue.servicio_nombre ?? undefined}
          textoSinValor="Sin servicio"
          buscable
          textoBusqueda="Buscar servicio…"
          alGuardar={(v) => alEditar({ servicio_id: v })}
        />
      </Fila>
      <Fila etiqueta="Cliente">
        {nombreLibre ? (
          <CampoEnLinea
            soloLectura={soloLectura}
            etiqueta="Nombre del cliente"
            valor=""
            vacio="Escribe el nombre del cliente"
            iniciarEditando
            maxCaracteres={120}
            alTerminar={() => setNombreLibre(false)}
            alGuardar={(v) => alEditar({ cliente_etiqueta: v === "" ? null : v, cliente_empresa_id: null })}
          />
        ) : (
          <SeleccionEnLinea
            soloLectura={soloLectura}
            etiqueta="Cliente"
            opciones={clientes.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
            valor={issue.cliente_etiqueta ? "etiqueta" : (issue.cliente_empresa_id ?? "")}
            valorVisible={issue.cliente_etiqueta ?? (issue.cliente_empresa_disponible && issue.cliente_empresa_nombre ? issue.cliente_empresa_nombre : "Empresa no disponible")}
            textoSinValor="Sin cliente"
            buscable
            textoBusqueda="Buscar empresa…"
            registrarNuevo={{
              etiqueta: "Escribir un nombre libre…",
              alElegir: (busqueda) => {
                if (busqueda) {
                  void alEditar({ cliente_etiqueta: busqueda.slice(0, 120), cliente_empresa_id: null }).catch(() => setNombreLibre(true));
                } else {
                  setNombreLibre(true);
                }
              },
            }}
            alGuardar={(v) => alEditar({ cliente_empresa_id: v, cliente_etiqueta: null })}
          />
        )}
      </Fila>
      {!esSubtarea ? (
        <Fila etiqueta="Correos del cliente">
          <EtiquetasEnLinea
            soloLectura={soloLectura}
            etiqueta="Correos del cliente"
            valores={issue.cliente_correos}
            validar={validarCorreo}
            normalizar={(v) => v.trim().toLowerCase()}
            maximo={MAX_CORREOS_CLIENTE}
            placeholder="correo@cliente.com"
            vacio="Sin correos"
            alGuardar={(lista) => alEditar({ cliente_correos: lista })}
          />
        </Fila>
      ) : null}
      {camposDelTipo.map(({ campo, requerido }) => (
        <Fila key={campo.codigo} etiqueta={`${campo.etiqueta}${requerido ? " *" : ""}`}>
          {campoPersonalizado(campo, requerido)}
        </Fila>
      ))}
      <Fila etiqueta="Creado">
        <p className="py-2 text-sm text-rel-dark">{fechaCorta(issue.creado_en.slice(0, 10))}</p>
      </Fila>
    </div>
  );

  const principal = (
    <div className="min-w-0 space-y-6">
      <Fila etiqueta="Descripción">
        <TextoEnriquecidoEnLinea
          soloLectura={soloLectura}
          etiqueta="Descripción"
          valor={issue.descripcion_rica ?? (issue.descripcion ? documentoDesdeTexto(issue.descripcion) : null)}
          vacio="Agrega una descripción…"
          alGuardar={(documento) => alEditar(
            documento ? { descripcion_rica: documento } : { descripcion_rica: null, descripcion: null },
          )}
        />
      </Fila>

      <Fila etiqueta="Link de entrega">
        <CampoEnLinea
          soloLectura={soloLectura}
          etiqueta="Link de entrega"
          valor={issue.link_entrega ?? ""}
          vacio="Agregar el link de entrega…"
          maxCaracteres={4096}
          mostrar={(v) => <span className="break-all text-rel-primary">{v}</span>}
          alGuardar={(v) => {
            exigirHttps(v);
            return alEditar({ link_entrega: v === "" ? null : v });
          }}
        />
        {issue.link_entrega ? <VistaEnlace url={issue.link_entrega} className="pt-2" /> : null}
      </Fila>

      {subtareas}

      {actividad}
    </div>
  );

  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-rel-muted">
          <span className="inline-flex items-center gap-1.5 font-semibold text-rel-dark">
            <Icono className="h-4 w-4 text-rel-primary" aria-hidden="true" />
            {issue.tipo_nombre}
          </span>
          <span className="font-semibold tabular-nums">{issue.clave}</span>
          {padre ? (
            <Button type="button" variant="link" className="h-auto min-h-11 max-w-full items-start justify-start gap-1 whitespace-normal break-words px-0 py-1 text-left font-medium" onClick={() => alAbrirIssue(padre)}>
              <CornerDownRight aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              Subtarea de {padre.clave} · {padre.titulo}
            </Button>
          ) : null}
        </div>
        <CampoEnLinea
          soloLectura={soloLectura}
          etiqueta="Resumen"
          variante="titulo"
          valor={issue.titulo}
          obligatorio
          maxCaracteres={240}
          alGuardar={(v) => alEditar({ titulo: v })}
        />
      </header>

      {esModal ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          {principal}
          <aside aria-label="Detalles del issue" className="min-w-0 space-y-4 lg:border-l lg:border-rel-border lg:pl-6">
            {estado}
            {detalles}
          </aside>
        </div>
      ) : (
        <div className="space-y-6">
          {estado}
          {detalles}
          {principal}
        </div>
      )}

      <DialogoTransicion
        abierto={pendiente !== undefined}
        alCerrar={() => setDestinoPendiente(null)}
        titulo={`Pasar a ${destinoPendiente ? nombreEstado(destinoPendiente) : ""}`}
        descripcion="Este paso del flujo pide dejar un comentario."
        textoConfirmar="Cambiar estado"
        valido={comentarioTransicion.trim().length > 0}
        alConfirmar={async () => {
          if (!destinoPendiente) return;
          await alTransicionar(destinoPendiente, comentarioTransicion.trim());
          setDestinoPendiente(null);
        }}
      >
        <div className="space-y-2">
          <Label htmlFor={`${idComentario}-transicion`}>Comentario</Label>
          <Textarea
            id={`${idComentario}-transicion`}
            value={comentarioTransicion}
            onChange={(e) => setComentarioTransicion(e.target.value)}
            maxLength={8000}
            autoFocus
          />
        </div>
      </DialogoTransicion>
    </div>
  );
}
