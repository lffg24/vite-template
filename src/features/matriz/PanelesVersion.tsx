// Paneles de la matriz: organización de la empresa, versión nueva, participantes,
// comunicación al comité y la confirmación de publicar.
import { useState } from "react";

import { Input } from "@/components/ui/input";
import {
  abrirVersion,
  guardarConfiguracion,
  guardarParticipantes,
  registrarComunicacion,
  type ConfiguracionMatriz,
  type DefinicionMatriz,
  type Motivo,
  type Revision,
} from "@/services/matrizService";
import { Aviso } from "@/shared/ui/Aviso";
import { Campo } from "@/shared/ui/Campo";
import { DatePicker, isoLocal } from "@/shared/ui/DatePicker";
import { Desplegable } from "@/shared/ui/Desplegable";
import { DialogoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";

export const nombreDelMotivo = (motivos: DefinicionMatriz["motivos_revision"], codigo: Motivo) =>
  codigo === "inicial" ? "Primera versión" : motivos.find((m) => m.codigo === codigo)?.nombre ?? codigo;

type Cierre = { alCerrar: () => void; alCambiar: () => Promise<unknown> };

export function PanelConfiguracion({ base, actual, alCerrar, alCambiar }: Cierre & { base: string; actual: ConfiguracionMatriz }) {
  const [c, setC] = useState(actual);
  const lista = <K extends "alcance" | "agrupacion" | "sin_responsable">(id: K, etiqueta: string, ayuda: string, opciones: [ConfiguracionMatriz[K], string][]) => (
    <Campo id={id} etiqueta={etiqueta} ayuda={ayuda} obligatorio>
      <Desplegable id={id} value={c[id]} onChange={(e) => setC((x) => ({ ...x, [id]: e.target.value }))}>
        {opciones.map(([valor, nombre]) => <option key={valor} value={valor}>{nombre}</option>)}
      </Desplegable>
    </Campo>
  );
  return (
    <PanelEdicion
      abierto
      titulo="Cómo se organiza la matriz"
      descripcion="Aplica a esta empresa."
      completo
      alCerrar={alCerrar}
      alGuardar={async () => {
        await guardarConfiguracion(base, c);
        await alCambiar();
      }}
      alGuardado={alCerrar}
    >
      {lista("alcance", "Alcance", "No se puede cambiar cuando ya hay matrices.", [["empresa", "Una matriz para la empresa"], ["centro", "Una por centro de trabajo"]])}
      {lista("agrupacion", "Cómo se agrupan las filas", "Cada fila siempre dice su centro de trabajo.", [["proceso", "Por proceso"], ["area", "Por área"], ["ambos", "Por proceso y área"]])}
      <Campo id="aprobacion" etiqueta="Aprobación antes de publicar" ayuda="La norma no la exige para esta matriz." obligatorio>
        <Desplegable id="aprobacion" value={c.requiere_aprobacion ? "si" : "no"} onChange={(e) => setC((x) => ({ ...x, requiere_aprobacion: e.target.value === "si" }))}>
          <option value="no">Sin aprobación: publica quien la elabora</option>
          <option value="si">Con aprobación de quien la empresa designe</option>
        </Desplegable>
      </Campo>
      {lista("sin_responsable", "Riesgo prioritario sin responsable y fecha", "Un control sin responsable ni fecha no tiene quién lo haga.", [["advierte", "Advertir y dejar publicar"], ["bloquea", "No dejar publicar"]])}
      <Campo id="residual" etiqueta="Riesgo residual" ayuda="El que queda después de los controles. No reemplaza al riesgo inicial." obligatorio>
        <Desplegable id="residual" value={c.riesgo_residual ? "si" : "no"} onChange={(e) => setC((x) => ({ ...x, riesgo_residual: e.target.value === "si" }))}>
          <option value="no">No se valora</option>
          <option value="si">Se valora en cada fila</option>
        </Desplegable>
      </Campo>
    </PanelEdicion>
  );
}

export function PanelNuevaVersion({
  base,
  matrizId,
  motivos,
  alCerrar,
  alCambiar,
}: Cierre & { base: string; matrizId: string; motivos: DefinicionMatriz["motivos_revision"] }) {
  const [motivo, setMotivo] = useState<Motivo>(motivos[0].codigo);
  const [participantes, setParticipantes] = useState("");
  return (
    <PanelEdicion
      abierto
      titulo="Nueva versión"
      descripcion="Copia la vigente a un borrador. La vigente sigue igual hasta publicar."
      textoGuardar="Crear borrador"
      completo
      alCerrar={alCerrar}
      alGuardar={async () => {
        await abrirVersion(base, matrizId, motivo, participantes.trim() || null);
        await alCambiar();
      }}
      alGuardado={alCerrar}
    >
      <Campo id="motivo" etiqueta="Por qué se actualiza" obligatorio>
        <Desplegable id="motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)}>
          {motivos.map((m) => <option key={m.codigo} value={m.codigo}>{m.nombre}</option>)}
        </Desplegable>
      </Campo>
      <Campo id="participantes" etiqueta="Quiénes participan" ayuda="Por ejemplo: vigía o COPASST y personal del área.">
        <Input id="participantes" maxLength={1000} value={participantes} onChange={(e) => setParticipantes(e.target.value)} />
      </Campo>
    </PanelEdicion>
  );
}

export function PanelParticipantes({ base, matrizId, actual, alCerrar, alCambiar }: Cierre & { base: string; matrizId: string; actual: string }) {
  const [participantes, setParticipantes] = useState(actual);
  return (
    <PanelEdicion
      abierto
      titulo="Quiénes participan"
      completo
      alCerrar={alCerrar}
      alGuardar={async () => {
        await guardarParticipantes(base, matrizId, participantes.trim() || null);
        await alCambiar();
      }}
      alGuardado={alCerrar}
    >
      <Campo id="participantes" etiqueta="Participantes" ayuda="Por ejemplo: vigía o COPASST y personal del área.">
        <Input id="participantes" maxLength={1000} value={participantes} onChange={(e) => setParticipantes(e.target.value)} />
      </Campo>
    </PanelEdicion>
  );
}

export function PanelComunicacion({ base, matrizId, alCerrar, alCambiar }: Cierre & { base: string; matrizId: string }) {
  const [fecha, setFecha] = useState("");
  const [url, setUrl] = useState("");
  const [nota, setNota] = useState("");
  return (
    <PanelEdicion
      abierto
      titulo="Informar al COPASST o vigía"
      descripcion="Registra cuándo se informó y dónde está el soporte."
      completo={Boolean(fecha && url.trim())}
      alCerrar={alCerrar}
      alGuardar={async () => {
        await registrarComunicacion(base, matrizId, { fecha, soporte_url: url.trim(), nota: nota.trim() || null });
        await alCambiar();
      }}
      alGuardado={alCerrar}
    >
      <DatePicker id="fecha-comunicacion" label="Fecha en que se informó" required max={isoLocal(new Date())} value={fecha} onChange={setFecha} />
      <Campo id="soporte" etiqueta="Dirección del acta o soporte" obligatorio ayuda="Debe empezar por https://">
        <Input id="soporte" type="url" maxLength={2000} value={url} onChange={(e) => setUrl(e.target.value)} />
      </Campo>
      <Campo id="nota" etiqueta="Nota">
        <Input id="nota" maxLength={500} value={nota} onChange={(e) => setNota(e.target.value)} />
      </Campo>
    </PanelEdicion>
  );
}

export function DialogoPublicar({
  revision,
  enviar,
  ocupado,
  alCerrar,
  alConfirmar,
}: {
  revision: Revision;
  /** Con aprobación, quien elabora envía en lugar de publicar. */
  enviar: boolean;
  ocupado: boolean;
  alCerrar: () => void;
  alConfirmar: () => void;
}) {
  const bloqueada = revision.bloqueos.length > 0;
  const lista = [...revision.bloqueos, ...revision.advertencias];
  return (
    <DialogoConfirmacion
      abierto
      alCerrar={alCerrar}
      titulo={bloqueada ? "Falta corregir antes de publicar" : enviar ? "Enviar a aprobación" : "Publicar esta versión"}
      descripcion={bloqueada ? "Corrige esto en el borrador." : "Una versión publicada no se edita: para cambiarla se abre otra."}
      etiquetaConfirmar={enviar ? "Enviar" : "Publicar"}
      ocupado={ocupado}
      etiquetaOcupado="Guardando…"
      confirmarDeshabilitado={bloqueada}
      alConfirmar={alConfirmar}
    >
      <ul className="space-y-2">
        {lista.map((a) => (
          <li key={a.codigo}>
            <Aviso tono={revision.bloqueos.includes(a) ? "peligro" : "atencion"}>
              {a.mensaje}
              {a.filas.length ? ` (${a.filas.length})` : ""}
            </Aviso>
          </li>
        ))}
      </ul>
      {lista.length ? null : <p className="text-rel-muted">Nada que advertir.</p>}
    </DialogoConfirmacion>
  );
}
