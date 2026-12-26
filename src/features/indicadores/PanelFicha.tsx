// La ficha técnica. Si el cálculo lo hace el sistema, sus palabras no se editan.
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  guardarFicha, listarFichasBase, type FichaBase, type FichaIndicador, type Indicador,
} from "@/services/indicadoresService";
import { Aviso } from "@/shared/ui/Aviso";
import { Campo } from "@/shared/ui/Campo";
import { Desplegable } from "@/shared/ui/Desplegable";
import { OpcionesSegmentadas } from "@/shared/ui/OpcionesSegmentadas";
import { PanelLateral } from "@/shared/ui/PanelLateral";

const VACIA: FichaIndicador = {
  nombre: "", grupo: "resultado", formula: "", fuente: "", calculo: null, requisito: null, unidad: "", constante: 100,
  periodicidad: "mensual", meta: Number.NaN, sentido: "maximo", responde: "", recibe: "", activo: true,
};

const desdeIndicador = (i: Indicador): FichaIndicador => ({
  nombre: i.nombre, grupo: i.grupo, formula: i.formula, fuente: i.fuente, calculo: i.calculo, requisito: i.requisito, unidad: i.unidad,
  constante: i.constante, periodicidad: i.periodicidad, meta: i.meta, sentido: i.sentido,
  responde: i.responde, recibe: i.recibe, activo: i.activo,
});

export function PanelFicha({
  indicador, alCerrar, alGuardado,
}: {
  indicador: Indicador | null;
  alCerrar: () => void;
  alGuardado: () => void;
}) {
  const [ficha, setFicha] = useState<FichaIndicador>(indicador ? desdeIndicador(indicador) : VACIA);
  const [bases, setBases] = useState<FichaBase[]>([]);
  const [elegida, setElegida] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    if (!indicador) void listarFichasBase().then(setBases).catch(() => undefined);
  }, [indicador]);

  const poner = <K extends keyof FichaIndicador>(campo: K, valor: FichaIndicador[K]) =>
    setFicha((f) => ({ ...f, [campo]: valor }));

  function usarBase(clave: string) {
    setElegida(clave);
    const b = bases.find((x) => x.clave === clave);
    if (!b) return setFicha(VACIA);
    setFicha((f) => ({
      ...f, nombre: b.nombre, grupo: b.grupo, formula: b.formula, fuente: b.fuente, calculo: b.calculo, requisito: b.estandar,
      unidad: b.unidad, constante: b.constante, periodicidad: b.periodicidad, sentido: b.sentido,
    }));
  }

  const completo =
    [ficha.nombre, ficha.formula, ficha.fuente, ficha.responde, ficha.recibe].every((t) => t.trim() !== "") &&
    Number.isFinite(ficha.meta) && ficha.meta >= 0 && ficha.constante > 0;

  async function guardar() {
    setOcupado(true);
    setError("");
    try {
      await guardarFicha(ficha, indicador?.id);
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
      antetitulo="Ficha técnica"
      titulo={indicador ? "Editar ficha" : "Nuevo indicador"}
      descripcion="Los periodos ya cerrados conservan la ficha con la que se cerraron."
      ancho="lg"
      alEnviar={(e) => {
        e.preventDefault();
        if (completo) void guardar();
      }}
      acciones={
        <>
          <Button type="button" variant="relOutline" onClick={alCerrar}>Cancelar</Button>
          <Button type="submit" variant="rel" disabled={!completo || ocupado}>Guardar</Button>
        </>
      }
    >
      <div className="space-y-4">
        {error ? <Aviso titulo="No se pudo">{error}</Aviso> : null}
        {!indicador ? (
          <Campo id="ficha-base" etiqueta="Partir de" ayuda="Fórmulas de la Resolución 0312, por confirmar con un profesional SG-SST.">
            <Desplegable value={elegida} onChange={(e) => usarBase(e.target.value)}>
              <option value="">Una ficha en blanco</option>
              {bases.map((b) => <option key={b.clave} value={b.clave}>{b.estandar} · {b.nombre}</option>)}
            </Desplegable>
          </Campo>
        ) : null}
        <Campo id="ficha-nombre" etiqueta="Nombre" obligatorio>
          <Input maxLength={160} value={ficha.nombre} onChange={(e) => poner("nombre", e.target.value)} />
        </Campo>
        <Campo id="ficha-formula" etiqueta="Cómo se calcula" obligatorio ayuda={ficha.calculo ? "Lo calcula el sistema." : undefined}>
          <Input maxLength={300} readOnly={!!ficha.calculo} value={ficha.formula} onChange={(e) => poner("formula", e.target.value)} />
        </Campo>
        <Campo id="ficha-fuente" etiqueta="De dónde sale" obligatorio>
          <Input maxLength={200} readOnly={!!ficha.calculo} value={ficha.fuente} onChange={(e) => poner("fuente", e.target.value)} />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-3">
          <Campo id="ficha-meta" etiqueta="Meta" obligatorio>
            <Input type="number" min={0} step="any" value={Number.isNaN(ficha.meta) ? "" : ficha.meta} onChange={(e) => poner("meta", e.target.valueAsNumber)} />
          </Campo>
          <Campo id="ficha-unidad" etiqueta="Unidad">
            <Input maxLength={20} value={ficha.unidad} onChange={(e) => poner("unidad", e.target.value)} />
          </Campo>
          <Campo id="ficha-constante" etiqueta="Multiplicar por" obligatorio>
            <Input type="number" min={1} step="any" readOnly={!!ficha.calculo} value={Number.isNaN(ficha.constante) ? "" : ficha.constante} onChange={(e) => poner("constante", e.target.valueAsNumber)} />
          </Campo>
        </div>
        <OpcionesSegmentadas<FichaIndicador["sentido"]>
          leyenda="La meta es"
          valor={ficha.sentido}
          alCambiar={(v) => poner("sentido", v)}
          opciones={[{ valor: "maximo", etiqueta: "Un máximo" }, { valor: "minimo", etiqueta: "Un mínimo" }]}
        />
        <OpcionesSegmentadas<FichaIndicador["periodicidad"]>
          leyenda="Cada cuánto se cierra"
          valor={ficha.periodicidad}
          alCambiar={(v) => poner("periodicidad", v)}
          deshabilitado={!!ficha.calculo}
          opciones={[{ valor: "mensual", etiqueta: "Cada mes" }, { valor: "anual", etiqueta: "Cada año" }]}
        />
        <OpcionesSegmentadas<FichaIndicador["grupo"]>
          leyenda="Tipo de indicador"
          valor={ficha.grupo}
          alCambiar={(v) => poner("grupo", v)}
          opciones={[{ valor: "estructura", etiqueta: "Estructura" }, { valor: "proceso", etiqueta: "Proceso" }, { valor: "resultado", etiqueta: "Resultado" }]}
        />
        <Campo id="ficha-responde" etiqueta="Quién responde" obligatorio>
          <Input maxLength={120} value={ficha.responde} onChange={(e) => poner("responde", e.target.value)} />
        </Campo>
        <Campo id="ficha-recibe" etiqueta="Quién recibe el resultado" obligatorio>
          <Input maxLength={160} value={ficha.recibe} onChange={(e) => poner("recibe", e.target.value)} />
        </Campo>
        {indicador ? (
          <OpcionesSegmentadas<"si" | "no">
            leyenda="¿Sigue en uso?"
            valor={ficha.activo ? "si" : "no"}
            alCambiar={(v) => poner("activo", v === "si")}
            opciones={[{ valor: "si", etiqueta: "Sí" }, { valor: "no", etiqueta: "No" }]}
          />
        ) : null}
      </div>
    </PanelLateral>
  );
}
