// Qué evaluaciones pide cada cargo y cada cuántos meses.
//
// Cambiar un perfil afecta a las evaluaciones que se registren de ahí en
// adelante: las ya registradas conservan su vencimiento.
import { useState } from "react";
import { Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  guardarPerfilExamenes, type CatalogosExamenes, type PerfilCargo,
} from "@/services/examenesService";
import { Aviso } from "@/shared/ui/Aviso";
import { Campo } from "@/shared/ui/Campo";
import { OpcionesMultiples } from "@/shared/ui/OpcionesMultiples";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";
import { Pill } from "@/shared/ui/Pill";
import { CeldaPrincipal, TablaDatos } from "@/shared/ui/TablaDatos";

import { etiquetaDe } from "./formato";

const detalleCargo = (p: PerfilCargo) => `${p.colaboradores} colaborador${p.colaboradores === 1 ? "" : "es"}`;

export function PestanaPerfiles({
  perfiles,
  catalogos,
  puedeGestionar,
  alCambiar,
}: {
  perfiles: PerfilCargo[] | null;
  catalogos: CatalogosExamenes;
  puedeGestionar: boolean;
  alCambiar: () => void;
}) {
  const [editando, setEditando] = useState<PerfilCargo | null>(null);
  return (
    <div className="space-y-4">
      <Aviso tono="info">
        Si un cargo no tiene perfil, sus evaluaciones se repiten cada {catalogos.periodicidad_por_defecto} meses. Define el perfil de los cargos con exposición a peligros específicos (ruido, alturas, voz, carga física…).
      </Aviso>
      <TablaDatos
        etiquetaTabla="Perfil de evaluaciones por cargo"
        etiquetaElemento="cargos"
        filas={perfiles ?? []}
        cargando={perfiles === null}
        claveFila={(p) => String(p.cargo_id)}
        alActivarFila={puedeGestionar ? (p) => setEditando(p) : undefined}
        vacio="No hay cargos en la empresa. Se crean junto con los colaboradores."
        ordenInicial={{ clave: "cargo" }}
        columnas={[
          {
            clave: "cargo", titulo: "Cargo", movil: "titular", valor: (p) => p.cargo,
            celda: (p) => (
              puedeGestionar ? (
                <CeldaPrincipal titulo={p.cargo} apoyo={detalleCargo(p)} alAbrir={() => setEditando(p)} />
              ) : (
                <CeldaPrincipal titulo={p.cargo} apoyo={detalleCargo(p)} />
              )
            ),
          },
          {
            clave: "periodicidad", titulo: "Se repite", valor: (p) => p.periodicidad_meses,
            celda: (p) => `Cada ${p.periodicidad_meses} meses`,
          },
          {
            clave: "enfasis", titulo: "Énfasis",
            celda: (p) => (p.enfasis.length ? p.enfasis.map((e) => etiquetaDe(catalogos.enfasis, e)).join(", ") : "—"),
          },
          {
            clave: "definido", titulo: "Perfil",
            celda: (p) => <Pill tono={p.definido ? "exito" : "neutro"}>{p.definido ? "Definido" : "Por defecto"}</Pill>,
          },
          ...(puedeGestionar
            ? [{
                clave: "acciones", titulo: "Acciones", soloAcciones: true,
                celda: (p: PerfilCargo) => (
                  <Button type="button" variant="outline" aria-label={`Editar el perfil de ${p.cargo}`} onClick={() => setEditando(p)}>
                    <Pencil aria-hidden="true" />
                    Editar
                  </Button>
                ),
              }]
            : []),
        ]}
      />
      {editando ? (
        <FormularioPerfil
          perfil={editando}
          catalogos={catalogos}
          alCerrar={() => setEditando(null)}
          alGuardado={() => {
            setEditando(null);
            alCambiar();
          }}
        />
      ) : null}
    </div>
  );
}

function FormularioPerfil({
  perfil, catalogos, alCerrar, alGuardado,
}: {
  perfil: PerfilCargo;
  catalogos: CatalogosExamenes;
  alCerrar: () => void;
  alGuardado: () => void;
}) {
  const [meses, setMeses] = useState(String(perfil.periodicidad_meses));
  const [enfasis, setEnfasis] = useState<string[]>(perfil.enfasis);
  const valor = Number(meses);
  const valido = Number.isInteger(valor) && valor >= 1 && valor <= 60;
  return (
    <PanelEdicion
      abierto
      ancho="md"
      titulo="Perfil de evaluaciones"
      descripcion={perfil.cargo}
      alCerrar={alCerrar}
      completo={valido}
      faltan={valido ? [] : ["Meses entre 1 y 60"]}
      alGuardar={() => guardarPerfilExamenes(perfil.cargo_id, valor, enfasis)}
      alGuardado={alGuardado}
    >
      <div className="space-y-4">
        <Campo id="perfil-meses" etiqueta="Se repite cada (meses)" obligatorio ayuda="Entre 1 y 60. Aplica a las evaluaciones que se registren desde ahora.">
          <Input id="perfil-meses" inputMode="numeric" value={meses} onChange={(e) => setMeses(e.target.value.replace(/\D/g, "").slice(0, 2))} />
        </Campo>
        <OpcionesMultiples
          nombre="perfil-enfasis"
          leyenda="Énfasis que pide el cargo"
          valores={enfasis}
          alCambiar={setEnfasis}
          opciones={catalogos.enfasis.map((o) => ({ valor: o.valor, titulo: o.etiqueta }))}
        />
      </div>
    </PanelEdicion>
  );
}
