// MAQUETA · Constructor de documentos: contenido, firmas y control de cambios.
import { useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Eye, ListTree, PencilLine, Plus, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { Aviso } from "@/shared/ui/Aviso";
import { BotonVolver } from "@/shared/ui/BotonVolver";
import { Caja } from "@/shared/ui/Caja";
import { EditorDocumento, type ContenidoDocumento } from "@/shared/ui/EditorDocumento";
import { EncabezadoDocumento } from "@/shared/ui/EncabezadoDocumento";
import { FlujoFirmas, type PasoFirma } from "@/shared/ui/FlujoFirmas";
import { FilaOrdenable, ListaOrdenable } from "@/shared/ui/ListaOrdenable";
import { PanelFirma } from "@/shared/ui/PanelFirma";
import { Pestanas } from "@/shared/ui/Pestanas";

import { ACUERDO, CONTENIDO_EJEMPLO, DATOS, DOCUMENTOS, EMPRESA, TIPOS, doc, nombreSistema, nombreTipo } from "./datos";

type Pestana = "contenido" | "firmas" | "cambios";

const estaVacia = (c: ContenidoDocumento) => (c.content ?? []).every((n) => n.type === "paragraph" && !n.content?.length);

export default function ConstructorPage() {
  const { codigo = "SST-PR-002" } = useParams();
  // La clave reinicia el estado al pasar de un documento a otro.
  return <Constructor key={codigo} codigo={codigo} />;
}

function Constructor({ codigo }: { codigo: string }) {
  const [params] = useSearchParams();
  const existente = DOCUMENTOS.find((d) => d.codigo === codigo);
  const [sistema, tipo] = codigo.split("-");
  const titulo = existente?.titulo ?? params.get("titulo") ?? "Documento sin título";
  const estadoInicial = existente?.estado ?? "borrador";
  const version = existente?.version ?? "1";
  const plantilla = TIPOS.find((t) => t.sigla === tipo)?.secciones ?? ["Contenido"];

  const [pestana, setPestana] = useState<Pestana>("contenido");
  const [orden, setOrden] = useState<string[]>(plantilla);
  const [contenido, setContenido] = useState<Record<string, ContenidoDocumento>>(() =>
    Object.fromEntries(plantilla.map((s) => [s, CONTENIDO_EJEMPLO[s] ?? doc()])),
  );
  const [activa, setActiva] = useState(plantilla[0]);
  const [vista, setVista] = useState(false);
  const [nueva, setNueva] = useState("");
  const [verIndice, setVerIndice] = useState(false);
  const [firmando, setFirmando] = useState(false);
  const [firmado, setFirmado] = useState(false);

  const estado = firmado ? "vigente" : estadoInicial;
  const vigencia = firmado ? "6 dic 2026" : existente?.vigencia;
  const editable = estado === "borrador";
  const editando = editable && !vista;
  const elaborado = estado !== "borrador";
  const revisado = elaborado && estado !== "revision";
  const aprobado = estado === "vigente" || estado === "obsoleto";

  const pasos: PasoFirma[] = [
    {
      id: "elaboro",
      rol: "Elaboró",
      persona: "Usuario de ejemplo",
      cargo: "Profesional SG-SST",
      estado: elaborado ? "firmado" : "turno",
      fecha: elaborado ? "28 nov 2026" : undefined,
    },
    {
      id: "reviso",
      rol: "Revisó",
      persona: "Líder de proceso",
      cargo: "Jefe de operaciones",
      estado: revisado ? "firmado" : estado === "revision" ? "turno" : "pendiente",
      fecha: revisado ? "1 dic 2026" : undefined,
    },
    {
      id: "aprobo",
      rol: "Aprobó",
      persona: "Nombre del representante",
      cargo: "Representante legal",
      estado: aprobado ? "firmado" : estado === "aprobacion" ? "turno" : "pendiente",
      fecha: aprobado ? vigencia : undefined,
    },
  ];

  const agregar = () => {
    const nombre = nueva.trim();
    if (!nombre || orden.includes(nombre)) return;
    setOrden([...orden, nombre]);
    setContenido({ ...contenido, [nombre]: doc() });
    setActiva(nombre);
    setNueva("");
  };

  const versiones = Array.from({ length: Number(version) }, (_, i) => Number(version) - i);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BotonVolver a="/maquetas/sgsst/documentos">Documentos</BotonVolver>
        {editable ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-rel-muted" role="status">
              Borrador guardado (maqueta)
            </span>
            <Button type="button" variant="relOutline" onClick={() => setVista(!vista)} aria-pressed={vista}>
              {vista ? <PencilLine aria-hidden="true" /> : <Eye aria-hidden="true" />}
              {vista ? "Seguir editando" : "Vista previa"}
            </Button>
            <Button type="button" variant="rel" onClick={() => toast({ title: "Enviado a revisión", description: "Es una maqueta: no se guarda nada." })}>
              <Send aria-hidden="true" />
              Enviar a revisión
            </Button>
          </div>
        ) : null}
      </div>

      <EncabezadoDocumento
        empresa={EMPRESA}
        sistema={nombreSistema(sistema)}
        tipo={nombreTipo(tipo)}
        titulo={titulo}
        codigo={codigo}
        version={version}
        estado={estado}
        vigencia={vigencia}
        clasificacion="Interno"
      />

      {estado === "vigente" || estado === "obsoleto" ? (
        <Aviso tono="info" titulo="Esta versión no se edita">
          Para cambiar algo se crea la versión siguiente. La actual sigue vigente hasta que se apruebe la nueva.
        </Aviso>
      ) : null}

      <Pestanas<Pestana>
        etiqueta="Secciones del documento"
        valor={pestana}
        alCambiar={setPestana}
        pestanas={[
          { id: "contenido", nombre: "Contenido", cuenta: orden.length },
          { id: "firmas", nombre: "Firmas", cuenta: pasos.length },
          { id: "cambios", nombre: "Cambios", cuenta: versiones.length },
        ]}
      >
        {pestana === "contenido" ? (
          <div className={editando ? "grid gap-4 pt-4 xl:grid-cols-[17rem_1fr]" : "pt-4"}>
            {editando ? (
              <aside aria-label="Índice del documento" className="space-y-3 xl:sticky xl:top-4 xl:self-start">
                <Button type="button" variant="relOutline" className="w-full xl:hidden" aria-expanded={verIndice} aria-controls="indice-secciones" onClick={() => setVerIndice(!verIndice)}>
                  <ListTree aria-hidden="true" />
                  {verIndice ? "Ocultar índice" : `Índice y orden (${orden.length} secciones)`}
                </Button>
                <div id="indice-secciones" className={verIndice ? "space-y-3" : "hidden space-y-3 xl:block"}>
                <ListaOrdenable ids={orden} alReordenar={setOrden} className="space-y-2">
                  {orden.map((seccion, i) => (
                    <FilaOrdenable key={seccion} id={seccion} etiqueta={seccion} className="items-center p-1.5">
                      <Button
                        type="button"
                        variant="relGhost"
                        onClick={() => setActiva(seccion)}
                        aria-current={activa === seccion ? "true" : undefined}
                        className="w-full justify-start whitespace-normal px-2 text-left aria-current:bg-rel-accent-subtle"
                      >
                        {i + 1}. {seccion}
                      </Button>
                    </FilaOrdenable>
                  ))}
                </ListaOrdenable>
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    agregar();
                  }}
                >
                  <Input aria-label="Nombre de la sección nueva" placeholder="Nueva sección" value={nueva} maxLength={60} onChange={(e) => setNueva(e.target.value)} />
                  <Button type="submit" variant="relOutline" aria-label="Agregar sección" disabled={!nueva.trim()}>
                    <Plus aria-hidden="true" />
                  </Button>
                </form>
                </div>
              </aside>
            ) : null}

            <Caja papel="panel" aire="amplio" className="min-w-0 space-y-6">
              {orden.map((seccion, i) => {
                const abierta = editando && activa === seccion;
                return (
                  <section key={seccion} aria-label={seccion}>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-rel-heading text-base font-black text-rel-dark">
                        {i + 1}. {seccion}
                      </h2>
                      {editando && !abierta ? (
                        <Button type="button" variant="relGhost" onClick={() => setActiva(seccion)} aria-label={`Editar ${seccion}`}>
                          <PencilLine aria-hidden="true" />
                          Editar
                        </Button>
                      ) : null}
                    </div>
                    <div className="mt-2">
                      {!abierta && estaVacia(contenido[seccion]) ? (
                        <p className="text-sm italic text-rel-muted">Sin contenido todavía.</p>
                      ) : (
                      <EditorDocumento
                        key={`${seccion}-${abierta}`}
                        etiqueta={seccion}
                        valor={contenido[seccion]}
                        datos={DATOS}
                        soloLectura={!abierta}
                        alCambiar={(c) => setContenido((previo) => ({ ...previo, [seccion]: c }))}
                      />
                      )}
                    </div>
                  </section>
                );
              })}
              {!editando ? (
                <p className="border-t border-rel-border pt-3 text-center text-xs font-semibold uppercase tracking-widest text-rel-muted">
                  {estado === "obsoleto" ? "Documento obsoleto" : estado === "vigente" ? "Copia no controlada si se imprime o descarga" : "Sin aprobar"}
                </p>
              ) : null}
            </Caja>
          </div>
        ) : null}

        {pestana === "firmas" ? (
          <div className="space-y-3 pt-4">
            <FlujoFirmas
              pasos={pasos}
              alFirmar={(id) => (id === "aprobo" ? setFirmando(true) : toast({ title: "Es una maqueta", description: "Prueba la firma en un documento en aprobación." }))}
            />
            <p className="text-sm text-rel-muted">
              Quien elabora no aprueba lo suyo. Cada persona firma con su propia sesión y un código de un solo uso.
            </p>
          </div>
        ) : null}

        {pestana === "cambios" ? (
          <ol className="space-y-3 pt-4" aria-label="Control de cambios">
            {versiones.map((v) => (
              <li key={v}>
                <Caja papel="fila" aire="ajustado" className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <p className="text-sm font-semibold text-rel-dark">Versión {v}</p>
                  <p className="min-w-40 flex-1 text-sm text-rel-muted">{v === 1 ? "Creación del documento." : "Descripción del cambio (ejemplo)."}</p>
                  <p className="text-xs text-rel-muted">{String(v) === version
                      ? (vigencia ? `Desde ${vigencia}` : "En preparación")
                      : !vigencia && v === Number(version) - 1
                        ? "Vigente hasta que se apruebe la nueva"
                        : "Obsoleta, se puede consultar"}</p>
                </Caja>
              </li>
            ))}
          </ol>
        ) : null}
      </Pestanas>

      {firmando ? (
        <PanelFirma
          abierto
          alCerrar={() => setFirmando(false)}
          documento={{ codigo, titulo, version }}
          rol="Aprobó"
          acuerdo={ACUERDO}
          alPedirCodigo={() => toast({ title: "Código enviado", description: "En la maqueta sirve cualquier número de 6 dígitos." })}
          alFirmar={() => {
            setFirmando(false);
            setFirmado(true);
            toast({ title: "Documento firmado", description: "Queda vigente (maqueta)." });
          }}
        />
      ) : null}
    </div>
  );
}
