// Cómo codifica la empresa y con qué secciones arranca cada tipo de documento.
// Viene con una base; cada empresa la adapta.
import { useState } from "react";
import { Plus, RotateCcw, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { useConsulta } from "@/hooks/useConsulta";
import {
  guardarEsquema,
  guardarFlujo,
  guardarPlantilla,
  listarFlujos,
  guardarSigla,
  listarSiglas,
  obtenerEsquema,
  obtenerPlantilla,
  type EsquemaCodigo,
  type FlujoDelTipo,
  type NombrePieza,
  type SeccionPlantilla,
  type Sigla,
} from "@/services/documentosService";
import { Aviso } from "@/shared/ui/Aviso";
import { BotonVolver } from "@/shared/ui/BotonVolver";
import { Caja } from "@/shared/ui/Caja";
import { Campo } from "@/shared/ui/Campo";
import { Casilla } from "@/shared/ui/Casilla";
import { Desplegable } from "@/shared/ui/Desplegable";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { FilaOrdenable, ListaOrdenable } from "@/shared/ui/ListaOrdenable";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pestanas } from "@/shared/ui/Pestanas";

type Pestana = "codigo" | "siglas" | "plantillas" | "aprobacion";

const PIEZAS: Record<NombrePieza, { nombre: string; muestra: string }> = {
  sistema: { nombre: "Sistema", muestra: "SST" },
  tipo: { nombre: "Tipo de documento", muestra: "PR" },
  proceso: { nombre: "Proceso", muestra: "GTH" },
  centro: { nombre: "Centro de trabajo", muestra: "PL01" },
  texto: { nombre: "Texto fijo", muestra: "ACME" },
};

const avisarFallo = (e: unknown) => toast({ title: "No se guardó", description: (e as Error).message, variant: "destructive" });

export default function CodificacionPage({ base }: { base: string }) {
  const [pestana, setPestana] = useState<Pestana>("codigo");
  return (
    <div className="space-y-5">
      <BotonVolver a={base}>Documentos</BotonVolver>
      <PageHeader antetitulo="Control documental" titulo="Codificación y plantillas" descripcion="Viene con una base. Cada empresa la ajusta a como ya trabaja." />
      <Pestanas<Pestana>
        etiqueta="Qué configurar"
        valor={pestana}
        alCambiar={setPestana}
        pestanas={[
          { id: "codigo", nombre: "Código" },
          { id: "siglas", nombre: "Siglas" },
          { id: "plantillas", nombre: "Plantillas" },
          { id: "aprobacion", nombre: "Aprobación" },
        ]}
      >
        <div className="pt-4">{pestana === "codigo" ? <Codigo /> : pestana === "siglas" ? <Siglas /> : pestana === "aprobacion" ? <Aprobacion /> : <Plantillas />}</div>
      </Pestanas>
    </div>
  );
}

function Codigo() {
  const esquema = useConsulta(obtenerEsquema);
  if (!esquema.datos) return <ErrorDeCarga mensaje={esquema.error?.message ?? ""} reintentar={esquema.refrescar} />;
  return <EditorDeCodigo inicial={esquema.datos} />;
}

function EditorDeCodigo({ inicial }: { inicial: EsquemaCodigo }) {
  const usadasAlCargar = inicial.piezas.map((p) => p.pieza);
  const [orden, setOrden] = useState<NombrePieza[]>([
    ...usadasAlCargar,
    ...(Object.keys(PIEZAS) as NombrePieza[]).filter((p) => !usadasAlCargar.includes(p)),
  ]);
  const [usadas, setUsadas] = useState<NombrePieza[]>(usadasAlCargar);
  const [texto, setTexto] = useState(inicial.piezas.find((p) => p.pieza === "texto")?.valor ?? "");
  const [separador, setSeparador] = useState(inicial.separador);
  const [digitos, setDigitos] = useState(inicial.digitos);
  const [guardando, setGuardando] = useState(false);

  const activas = orden.filter((p) => usadas.includes(p));
  const ejemplo = [...activas.map((p) => (p === "texto" ? texto || "…" : PIEZAS[p].muestra)), "1".padStart(digitos, "0")].join(separador);
  const incompleto = !activas.length || (usadas.includes("texto") && !texto);

  const guardar = async () => {
    setGuardando(true);
    try {
      await guardarEsquema({ piezas: activas.map((p) => (p === "texto" ? { pieza: p, valor: texto } : { pieza: p })), separador, digitos });
      toast({ title: "Codificación guardada" });
    } catch (e) {
      avisarFallo(e);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Caja papel="panel" className="space-y-4">
        <p className="text-sm text-rel-muted">Elige las piezas y arrástralas para ordenarlas. El consecutivo siempre va al final.</p>
        <ListaOrdenable ids={orden} alReordenar={(ids) => setOrden(ids as NombrePieza[])} className="space-y-2">
          {orden.map((p) => (
            <FilaOrdenable key={p} id={p} etiqueta={PIEZAS[p].nombre} className="items-center p-2">
              <Casilla
                etiqueta={PIEZAS[p].nombre}
                marcada={usadas.includes(p)}
                alCambiar={(m) => setUsadas(m ? [...usadas, p] : usadas.filter((x) => x !== p))}
              />
            </FilaOrdenable>
          ))}
        </ListaOrdenable>
        {usadas.includes("texto") ? (
          <Campo id="codigo-texto" etiqueta="Texto fijo" obligatorio ayuda="Hasta 12 letras o números, por ejemplo las iniciales de la empresa.">
            <Input id="codigo-texto" value={texto} maxLength={12} onChange={(e) => setTexto(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""))} />
          </Campo>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo id="separador" etiqueta="Separador">
            <Desplegable id="separador" value={separador} onChange={(e) => setSeparador(e.target.value)}>
              <option value="-">Guion (-)</option>
              <option value=".">Punto (.)</option>
              <option value="_">Guion bajo (_)</option>
            </Desplegable>
          </Campo>
          <Campo id="digitos" etiqueta="Dígitos del consecutivo">
            <Desplegable id="digitos" value={digitos} onChange={(e) => setDigitos(Number(e.target.value))}>
              {[2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </Desplegable>
          </Campo>
        </div>
      </Caja>
      <div className="space-y-3">
        <Caja papel="panel" tono="hundida">
          <p className="text-xs font-semibold uppercase tracking-widest text-rel-muted">Así quedará un código</p>
          <p className="mt-1 break-all font-rel-heading text-3xl font-black tabular-nums text-rel-dark" aria-live="polite">
            {ejemplo}
          </p>
        </Caja>
        <Aviso tono="info" titulo="Solo afecta a los documentos nuevos">
          Los códigos ya asignados no cambian ni se reutilizan.
        </Aviso>
        <Button type="button" variant="rel" disabled={incompleto || guardando} onClick={() => void guardar()}>
          {guardando ? "Guardando…" : "Guardar codificación"}
        </Button>
      </div>
    </div>
  );
}

function Siglas() {
  const siglas = useConsulta(listarSiglas);
  if (!siglas.datos) return <ErrorDeCarga mensaje={siglas.error?.message ?? ""} reintentar={siglas.refrescar} />;
  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      {(["sistema", "tipo"] as const).map((clase) => (
        <Caja key={clase} papel="panel" className="space-y-3">
          <h2 className="text-base font-bold text-rel-dark">{clase === "sistema" ? "Sistemas" : "Tipos de documento"}</h2>
          <ul className="space-y-2">
            {siglas.datos!.filter((s) => s.clase === clase).map((s) => (
              <FilaSigla key={`${s.valor_id}-${s.sigla}`} sigla={s} alGuardado={siglas.fijar} />
            ))}
          </ul>
        </Caja>
      ))}
    </div>
  );
}

function FilaSigla({ sigla, alGuardado }: { sigla: Sigla; alGuardado: (todas: Sigla[]) => void }) {
  const [valor, setValor] = useState(sigla.sigla);
  const enviar = async (nueva: string | null) => {
    try {
      alGuardado(await guardarSigla(sigla.valor_id, nueva));
      toast({ title: "Sigla guardada" });
    } catch (e) {
      avisarFallo(e);
    }
  };
  const cambiada = valor !== sigla.sigla;
  return (
    <li>
      <form
        className="flex flex-wrap items-center justify-between gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (cambiada && valor) void enviar(valor);
        }}
      >
        <span className="min-w-32 flex-1 text-sm text-rel-dark">{sigla.etiqueta}</span>
        <Input
          aria-label={`Sigla de ${sigla.etiqueta}`}
          className="w-24 text-center font-semibold uppercase"
          maxLength={12}
          value={valor}
          onChange={(e) => setValor(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""))}
        />
        {cambiada ? (
          <Button type="submit" variant="relOutline" disabled={!valor}>Guardar</Button>
        ) : sigla.personalizada ? (
          <Button type="button" variant="relGhost" aria-label={`Volver a la sigla base de ${sigla.etiqueta}`} title="Volver a la base" onClick={() => void enviar(null)}>
            <RotateCcw aria-hidden="true" />
          </Button>
        ) : null}
      </form>
    </li>
  );
}

function Aprobacion() {
  const flujos = useConsulta(listarFlujos);
  if (!flujos.datos) return <ErrorDeCarga mensaje={flujos.error?.message ?? ""} reintentar={flujos.refrescar} />;
  return (
    <div className="space-y-4">
      <Aviso tono="info" titulo="Cada tipo de documento decide cómo se aprueba">
        Define si pasa por revisión, si la aprobación la da alguien de la empresa o una entidad externa, y si se firma. Lo ya enviado conserva el flujo con que se envió.
      </Aviso>
      <ul className="grid gap-3 lg:grid-cols-2">
        {flujos.datos.map((f) => (
          <FilaFlujo key={f.tipo_valor_id} flujo={f} />
        ))}
      </ul>
    </div>
  );
}

function FilaFlujo({ flujo }: { flujo: FlujoDelTipo }) {
  const [valor, setValor] = useState(flujo);
  const [guardando, setGuardando] = useState(false);
  const [guardado, setGuardado] = useState(flujo);
  const hayCambio =
    valor.requiere_revision !== guardado.requiere_revision || valor.aprobacion !== guardado.aprobacion ||
    valor.requiere_firma !== guardado.requiere_firma || valor.separar_funciones !== guardado.separar_funciones;

  const guardar = async () => {
    setGuardando(true);
    try {
      const nuevo = await guardarFlujo(valor.tipo_valor_id, {
        requiere_revision: valor.requiere_revision,
        aprobacion: valor.aprobacion,
        requiere_firma: valor.requiere_firma,
        separar_funciones: valor.separar_funciones,
      });
      setGuardado(nuevo);
      setValor(nuevo);
      toast({ title: `Flujo de «${flujo.etiqueta}» guardado` });
    } catch (e) {
      avisarFallo(e);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <li>
      <Caja papel="panel" className="space-y-3">
        <h2 className="text-base font-bold text-rel-dark">{flujo.etiqueta}</h2>
        <Casilla
          etiqueta="Pasa por revisión antes de aprobarse"
          marcada={valor.requiere_revision}
          alCambiar={(m) => setValor({ ...valor, requiere_revision: m })}
        />
        <Campo id={`aprob-${flujo.tipo_valor_id}`} etiqueta="Quién aprueba">
          <Desplegable
            id={`aprob-${flujo.tipo_valor_id}`}
            value={valor.aprobacion}
            onChange={(e) => setValor({ ...valor, aprobacion: e.target.value as FlujoDelTipo["aprobacion"] })}
          >
            <option value="interna">Alguien de la empresa (con el permiso de aprobar)</option>
            <option value="externa">Una entidad externa (se registra la constancia)</option>
          </Desplegable>
        </Campo>
        <Casilla
          etiqueta="Necesita firma electrónica"
          descripcion="Quien revisa o aprueba confirma con un código que llega a su correo."
          marcada={valor.requiere_firma}
          alCambiar={(m) => setValor({ ...valor, requiere_firma: m })}
        />
        <Casilla
          etiqueta="Quien lo envía no puede revisarlo ni aprobarlo"
          marcada={valor.separar_funciones}
          alCambiar={(m) => setValor({ ...valor, separar_funciones: m })}
        />
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-rel-muted">{valor.propio || guardado.propio ? "Ajustado por la empresa." : "Valor de fábrica."}</p>
          <Button type="button" variant="relOutline" disabled={!hayCambio || guardando} onClick={() => void guardar()}>
            {guardando ? "Guardando…" : "Guardar"}
          </Button>
        </div>
      </Caja>
    </li>
  );
}

function Plantillas() {
  const tipos = useConsulta(listarSiglas);
  const [elegido, setElegido] = useState("");
  const tipoId = elegido || tipos.datos?.find((s) => s.clase === "tipo")?.valor_id || "";
  // La respuesta dice de qué tipo es: al cambiar, no se muestra la anterior.
  const plantilla = useConsulta(
    async () => (tipoId ? { tipoId, ...(await obtenerPlantilla(tipoId)) } : null),
    [tipoId],
  );
  return (
    <div className="space-y-4">
      <ErrorDeCarga
        mensaje={tipos.error?.message ?? plantilla.error?.message ?? ""}
        reintentar={() => { void tipos.refrescar(); void plantilla.refrescar(); }}
      />
      <Campo id="plantilla-tipo" etiqueta="Tipo de documento">
        <Desplegable id="plantilla-tipo" className="sm:w-72" value={tipoId} onChange={(e) => setElegido(e.target.value)}>
          {tipos.datos?.filter((s) => s.clase === "tipo").map((s) => (
            <option key={s.valor_id} value={s.valor_id}>{s.etiqueta}</option>
          ))}
        </Desplegable>
      </Campo>
      {plantilla.datos?.tipoId === tipoId ? <EditorDePlantilla key={tipoId} tipoId={tipoId} inicial={plantilla.datos.secciones} /> : null}
    </div>
  );
}

function EditorDePlantilla({ tipoId, inicial }: { tipoId: string; inicial: SeccionPlantilla[] }) {
  const [secciones, setSecciones] = useState(inicial);
  const [guardando, setGuardando] = useState(false);
  const cambiar = (id: string, parte: Partial<SeccionPlantilla>) =>
    setSecciones((s) => s.map((x) => (x.id === id ? { ...x, ...parte } : x)));

  const guardar = async () => {
    setGuardando(true);
    try {
      await guardarPlantilla(tipoId, secciones.map((s) => ({ ...s, titulo: s.titulo.trim() })));
      toast({ title: "Plantilla guardada" });
    } catch (e) {
      avisarFallo(e);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Caja papel="panel" className="space-y-4">
      <p className="text-sm text-rel-muted">Los documentos nuevos de este tipo arrancan con estas secciones. Los ya creados no cambian.</p>
      <ListaOrdenable
        ids={secciones.map((s) => s.id)}
        alReordenar={(ids) => setSecciones(ids.map((id) => secciones.find((s) => s.id === id)!))}
        className="space-y-2"
      >
        {secciones.map((s, i) => (
          <FilaOrdenable key={s.id} id={s.id} etiqueta={s.titulo || `Sección ${i + 1}`} className="items-center p-2">
            <div className="flex flex-wrap items-center gap-3">
              <Input aria-label={`Título de la sección ${i + 1}`} className="min-w-40 flex-1" value={s.titulo} maxLength={120} onChange={(e) => cambiar(s.id, { titulo: e.target.value })} />
              <Casilla etiqueta="Obligatoria" marcada={s.obligatoria} alCambiar={(m) => cambiar(s.id, { obligatoria: m })} />
              <Button type="button" variant="relGhost" aria-label={`Quitar la sección ${i + 1}`} disabled={secciones.length === 1} onClick={() => setSecciones(secciones.filter((x) => x.id !== s.id))}>
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
          </FilaOrdenable>
        ))}
      </ListaOrdenable>
      <div className="flex flex-wrap justify-between gap-3">
        <Button
          type="button"
          variant="relOutline"
          disabled={secciones.length >= 40}
          onClick={() => setSecciones([...secciones, { id: `p${Date.now().toString(36)}`, titulo: "", obligatoria: false }])}
        >
          <Plus aria-hidden="true" />
          Agregar sección
        </Button>
        <Button type="button" variant="rel" disabled={guardando || secciones.some((s) => !s.titulo.trim())} onClick={() => void guardar()}>
          {guardando ? "Guardando…" : "Guardar plantilla"}
        </Button>
      </div>
    </Caja>
  );
}
