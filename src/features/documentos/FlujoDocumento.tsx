// El recorrido de un documento hasta quedar vigente: quién lo elaboró, revisó y aprobó,
// a quién le toca y qué puede hacer cada persona con lo que ve.
//
// Lo que se ofrece sale de los permisos y del paso; el servidor vuelve a comprobarlo todo.
import { useState } from "react";
import { FilePlus2, Send, Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import {
  crearNuevaVersion,
  decidirDocumento,
  enviarDocumento,
  pedirCodigoFirma,
  type ConstanciaExterna,
  type FlujoDocumento,
  type PermisosDocumentos,
} from "@/services/documentosService";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { Campo } from "@/shared/ui/Campo";
import { DialogoCasa } from "@/shared/ui/DialogoCasa";
import { FlujoFirmas, type PasoFirma } from "@/shared/ui/FlujoFirmas";
import { PanelFirma } from "@/shared/ui/PanelFirma";

const ACUERDO =
  "Al firmar declaro que soy la persona identificada en esta sesión, que revisé la versión exacta que se muestra y que " +
  "mi firma electrónica, confirmada con un código enviado a mi correo, tiene el mismo valor que mi firma manuscrita para este " +
  "documento (Decreto 2364 de 2012). Autorizo el registro de mi nombre, cargo, la fecha y la hora, y la huella del contenido, " +
  "que se conservarán como evidencia junto al documento y se tratarán según la Ley 1581 de 2012.";

const fecha = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" }) : undefined;

type Documento = { id: string; codigo: string; titulo: string; numero: number };

export function FlujoDocumento({
  doc,
  flujo,
  permisos,
  antesDeEnviar,
  alCambiar,
}: {
  doc: Documento;
  flujo: FlujoDocumento;
  permisos: PermisosDocumentos;
  /** Guarda lo pendiente: lo que se envía es lo que quedó guardado. Devuelve si se pudo. */
  antesDeEnviar: () => Promise<boolean>;
  alCambiar: () => void;
}) {
  const [firmando, setFirmando] = useState(false);
  const [devolviendo, setDevolviendo] = useState(false);
  const [versionando, setVersionando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [motivo, setMotivo] = useState("");
  const [cambios, setCambios] = useState("");
  const [externa, setExterna] = useState<ConstanciaExterna>({ entidad: "", nombre: "", referencia: "" });

  const { configuracion: config, turno } = flujo;
  const puedeDecidir = turno === "reviso" ? permisos.revisar : turno === "aprobo" ? permisos.aprobar : false;
  const necesitaConstancia = turno === "aprobo" && config.aprobacion === "externa";
  const constanciaLista = !necesitaConstancia || Object.values(externa).every((v) => v.trim());

  const pasos: PasoFirma[] = flujo.pasos.map((p) => ({
    id: p.paso,
    rol: p.rol,
    persona: p.nombre ?? "Por asignar",
    cargo: p.cargo ?? (p.hecho ? "" : turno === p.paso ? "Esperando su decisión" : ""),
    estado: p.hecho ? "firmado" : turno === p.paso ? "turno" : "pendiente",
    fecha: fecha(p.en),
  }));

  const intentar = async (accion: () => Promise<unknown>, titulo: string): Promise<boolean> => {
    setOcupado(true);
    setError("");
    try {
      await accion();
      toast({ title: titulo });
      alCambiar();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setOcupado(false);
    }
  };

  const enviar = async () => {
    if (!(await antesDeEnviar())) return;
    await intentar(() => enviarDocumento(doc.id), config.requiere_revision ? "Enviado a revisión" : "Enviado a aprobación");
  };

  const pedirCodigo = async () => {
    setError("");
    setAviso("");
    try {
      const r = await pedirCodigoFirma(doc.id);
      setAviso(`Enviamos el código a ${r.enviado_a}. Vence en ${r.minutos} minutos.`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const firmar = async (codigo: string) => {
    const bien = await intentar(
      () => decidirDocumento(doc.id, { accion: "aprobar", codigo: codigo || undefined, externa: necesitaConstancia ? externa : undefined }),
      turno === "reviso" ? "Revisión registrada" : "Documento aprobado",
    );
    if (bien) setFirmando(false);
  };

  const devolver = async () => {
    const bien = await intentar(() => decidirDocumento(doc.id, { accion: "devolver", motivo: motivo.trim() }), "Documento devuelto");
    if (bien) {
      setDevolviendo(false);
      setMotivo("");
    }
  };

  const nuevaVersion = async () => {
    const bien = await intentar(() => crearNuevaVersion(doc.id, cambios.trim()), "Versión nueva creada");
    if (bien) {
      setVersionando(false);
      setCambios("");
    }
  };

  const verbo = turno === "reviso" ? "Revisar" : "Aprobar";
  const hayAcciones = (flujo.estado === "borrador" && permisos.elaborar) || (puedeDecidir && turno) || (flujo.estado === "vigente" && permisos.elaborar);

  return (
    <Caja papel="panel" className="space-y-4">
      <div>
        <h2 className="text-base font-bold text-rel-dark">Revisión y aprobación</h2>
        <p className="text-sm text-rel-muted">
          {config.requiere_revision ? "Pasa por revisión y luego por aprobación" : "Pasa directo a aprobación"}
          {config.aprobacion === "externa" ? "; la aprobación la da una entidad externa" : ""}
          {config.requiere_firma ? ", con firma electrónica." : ", sin firma."}
        </p>
      </div>

      {flujo.estado === "borrador" && flujo.ultima_devolucion ? (
        <Aviso tono="atencion" titulo={`Devuelto por ${flujo.ultima_devolucion.nombre}`}>
          {flujo.ultima_devolucion.motivo}
        </Aviso>
      ) : null}

      {flujo.estado !== "vigente" || flujo.pasos.some((p) => p.hecho) ? <FlujoFirmas pasos={pasos} /> : null}
      {error && !firmando && !devolviendo && !versionando ? <Aviso titulo="No se pudo">{error}</Aviso> : null}

      {hayAcciones ? (
        <div className="flex flex-wrap gap-3">
          {flujo.estado === "borrador" && permisos.elaborar ? (
            <Button type="button" variant="rel" disabled={ocupado} onClick={() => void enviar()}>
              <Send aria-hidden="true" />
              {config.requiere_revision ? "Enviar a revisión" : "Enviar a aprobación"}
            </Button>
          ) : null}
          {puedeDecidir && turno ? (
            <>
              <Button type="button" variant="rel" onClick={() => { setError(""); setAviso(""); setFirmando(true); }}>
                {config.requiere_firma ? `${verbo} y firmar` : verbo}
              </Button>
              <Button type="button" variant="relOutline" onClick={() => { setError(""); setDevolviendo(true); }}>
                <Undo2 aria-hidden="true" />
                Devolver
              </Button>
            </>
          ) : null}
          {flujo.estado === "vigente" && permisos.elaborar ? (
            <Button type="button" variant="relOutline" onClick={() => { setError(""); setVersionando(true); }}>
              <FilePlus2 aria-hidden="true" />
              Crear una versión nueva
            </Button>
          ) : null}
        </div>
      ) : null}

      <PanelFirma
        abierto={firmando}
        alCerrar={() => setFirmando(false)}
        documento={{ codigo: doc.codigo, titulo: doc.titulo, version: String(doc.numero) }}
        rol={turno === "reviso" ? "Revisó" : "Aprobó"}
        acuerdo={ACUERDO}
        sinCodigo={!config.requiere_firma}
        verbo={config.requiere_firma ? undefined : `${verbo} versión ${doc.numero}`}
        listoExtra={constanciaLista}
        ocupado={ocupado}
        aviso={aviso}
        error={config.requiere_firma ? error : undefined}
        alPedirCodigo={() => void pedirCodigo()}
        alFirmar={(codigo) => void firmar(codigo)}
      >
        <div className="space-y-3">
          {!config.requiere_firma && error ? <Aviso titulo="No se pudo">{error}</Aviso> : null}
          {necesitaConstancia ? (
            <>
              <Aviso tono="info" titulo="Aprobación externa">
                Registra quién aprobó fuera de la empresa. El sistema guarda esta constancia; no verifica a la entidad.
              </Aviso>
              {(
                [
                  ["entidad", "Entidad que aprobó"],
                  ["nombre", "Persona que aprobó"],
                  ["referencia", "Referencia (acta, radicado u oficio)"],
                ] as const
              ).map(([clave, etiqueta]) => (
                <Campo key={clave} id={`externa-${clave}`} etiqueta={etiqueta} obligatorio>
                  <Input id={`externa-${clave}`} maxLength={clave === "referencia" ? 200 : 160} value={externa[clave]} onChange={(e) => setExterna({ ...externa, [clave]: e.target.value })} />
                </Campo>
              ))}
            </>
          ) : null}
        </div>
      </PanelFirma>

      <DialogoCasa
        abierto={devolviendo}
        alCerrar={() => !ocupado && setDevolviendo(false)}
        antetitulo="Devolver el documento"
        titulo="¿Qué hay que corregir?"
        descripcion="Vuelve a borrador para que quien lo elaboró lo ajuste. Queda registrado con tu nombre."
        ancho="sm"
        acciones={
          <>
            <Button type="button" variant="relGhost" disabled={ocupado} onClick={() => setDevolviendo(false)}>Cancelar</Button>
            <Button type="button" variant="rel" disabled={ocupado || motivo.trim().length < 10} onClick={() => void devolver()}>
              {ocupado ? "Devolviendo…" : "Devolver"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {error ? <Aviso titulo="No se pudo">{error}</Aviso> : null}
          <Campo id="motivo-devolucion" etiqueta="Motivo" obligatorio ayuda="Al menos 10 caracteres.">
            <Textarea id="motivo-devolucion" rows={4} maxLength={1000} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </Campo>
        </div>
      </DialogoCasa>

      <DialogoCasa
        abierto={versionando}
        alCerrar={() => !ocupado && setVersionando(false)}
        antetitulo="Nueva versión"
        titulo="¿Qué va a cambiar?"
        descripcion="La versión vigente sigue en uso hasta que la nueva se apruebe. Parte del mismo contenido."
        ancho="sm"
        acciones={
          <>
            <Button type="button" variant="relGhost" disabled={ocupado} onClick={() => setVersionando(false)}>Cancelar</Button>
            <Button type="button" variant="rel" disabled={ocupado || cambios.trim().length < 10} onClick={() => void nuevaVersion()}>
              {ocupado ? "Creando…" : "Crear versión"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {error ? <Aviso titulo="No se pudo">{error}</Aviso> : null}
          <Campo id="cambios-version" etiqueta="Qué cambia" obligatorio ayuda="Al menos 10 caracteres. Queda en el control de cambios.">
            <Textarea id="cambios-version" rows={3} maxLength={1000} value={cambios} onChange={(e) => setCambios(e.target.value)} />
          </Campo>
        </div>
      </DialogoCasa>
    </Caja>
  );
}
