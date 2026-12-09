// Alta de un documento: qué es, cómo se llama y con qué código queda.
import { useEffect, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import {
  crearDocumento,
  obtenerEsquema,
  obtenerPlantilla,
  siguienteCodigo,
  type NombrePieza,
  type Sigla,
} from "@/services/documentosService";
import { listarCentros, listarProcesos } from "@/services/estructuraService";
import { Caja } from "@/shared/ui/Caja";
import { Campo } from "@/shared/ui/Campo";
import { Desplegable } from "@/shared/ui/Desplegable";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";
import { SeccionPlegable } from "@/shared/ui/SeccionPlegable";

type Opcion = { id: string; codigo: string; nombre: string };

export function NuevoDocumentoPanel({
  siglas,
  sistemaSugerido,
  alCerrar,
  alCreado,
}: {
  siglas: Sigla[];
  /** Código del sistema del módulo que monta la pantalla. */
  sistemaSugerido?: string;
  alCerrar: () => void;
  alCreado: (id: string) => void;
}) {
  const primera = (clase: Sigla["clase"], preferido?: string) =>
    (siglas.find((s) => s.clase === clase && s.codigo === preferido) ?? siglas.find((s) => s.clase === clase))?.valor_id ?? "";
  const [datos, setDatos] = useState({
    sistema: primera("sistema", sistemaSugerido),
    tipo: primera("tipo", "PR"),
    titulo: "",
    proceso: "",
    centro: "",
    codigo: "",
    version: "1",
  });
  const [piezas, setPiezas] = useState<NombrePieza[]>([]);
  const [procesos, setProcesos] = useState<Opcion[]>([]);
  const [centros, setCentros] = useState<Opcion[]>([]);
  const [codigo, setCodigo] = useState("");
  const [secciones, setSecciones] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const creado = useRef("");

  // Proceso y centro solo se piden si el código de la empresa los lleva.
  useEffect(() => {
    let vigente = true;
    setError("");
    obtenerEsquema()
      .then(async (esquema) => {
        const nombres = esquema.piezas.map((p) => p.pieza);
        const [p, c] = await Promise.all([
          nombres.includes("proceso") ? listarProcesos({ activo: true }).then((r) => r.items) : [],
          nombres.includes("centro") ? listarCentros({ activo: true }).then((r) => r.items) : [],
        ]);
        if (!vigente) return;
        setPiezas(nombres);
        setProcesos(p);
        setCentros(c);
      })
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [intento]);

  useEffect(() => {
    let vigente = true;
    setSecciones([]);
    if (!datos.tipo) return;
    obtenerPlantilla(datos.tipo)
      .then((p) => vigente && setSecciones(p.secciones.map((s) => s.titulo)))
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, [datos.tipo]);

  const faltaDato = (piezas.includes("proceso") && !datos.proceso) || (piezas.includes("centro") && !datos.centro);

  useEffect(() => {
    let vigente = true;
    setCodigo("");
    if (!datos.sistema || !datos.tipo || faltaDato) return;
    siguienteCodigo({
      sistema_valor_id: datos.sistema,
      tipo_valor_id: datos.tipo,
      proceso_id: datos.proceso || undefined,
      centro_trabajo_id: datos.centro || undefined,
    })
      .then((r) => vigente && setCodigo(r.codigo))
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, [datos.sistema, datos.tipo, datos.proceso, datos.centro, faltaDato]);

  const poner = (clave: keyof typeof datos) => (e: { target: { value: string } }) =>
    setDatos((d) => ({ ...d, [clave]: e.target.value }));
  const propio = datos.codigo.trim();

  const lista = (id: "proceso" | "centro", etiqueta: string, opciones: Opcion[]) =>
    piezas.includes(id) ? (
      <Campo id={`nuevo-${id}`} etiqueta={etiqueta} obligatorio ayuda="El código de tu empresa lo incluye.">
        <Desplegable id={`nuevo-${id}`} value={datos[id]} onChange={poner(id)}>
          <option value="">Elige una opción</option>
          {opciones.map((o) => (
            <option key={o.id} value={o.id}>
              {o.codigo} · {o.nombre}
            </option>
          ))}
        </Desplegable>
      </Campo>
    ) : null;

  return (
    <PanelEdicion
      abierto
      ancho="mitad"
      titulo="Nuevo documento"
      textoGuardar="Crear borrador"
      alCerrar={alCerrar}
      completo={Boolean(datos.sistema && datos.tipo && datos.titulo.trim() && !faltaDato)}
      alGuardar={async () => {
        const doc = await crearDocumento({
          titulo: datos.titulo.trim(),
          sistema_valor_id: datos.sistema,
          tipo_valor_id: datos.tipo,
          proceso_id: datos.proceso || null,
          centro_trabajo_id: datos.centro || null,
          codigo: propio || null,
          version_inicial: propio ? Number(datos.version) || 1 : null,
        });
        creado.current = doc.id;
      }}
      alGuardado={() => alCreado(creado.current)}
    >
      <ErrorDeCarga mensaje={error} reintentar={() => setIntento((n) => n + 1)} />
      <Campo id="nuevo-sistema" etiqueta="Sistema" obligatorio>
        <Desplegable id="nuevo-sistema" value={datos.sistema} onChange={poner("sistema")}>
          {siglas.filter((s) => s.clase === "sistema").map((s) => (
            <option key={s.valor_id} value={s.valor_id}>{s.etiqueta}</option>
          ))}
        </Desplegable>
      </Campo>
      <Campo id="nuevo-tipo" etiqueta="Tipo de documento" obligatorio>
        <Desplegable id="nuevo-tipo" value={datos.tipo} onChange={poner("tipo")}>
          {siglas.filter((s) => s.clase === "tipo").map((s) => (
            <option key={s.valor_id} value={s.valor_id}>{s.etiqueta}</option>
          ))}
        </Desplegable>
      </Campo>
      {lista("proceso", "Proceso", procesos)}
      {lista("centro", "Centro de trabajo", centros)}
      <Campo id="nuevo-titulo" etiqueta="Título" obligatorio>
        <Input id="nuevo-titulo" value={datos.titulo} maxLength={160} onChange={poner("titulo")} />
      </Campo>
      <Caja tono="hundida" aire="ajustado">
        <p className="text-xs text-rel-muted">Código que recibirá</p>
        <p className="break-all text-xl font-black tabular-nums text-rel-dark" aria-live="polite">
          {propio || codigo || "Se calcula al completar los datos"}
        </p>
        {secciones.length ? (
          <p className="mt-2 text-xs text-rel-muted">
            Plantilla con {secciones.length} secciones: {secciones.join(", ")}.
          </p>
        ) : null}
      </Caja>
      <SeccionPlegable titulo="Este documento ya tiene código" descripcion="Para traer lo que ya usan sin cambiarles el código." abiertaPorDefecto={false}>
        <div className="space-y-4">
          <Campo id="nuevo-codigo" etiqueta="Código actual">
            <Input id="nuevo-codigo" value={datos.codigo} maxLength={60} onChange={poner("codigo")} />
          </Campo>
          <Campo id="nuevo-version" etiqueta="Versión actual">
            <Input id="nuevo-version" type="number" min={1} max={999} value={datos.version} onChange={poner("version")} />
          </Campo>
        </div>
      </SeccionPlegable>
    </PanelEdicion>
  );
}
