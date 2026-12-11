// La hoja imprimible de una versión de un documento, siempre «COPIA NO CONTROLADA».
//
// La marca de agua, el pie y el QR no se pueden quitar desde la pantalla: la hoja que sale
// impresa dice que solo vale lo que dice la página de verificación.
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  datosAutomaticos, obtenerDocumento, obtenerVerificacion, type DocumentoDetalle, type VerificacionVersion,
} from "@/services/documentosService";
import { BotonVolver } from "@/shared/ui/BotonVolver";
import { Caja } from "@/shared/ui/Caja";
import { EditorDocumento, type DatoAutomatico } from "@/shared/ui/EditorDocumento";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { ESTADO_DOCUMENTO } from "@/shared/ui/EncabezadoDocumento";

export default function CopiaImpresaPage({ base }: { base: string }) {
  const { documentoId = "" } = useParams();
  const [params] = useSearchParams();
  const numero = Number(params.get("numero")) || undefined;
  const [datos, setDatos] = useState<{ doc: DocumentoDetalle; ver: VerificacionVersion; auto: DatoAutomatico[] } | null>(null);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    setError("");
    obtenerDocumento(documentoId, numero)
      .then(async (doc) => ({
        doc,
        ver: await obtenerVerificacion(doc.id, doc.actual.numero),
        // Los datos automáticos solo rellenan huecos: si fallan, la hoja sale igual.
        auto: await datosAutomaticos().catch(() => [] as DatoAutomatico[]),
      }))
      .then((d) => vigente && setDatos(d))
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [documentoId, numero, intento]);

  if (error) return <ErrorDeCarga mensaje={error} reintentar={() => setIntento((n) => n + 1)} />;
  if (!datos) return <p role="status" className="text-sm text-rel-muted">Preparando la copia…</p>;
  const { doc, ver } = datos;
  const v = doc.actual;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <BotonVolver a={`${base}/${doc.id}`}>Volver al documento</BotonVolver>
        <Button type="button" variant="rel" onClick={() => window.print()}>
          <Printer aria-hidden="true" />
          Imprimir o guardar como PDF
        </Button>
      </div>
      <p className="text-sm text-rel-muted print:hidden">
        Toda hoja impresa sale marcada como copia no controlada. El QR lleva a una página que dice si esta versión sigue vigente.
      </p>

      <Caja como="article" papel="panel" className="hoja-documento relative mx-auto w-full max-w-3xl text-rel-dark print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        {/* Marca de agua: solo existe al imprimir y se repite en cada página (ver index.css). */}
        <div aria-hidden="true" className="marca-copia">
          <span>Copia no controlada</span>
        </div>

        <header className="relative z-10 border-b border-rel-border pb-4">
          <p className="text-xs font-bold uppercase tracking-wide text-rel-muted">{doc.empresa_nombre}</p>
          <h1 className="mt-1 font-rel-heading text-2xl font-bold">{v.titulo}</h1>
          <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
            <div><dt className="text-xs text-rel-muted">Código</dt><dd className="font-semibold">{doc.codigo}</dd></div>
            <div><dt className="text-xs text-rel-muted">Versión</dt><dd className="font-semibold">{v.numero}</dd></div>
            <div><dt className="text-xs text-rel-muted">Estado al imprimir</dt><dd className="font-semibold">{ESTADO_DOCUMENTO[v.estado].texto}</dd></div>
            <div><dt className="text-xs text-rel-muted">Última actualización</dt><dd className="font-semibold">{new Date(v.actualizado_en).toLocaleDateString("es-CO")}</dd></div>
          </dl>
        </header>

        <div className="relative z-10 mt-6 space-y-6">
          {doc.actual.secciones.map((s) => (
            <section key={s.id} className="break-inside-avoid-page">
              <h2 className="font-rel-heading text-lg font-bold">{s.titulo}</h2>
              <EditorDocumento valor={s.contenido} etiqueta={s.titulo} datos={datos.auto} soloLectura />
            </section>
          ))}
        </div>

        <footer className="relative z-10 mt-8 flex items-center gap-4 border-t border-rel-border pt-4">
          <img src={ver.qr} alt={`Código QR para verificar la copia ${ver.documento} versión ${ver.numero}`} className="size-24 shrink-0" />
          <div className="text-sm">
            <p className="font-bold uppercase tracking-wide">Copia no controlada</p>
            <p>Impresa el {new Date().toLocaleDateString("es-CO")}. Solo vale la versión vigente.</p>
            <p>Verifícala en <span className="break-all font-mono text-xs">{ver.url}</span></p>
          </div>
        </footer>
      </Caja>
    </div>
  );
}
