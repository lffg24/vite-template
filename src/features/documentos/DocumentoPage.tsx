// Un documento: encabezado calculado, contenido por secciones e historial.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useBlocker, useParams } from "react-router-dom";
import { Eye, PencilLine, Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAutoguardado, type EstadoGuardado } from "@/hooks/useAutoguardado";
import type { ErrorDePeticion } from "@/lib/pedir";
import {
  datosAutomaticos,
  guardarBorrador,
  obtenerDocumento,
  obtenerFlujo,
  obtenerPermisosDocumentos,
  type DocumentoDetalle,
  type FlujoDocumento as FlujoDeDocumento,
  type PermisosDocumentos,
} from "@/services/documentosService";
import { Aviso } from "@/shared/ui/Aviso";
import { BotonVolver } from "@/shared/ui/BotonVolver";
import { Caja } from "@/shared/ui/Caja";
import { Campo } from "@/shared/ui/Campo";
import { DialogoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import type { DatoAutomatico } from "@/shared/ui/EditorDocumento";
import { ESTADO_DOCUMENTO, EncabezadoDocumento } from "@/shared/ui/EncabezadoDocumento";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { EsqueletoDetalle } from "@/shared/ui/EsqueletoPantalla";
import { FlujoDocumento } from "./FlujoDocumento";
import { Pestanas } from "@/shared/ui/Pestanas";
import { SeccionesDocumento, type SeccionDocumento } from "@/shared/ui/SeccionesDocumento";

type Pestana = "contenido" | "cambios";

const MENSAJE: Record<EstadoGuardado, string> = {
  "sin-cambios": "Sin cambios por guardar",
  pendiente: "Cambios sin guardar…",
  guardando: "Guardando…",
  guardado: "Borrador guardado",
  error: "No se pudo guardar",
  conflicto: "Sin guardar",
};

export default function DocumentoPage({ base }: { base: string }) {
  const { documentoId = "" } = useParams();
  const [cargado, setCargado] = useState<{ doc: DocumentoDetalle; datos: DatoAutomatico[]; elabora: boolean; flujo: FlujoDeDocumento | null; permisos: PermisosDocumentos; vez: number } | null>(null);
  const [error, setError] = useState("");
  const [vez, setVez] = useState(0);

  useEffect(() => {
    let vigente = true;
    setError("");
    setCargado(null);
    Promise.all([
      obtenerDocumento(documentoId).then(async (doc) => ({
        doc,
        // El flujo y los permisos solo adornan: si fallan, el documento se lee igual.
        flujo: await obtenerFlujo(doc.id, doc.actual.numero).catch(() => null),
        permisos: await obtenerPermisosDocumentos().catch(() => null),
      })),
      // Solo quien elabora puede pedirlos: si el servidor lo niega, la pantalla
      // queda de lectura. Cualquier otro fallo se muestra como tal.
      datosAutomaticos().then(
        (datos) => ({ datos, elabora: true }),
        (e: ErrorDePeticion) => {
          if (e.status !== 403) throw e;
          return { datos: [] as DatoAutomatico[], elabora: false };
        },
      ),
    ])
      .then(([base, acceso]) =>
        vigente &&
        setCargado({
          doc: base.doc,
          flujo: base.flujo,
          permisos: base.permisos ?? { elaborar: acceso.elabora, revisar: false, aprobar: false, configurar: false },
          ...acceso,
          vez,
        }),
      )
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [documentoId, vez]);

  if (error) {
    return (
      <div className="space-y-4">
        <BotonVolver a={base}>Documentos</BotonVolver>
        <ErrorDeCarga mensaje={error} reintentar={() => setVez((n) => n + 1)} />
      </div>
    );
  }
  if (!cargado) return <EsqueletoDetalle />;
  // La clave reinicia el estado al cambiar de documento o al recargar.
  return (
    <Documento
      key={`${cargado.doc.id}-${cargado.vez}`}
      base={base}
      doc={cargado.doc}
      datos={cargado.datos}
      elabora={cargado.elabora}
      flujo={cargado.flujo}
      permisos={cargado.permisos}
      recargar={() => setVez((n) => n + 1)}
    />
  );
}

function Documento({
  base,
  doc,
  datos,
  elabora,
  flujo,
  permisos,
  recargar,
}: {
  base: string;
  doc: DocumentoDetalle;
  datos: DatoAutomatico[];
  elabora: boolean;
  flujo: FlujoDeDocumento | null;
  permisos: PermisosDocumentos;
  recargar: () => void;
}) {
  const editable = elabora && doc.actual.estado === "borrador";
  const [titulo, setTitulo] = useState(doc.actual.titulo);
  const [secciones, setSecciones] = useState<SeccionDocumento[]>(doc.actual.secciones);
  const [cambios, setCambios] = useState(doc.actual.cambios ?? "");
  const [pestana, setPestana] = useState<Pestana>("contenido");
  const [vista, setVista] = useState(false);
  const borrador = useRef({ titulo, secciones, cambios });
  const revision = useRef(doc.actual.revision);
  const descartar = useRef(false);

  const guardar = useCallback(async () => {
    const actual = borrador.current;
    if (!actual.titulo.trim()) throw new Error("El título no puede quedar vacío.");
    const respuesta = await guardarBorrador(doc.id, {
      revision: revision.current,
      titulo: actual.titulo.trim(),
      secciones: actual.secciones,
      cambios: actual.cambios.trim() || null,
    });
    revision.current = respuesta.revision;
  }, [doc.id]);
  const auto = useAutoguardado(guardar);

  const cambiar = (parte: Partial<typeof borrador.current>) => {
    borrador.current = { ...borrador.current, ...parte };
    auto.marcar();
  };

  // Al salir con cambios se intenta guardar; solo si no se puede, se pregunta.
  const salida = useBlocker(useCallback(() => !descartar.current && auto.hayPendientes(), [auto.hayPendientes]));
  const [preguntar, setPreguntar] = useState(false);
  useEffect(() => {
    if (salida.state !== "blocked") return;
    void auto.guardarAhora().then((bien) => (bien ? salida.proceed() : setPreguntar(true)));
  }, [salida.state]);

  const editando = editable && !vista;
  const estado = doc.actual.estado;
  const version = String(doc.actual.numero);
  // Solo una versión aprobada se puede imprimir: la vigente, o la última que lo fue.
  const versionImprimible =
    doc.versiones.find((v) => v.estado === "vigente") ?? doc.versiones.find((v) => v.estado === "obsoleto") ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BotonVolver a={base}>Documentos</BotonVolver>
        {editable ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-rel-muted" role="status">
              {MENSAJE[auto.estado]}
            </span>
            <Button type="button" variant="relOutline" onClick={() => setVista(!vista)} aria-pressed={vista}>
              {vista ? <PencilLine aria-hidden="true" /> : <Eye aria-hidden="true" />}
              {vista ? "Seguir editando" : "Vista previa"}
            </Button>
          </div>
        ) : null}
      </div>

      {auto.estado === "conflicto" ? (
        <Aviso
          titulo="Este borrador cambió mientras lo editabas"
          acciones={
            <Button type="button" variant="relOutline" size="sm" onClick={() => { descartar.current = true; recargar(); }}>
              Cargar la versión guardada
            </Button>
          }
        >
          {auto.error} Tus cambios no se guardaron: copia lo que quieras conservar antes de cargar.
        </Aviso>
      ) : auto.estado === "error" ? (
        <Aviso
          titulo="No se pudo guardar"
          acciones={
            <Button type="button" variant="relOutline" size="sm" onClick={() => void auto.guardarAhora()}>
              Reintentar
            </Button>
          }
        >
          {auto.error}
        </Aviso>
      ) : null}

      <EncabezadoDocumento
        empresa={doc.empresa_nombre}
        sistema={doc.sistema_etiqueta}
        tipo={doc.tipo_etiqueta}
        titulo={titulo || "Sin título"}
        codigo={doc.codigo}
        version={version}
        estado={estado}
        clasificacion={doc.clasificacion_etiqueta}
      />

      {versionImprimible ? (
        <div className="flex justify-end">
          <Button asChild type="button" variant="relOutline">
            <Link to={`${base}/${doc.id}/imprimir?numero=${versionImprimible.numero}`}>
              <Printer aria-hidden="true" />
              Imprimir copia (versión {versionImprimible.numero})
            </Link>
          </Button>
        </div>
      ) : null}

      {editando ? (
        <Caja papel="panel" className="grid gap-4 lg:grid-cols-2">
          <Campo id="documento-titulo" etiqueta="Título" obligatorio>
            <Input
              id="documento-titulo"
              value={titulo}
              maxLength={160}
              onChange={(e) => {
                setTitulo(e.target.value);
                cambiar({ titulo: e.target.value });
              }}
            />
          </Campo>
          {doc.actual.numero > 1 ? (
            <Campo id="documento-cambios" etiqueta="Qué cambia en esta versión">
              <Input
                id="documento-cambios"
                value={cambios}
                maxLength={1000}
                onChange={(e) => {
                  setCambios(e.target.value);
                  cambiar({ cambios: e.target.value });
                }}
              />
            </Campo>
          ) : null}
        </Caja>
      ) : null}

      {flujo ? (
        <FlujoDocumento
          doc={{ id: doc.id, codigo: doc.codigo, titulo: titulo || doc.actual.titulo, numero: doc.actual.numero }}
          flujo={flujo}
          permisos={permisos}
          antesDeEnviar={async () => {
            if (!auto.hayPendientes()) return true;
            const bien = await auto.guardarAhora();
            if (bien) descartar.current = true;
            return bien;
          }}
          alCambiar={() => {
            descartar.current = true;
            recargar();
          }}
        />
      ) : null}

      <Pestanas<Pestana>
        etiqueta="Partes del documento"
        valor={pestana}
        alCambiar={setPestana}
        pestanas={[
          { id: "contenido", nombre: "Contenido", cuenta: secciones.length },
          { id: "cambios", nombre: "Cambios", cuenta: doc.versiones.length },
        ]}
      >
        {pestana === "contenido" ? (
          <div className="pt-4">
            <SeccionesDocumento
              secciones={secciones}
              datos={datos}
              soloLectura={!editando}
              pie={estado === "vigente" ? "Copia no controlada si se imprime o descarga" : estado === "obsoleto" ? "Documento obsoleto" : "Sin aprobar"}
              alCambiar={(nuevas) => {
                setSecciones(nuevas);
                cambiar({ secciones: nuevas });
              }}
            />
          </div>
        ) : (
          <ol className="space-y-3 pt-4" aria-label="Control de cambios">
            {doc.versiones.map((v) => (
              <li key={v.numero}>
                <Caja papel="fila" aire="ajustado" className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <p className="text-sm font-semibold text-rel-dark">Versión {v.numero}</p>
                  <p className="min-w-40 flex-1 text-sm text-rel-muted">{v.cambios || (v.numero === 1 ? "Creación del documento." : "Sin descripción todavía.")}</p>
                  <p className="text-xs text-rel-muted">{ESTADO_DOCUMENTO[v.estado].texto}</p>
                </Caja>
              </li>
            ))}
          </ol>
        )}
      </Pestanas>

      <DialogoConfirmacion
        abierto={preguntar}
        alCerrar={() => {
          setPreguntar(false);
          salida.reset?.();
        }}
        tono="peligro"
        titulo="Hay cambios sin guardar"
        descripcion={auto.error || "No pudimos guardarlos."}
        etiquetaConfirmar="Salir sin guardar"
        etiquetaCancelar="Quedarme"
        alConfirmar={() => {
          setPreguntar(false);
          salida.proceed?.();
        }}
      />
    </div>
  );
}
