// Lo que respalda un requisito: sus enlaces, la declaración de «No aplica» y su
// historial. Cada acción se guarda al momento.
import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  agregarSoporte,
  agregarSoporteDocumento,
  listarDocumentosVigentes,
  type DocumentoVigente,
  guardarMarca,
  obtenerHistorial,
  retirarSoporte,
  type HechoHistorial,
  type RequisitoMapa,
  type Soporte,
} from "@/services/cumplimientoService";
import { Aviso } from "@/shared/ui/Aviso";
import { Campo } from "@/shared/ui/Campo";
import { Desplegable } from "@/shared/ui/Desplegable";
import { ListaEnlaces } from "@/shared/ui/ListaEnlaces";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { SeccionPlegable } from "@/shared/ui/SeccionPlegable";

export const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" });

const HECHO: Record<HechoHistorial["hecho"], string> = {
  listo: "Marcó como listo",
  pendiente: "Volvió a pendiente",
  no_aplica: "Declaró que no aplica",
  soporte_agregado: "Agregó el enlace",
  soporte_retirado: "Retiró el enlace",
};

const enlaceDe = (rutaDocumentos?: string) => (s: Soporte) => {
  const base = { id: s.id, titulo: s.titulo };
  if (!s.documento) return { ...base, url: s.url ?? undefined, detalle: `Agregado el ${fecha(s.creado_en)}` };
  const estado = s.documento.vigente ? `versión ${s.documento.version} vigente` : "ya no tiene versión vigente";
  return {
    ...base,
    interno: rutaDocumentos ? { ruta: `${rutaDocumentos}/${s.documento.id}` } : undefined,
    detalle: `${s.documento.codigo} · ${estado} · Agregado el ${fecha(s.creado_en)}`,
  };
};

export function PanelRequisito({
  base,
  anio,
  requisito,
  puedeMarcar,
  alCerrar,
  alCambiar,
  rutaDocumentos,
}: {
  /** Pantalla de documentos de este módulo; sin ella no se ofrece agregar un documento. */
  rutaDocumentos?: string;
  base: string;
  anio: number;
  requisito: RequisitoMapa;
  puedeMarcar: boolean;
  alCerrar: () => void;
  alCambiar: () => Promise<unknown>;
}) {
  const [titulo, setTitulo] = useState("");
  const [url, setUrl] = useState("");
  const [motivo, setMotivo] = useState("");
  const [documentos, setDocumentos] = useState<DocumentoVigente[]>([]);
  const [documentoId, setDocumentoId] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [historial, setHistorial] = useState<HechoHistorial[]>([]);
  const [errorHistorial, setErrorHistorial] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let vigente = true;
    setErrorHistorial("");
    obtenerHistorial(base, requisito.codigo, anio)
      .then((h) => vigente && setHistorial(h))
      .catch((e: Error) => vigente && setErrorHistorial(e.message));
    return () => {
      vigente = false;
    };
  }, [base, requisito.codigo, anio, version]);

  useEffect(() => {
    if (!puedeMarcar || !rutaDocumentos) return;
    let vigente = true;
    listarDocumentosVigentes(base)
      .then((d) => vigente && setDocumentos(d))
      .catch(() => vigente && setDocumentos([]));
    return () => {
      vigente = false;
    };
  }, [base, puedeMarcar, rutaDocumentos]);

  const hacer = async (accion: () => Promise<unknown>, alTerminar?: () => void) => {
    if (ocupado) return;
    setOcupado(true);
    setError("");
    try {
      await accion();
      alTerminar?.();
      await alCambiar();
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  const urlValida = /^https:\/\/\S+\.\S+/.test(url.trim());
  const agregar = (e: FormEvent) => {
    e.preventDefault();
    if (!titulo.trim() || !urlValida) return;
    void hacer(
      () => agregarSoporte(base, requisito.codigo, anio, titulo.trim(), url.trim()),
      () => {
        setTitulo("");
        setUrl("");
      },
    );
  };

  const agregarDocumento = (e: FormEvent) => {
    e.preventDefault();
    const doc = documentos.find((d) => d.id === documentoId);
    if (!doc) return;
    void hacer(
      () => agregarSoporteDocumento(base, requisito.codigo, anio, `${doc.codigo} · ${doc.titulo}`.slice(0, 160), doc.id),
      () => setDocumentoId(""),
    );
  };

  const enlace = enlaceDe(rutaDocumentos);
  const noAplica = requisito.estado === "no_aplica";

  return (
    <PanelLateral
      abierto
      alCerrar={alCerrar}
      antetitulo={`${requisito.codigo} · ${anio}`}
      titulo={requisito.titulo}
      descripcion={`Se demuestra con: ${requisito.se_demuestra_con}.`}
      acciones={
        <Button type="button" variant="relOutline" onClick={alCerrar}>
          Cerrar
        </Button>
      }
    >
      <div className="space-y-5">
        {error ? <Aviso titulo="No se guardó">{error}</Aviso> : null}

        <section className="space-y-3">
          <h3 className="text-sm font-bold text-rel-dark">Enlaces de {anio}</h3>
          {requisito.soportes.length ? (
            <ListaEnlaces
              enlaces={requisito.soportes.map(enlace)}
              ocupado={ocupado}
              alRetirar={puedeMarcar ? (id) => void hacer(() => retirarSoporte(base, id)) : undefined}
            />
          ) : (
            <p className="text-sm text-rel-muted">Este año todavía no tiene enlaces.</p>
          )}
          {puedeMarcar ? (
            <form onSubmit={agregar} className="space-y-3">
              <Campo id="soporte-titulo" etiqueta="Nombre del soporte" obligatorio ayuda="Cómo lo reconocerá quien audite.">
                <Input id="soporte-titulo" maxLength={160} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
              </Campo>
              <Campo
                id="soporte-enlace"
                etiqueta="Dirección donde está disponible"
                obligatorio
                ayuda="Empieza por https://. La plataforma no copia el contenido ni controla quién puede abrirlo. No enlaces historias clínicas."
              >
                <Input id="soporte-enlace" type="url" maxLength={2000} value={url} onChange={(e) => setUrl(e.target.value)} />
              </Campo>
              <Button type="submit" variant="rel" disabled={ocupado || !titulo.trim() || !urlValida}>
                Agregar enlace
              </Button>
            </form>
          ) : null}
          {puedeMarcar && rutaDocumentos ? (
            <form onSubmit={agregarDocumento} className="space-y-3 border-t border-rel-border pt-3">
              <Campo id="soporte-documento" etiqueta="O un documento del sistema" ayuda={documentos.length ? "Solo aparecen los que hoy tienen una versión vigente. Si deja de estar vigente, aquí se avisa." : "Todavía ningún documento tiene versión vigente."}>
                <Desplegable id="soporte-documento" value={documentoId} onChange={(e) => setDocumentoId(e.target.value)}>
                  <option value="">Elige un documento</option>
                  {documentos.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.codigo} · {d.titulo}
                    </option>
                  ))}
                </Desplegable>
              </Campo>
              <Button type="submit" variant="relOutline" disabled={ocupado || !documentoId}>
                Agregar documento
              </Button>
            </form>
          ) : null}
        </section>

        {requisito.soportes_anteriores.length ? (
          <section className="space-y-3">
            <h3 className="text-sm font-bold text-rel-dark">Enlaces de {anio - 1}, como referencia</h3>
            <ListaEnlaces enlaces={requisito.soportes_anteriores.map(enlace)} />
          </section>
        ) : null}

        {noAplica ? (
          <Aviso
            tono="info"
            titulo="Declarado como no aplica"
            acciones={
              puedeMarcar ? (
                <Button type="button" variant="relOutline" size="sm" disabled={ocupado} onClick={() => void hacer(() => guardarMarca(base, requisito.codigo, anio, "pendiente"))}>
                  Volver a pendiente
                </Button>
              ) : null
            }
          >
            {requisito.justificacion}
          </Aviso>
        ) : puedeMarcar ? (
          <SeccionPlegable titulo="No aplica a esta empresa" abiertaPorDefecto={false}>
            <div className="space-y-3">
              <Campo id="motivo-no-aplica" etiqueta="Por qué no aplica" obligatorio ayuda="Al menos diez caracteres. Queda quién lo declaró y cuándo.">
                <Input id="motivo-no-aplica" maxLength={1000} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
              </Campo>
              <Button
                type="button"
                variant="relOutline"
                disabled={ocupado || motivo.trim().length < 10}
                onClick={() => void hacer(() => guardarMarca(base, requisito.codigo, anio, "no_aplica", motivo.trim()), () => setMotivo(""))}
              >
                Declarar que no aplica
              </Button>
            </div>
          </SeccionPlegable>
        ) : null}

        <section className="space-y-2">
          <h3 className="text-sm font-bold text-rel-dark">Historial</h3>
          {errorHistorial ? <Aviso titulo="Sin historial">{errorHistorial}</Aviso> : null}
          {historial.length ? (
            <ol className="space-y-2">
              {historial.map((h) => (
                <li key={`${h.cuando}-${h.hecho}`} className="text-sm text-rel-dark">
                  <span className="font-semibold">{HECHO[h.hecho]}</span>
                  {h.detalle ? <span className="break-words">: {h.detalle}</span> : null}
                  <span className="block text-xs text-rel-muted">
                    {h.autor} · {fecha(h.cuando)}
                  </span>
                </li>
              ))}
            </ol>
          ) : errorHistorial ? null : (
            <p className="text-sm text-rel-muted">Nadie ha registrado nada en {anio}.</p>
          )}
        </section>
      </div>
    </PanelLateral>
  );
}
