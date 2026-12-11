// La evidencia se copia literalmente; el servidor valida el fragmento y la revisión esperada.
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Aviso } from "@/shared/ui/Aviso";
import { Campo } from "@/shared/ui/Campo";
import { CampoTexto } from "@/shared/ui/CampoTexto";
import { Casilla } from "@/shared/ui/Casilla";
import { Desplegable } from "@/shared/ui/Desplegable";
import { Cargando } from "@/features/participacion/Estados";
import { NOMBRES_TONO } from "./AnalisisComentarios";
import { obtenerRevisionComentario, guardarRevisionComentario, errorRevisionComentario,
  type RevisionComentario as DatosRevision, type DetalleRevision, type TonoComentario, type IntencionComentario } from "@/services/cxComentariosService";

const INTENCIONES: [IntencionComentario, string][] = [["SUGERENCIA", "Sugerencia"], ["INCONFORMIDAD", "Inconformidad"], ["FELICITACION", "Felicitación"], ["SOLICITUD", "Solicitud"], ["OTRA", "Otra"]];

export function RevisionComentario({ id, alGuardar }: { id: string; alGuardar: () => void }) {
  const [detalle, setDetalle] = useState<DetalleRevision | null>(null);
  const [datos, setDatos] = useState<DatosRevision | null>(null);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const [recarga, setRecarga] = useState(0);
  function actualizar(nuevos: DatosRevision) { setDatos(nuevos); setGuardado(false); }
  useEffect(() => {
    let vigente = true;
    setError(""); setDetalle(null); setDatos(null); setGuardado(false);
    obtenerRevisionComentario(id).then(d => { if (vigente) {
      setDetalle(d);
      const { puede_revisar: _puede, metodo: _metodo, ...revision } = d;
      setDatos(revision);
    } }).catch(e => { if (vigente) setError(errorRevisionComentario(e)); });
    return () => { vigente = false; };
  }, [id, recarga]);
  if (!detalle || !datos) return error ? <Aviso tono="atencion" titulo="Revisión no disponible" acciones={<Button variant="relOutline" onClick={() => setRecarga(n => n + 1)}>Recargar revisión</Button>}>{error}</Aviso> : <Cargando etiqueta="Cargando la revisión…" />;
  const editable = detalle.puede_revisar && !guardando;
  async function guardar() {
    if (!datos || !editable) return;
    setGuardando(true); setError(""); setGuardado(false);
    try {
      await guardarRevisionComentario(id, datos);
      actualizar({ ...datos, revision_esperada: datos.revision_esperada + 1 });
      setGuardado(true); alGuardar();
    } catch (e) { setError(errorRevisionComentario(e)); }
    finally { setGuardando(false); }
  }
  return <div className="mt-6 space-y-5 border-t border-rel-border pt-5">
    <h3 className="font-heading text-base font-bold text-rel-dark">Revisión con evidencia</h3>
    <p className="text-sm text-rel-muted">Revisión {datos.revision_esperada || "pendiente"} · humana. Copia fragmentos exactos del comentario. No diagnostiques emociones ni atribuyas causas que la persona no declaró.</p>
    {!detalle.puede_revisar && <Aviso tono="info" titulo="Solo lectura">Necesitas el permiso de revisión de comentarios para guardar clasificaciones.</Aviso>}
    <Campo id="revision-tono" etiqueta="Tono general"><Desplegable disabled={!editable} value={datos.tono} onChange={e => { actualizar({ ...datos, tono: e.target.value as TonoComentario }); setGuardado(false); }}>
      {Object.entries(NOMBRES_TONO).map(([valor, nombre]) => <option key={valor} value={valor}>{nombre}</option>)}
    </Desplegable></Campo>
    <fieldset disabled={!editable} className="space-y-4"><legend className="mb-3 text-sm font-semibold text-rel-dark">Aspectos y evidencia</legend>
      {datos.aspectos.map((a, i) => <div key={i} className="space-y-3 rounded-rel-card border border-rel-border p-4">
        <Campo id={`tema-${i}`} etiqueta={`Tema ${i + 1}`}><Input maxLength={80} value={a.tema} onChange={e => actualizar({ ...datos, aspectos: datos.aspectos.map((v, j) => j === i ? { ...v, tema: e.target.value } : v) })} /></Campo>
        <Campo id={`tono-${i}`} etiqueta={`Tono del aspecto ${i + 1}`}><Desplegable value={a.tono} onChange={e => actualizar({ ...datos, aspectos: datos.aspectos.map((v, j) => j === i ? { ...v, tono: e.target.value as TonoComentario } : v) })}>
          {Object.entries(NOMBRES_TONO).map(([valor, nombre]) => <option key={valor} value={valor}>{nombre}</option>)}
        </Desplegable></Campo>
        <CampoTexto id={`evidencia-${i}`} etiqueta={`Evidencia del aspecto ${i + 1}`} valor={a.evidencia} maxCaracteres={1000}
          alCambiar={evidencia => actualizar({ ...datos, aspectos: datos.aspectos.map((v, j) => j === i ? { ...v, evidencia } : v) })} ayuda="Fragmento literal del comentario recibido." />
        <Button type="button" variant="relOutline" size="sm" onClick={() => actualizar({ ...datos, aspectos: datos.aspectos.filter((_, j) => j !== i) })}>Quitar aspecto {i + 1}</Button>
      </div>)}
      {detalle.puede_revisar && <Button type="button" variant="relOutline" disabled={datos.aspectos.length >= 8} onClick={() => actualizar({ ...datos, aspectos: [...datos.aspectos, { tema: "", tono: "NO_CONCLUYENTE", evidencia: "" }] })}>Agregar aspecto</Button>}
    </fieldset>
    <fieldset disabled={!editable}><legend className="text-sm font-semibold text-rel-dark">Intenciones expresadas</legend>
      {INTENCIONES.map(([valor, nombre]) => <Casilla key={valor} etiqueta={nombre} marcada={datos.intenciones.includes(valor)} alCambiar={marca => actualizar({ ...datos, intenciones: marca ? [...datos.intenciones, valor] : datos.intenciones.filter(v => v !== valor) })} />)}
    </fieldset>
    <CampoTexto id="sugerencia" etiqueta="Sugerencia explícita (opcional)" maxCaracteres={1000} valor={datos.sugerencia_explicita ?? ""} deshabilitado={!editable}
      alCambiar={valor => actualizar({ ...datos, sugerencia_explicita: valor || null })} ayuda="Solo una propuesta escrita por la persona. Se valida contra el texto original." />
    {error && <Aviso tono="atencion" titulo="No se guardó la revisión" acciones={<Button variant="relOutline" onClick={() => setRecarga(n => n + 1)}>Descartar cambios y recargar</Button>}>{error}</Aviso>}
    {guardado && <Aviso tono="exito" titulo="Revisión guardada">El análisis se actualizó con esta revisión.</Aviso>}
    {detalle.puede_revisar && <Button variant="rel" disabled={guardando} onClick={guardar}>{guardando ? "Guardando…" : "Guardar revisión"}</Button>}
  </div>;
}
