// Armar o ajustar una lista de chequeo propia: nombre y preguntas. Las preguntas
// nuevas usan «Cumple · No cumple · No aplica»; las que ya traen otra escala la
// conservan.
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { crearPlantilla, editarPlantilla, type CampoLista, type Plantilla } from "@/services/inspeccionesService";
import { Aviso } from "@/shared/ui/Aviso";
import { PanelLateral } from "@/shared/ui/PanelLateral";

const nueva = (codigo: string): CampoLista => ({
  codigo,
  tipo: "seleccion",
  etiqueta: "",
  requerido: true,
  opciones: ["Cumple", "No cumple", "No aplica"],
  hallazgo_en: ["No cumple"],
  no_aplica_en: ["No aplica"],
});

/** Primer `pNN` libre: el código identifica la respuesta y no se reutiliza en la misma versión. */
function codigoLibre(campos: CampoLista[]) {
  let n = campos.length + 1;
  while (campos.some((c) => c.codigo === `p${String(n).padStart(2, "0")}`)) n += 1;
  return `p${String(n).padStart(2, "0")}`;
}

export function codigoDeLista(nombre: string) {
  const base = nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "_").replace(/^[_0-9]+|_+$/g, "");
  return (base || "lista").slice(0, 80);
}

export function PanelPlantilla({
  plantilla,
  alCerrar,
  alGuardado,
}: {
  /** `null` = lista nueva. */
  plantilla: Plantilla | null;
  alCerrar: () => void;
  alGuardado: () => void;
}) {
  const [nombre, setNombre] = useState(plantilla?.nombre ?? "");
  const [campos, setCampos] = useState<CampoLista[]>(plantilla?.esquema.campos ?? [nueva("p01")]);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const incompleta = !nombre.trim() || !campos.length || campos.some((c) => !c.etiqueta.trim());

  async function guardar() {
    setOcupado(true);
    setError("");
    const esquema = { exige_observacion: plantilla?.esquema.exige_observacion ?? true, campos };
    try {
      if (plantilla) await editarPlantilla(plantilla.id, { nombre, esquema });
      else await crearPlantilla({ codigo: codigoDeLista(nombre), nombre, esquema });
      alGuardado();
    } catch (e) {
      setError((e as Error).message);
      setOcupado(false);
    }
  }

  return (
    <PanelLateral
      abierto
      alCerrar={alCerrar}
      antetitulo="Lista de chequeo"
      titulo={plantilla ? `Editar borrador (versión ${plantilla.version})` : "Nueva lista"}
      descripcion="Se guarda como borrador. Para usarla hay que publicarla."
      alEnviar={(e) => {
        e.preventDefault();
        void guardar();
      }}
      acciones={
        <>
          <Button type="button" variant="relOutline" onClick={alCerrar}>Cancelar</Button>
          <Button type="submit" variant="rel" disabled={ocupado || incompleta}>Guardar borrador</Button>
        </>
      }
    >
      <div className="space-y-3">
        {error ? <Aviso titulo="No se pudo guardar">{error}</Aviso> : null}
        <Input aria-label="Nombre de la lista" placeholder="Nombre de la lista" maxLength={200} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        {campos.map((c, i) => (
          <div key={c.codigo} className="flex items-center gap-2">
            <Input
              aria-label={`Pregunta ${i + 1}`}
              placeholder="Qué se revisa (en positivo)"
              maxLength={300}
              value={c.etiqueta}
              onChange={(e) => setCampos((actual) => actual.map((x) => (x.codigo === c.codigo ? { ...x, etiqueta: e.target.value } : x)))}
            />
            <Button
              type="button"
              variant="relGhost"
              size="icon"
              aria-label={`Quitar la pregunta ${i + 1}`}
              disabled={campos.length === 1}
              onClick={() => setCampos((actual) => actual.filter((x) => x.codigo !== c.codigo))}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        ))}
        <Button type="button" variant="relOutline" disabled={campos.length >= 100} onClick={() => setCampos((a) => [...a, nueva(codigoLibre(a))])}>
          <Plus aria-hidden="true" />
          Añadir pregunta
        </Button>
      </div>
    </PanelLateral>
  );
}
