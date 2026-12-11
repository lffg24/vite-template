// Crear o editar una actividad del programa: qué es, quién, con qué y en qué meses.
import { useEffect, useState } from "react";

import { Input } from "@/components/ui/input";
import {
  crearActividad, editarActividad, listarEstandares, listarVinculos, type ActividadPrograma, type DatosActividad,
  type EstandarPrograma, type FuenteVinculable,
} from "@/services/programasService";
import { Campo } from "@/shared/ui/Campo";
import { Desplegable } from "@/shared/ui/Desplegable";
import { GrupoDeCampos } from "@/shared/ui/GrupoDeCampos";
import { OpcionesMultiples } from "@/shared/ui/OpcionesMultiples";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";

import { MESES } from "./formato";

export function FormularioActividad({
  programaId,
  actividad,
  ciclos,
  alCerrar,
  alGuardado,
}: {
  programaId: string;
  actividad: ActividadPrograma | null;
  ciclos: string[];
  alCerrar: () => void;
  alGuardado: () => void;
}) {
  const [datos, setDatos] = useState({
    nombre: actividad?.nombre ?? "",
    ciclo: actividad?.ciclo ?? "",
    responsable: actividad?.responsable ?? "",
    recursos: actividad?.recursos ?? "",
    evidencia: actividad?.evidencia ?? "",
    estandar: actividad?.estandar ?? "",
  });
  const [meses, setMeses] = useState<string[]>(Object.keys(actividad?.meses ?? {}));
  const [fuentes, setFuentes] = useState<FuenteVinculable[]>([]);
  const [estandares, setEstandares] = useState<EstandarPrograma[]>([]);
  const [modulo, setModulo] = useState(actividad?.vinculo?.modulo ?? "");
  const [clave, setClave] = useState(actividad?.vinculo?.clave ?? "");
  useEffect(() => {
    listarVinculos().then(setFuentes).catch(() => setFuentes([]));
    listarEstandares().then(setEstandares).catch(() => setEstandares([]));
  }, []);
  const fuente = fuentes.find((x) => x.modulo === modulo);
  // El vínculo que ya tiene se conserva aunque esta persona no pueda consultar la fuente.
  const actual = actividad?.vinculo && !fuente?.consultado ? actividad.vinculo : null;
  const poner = (k: keyof typeof datos) => (e: { target: { value: string } }) => setDatos((d) => ({ ...d, [k]: e.target.value }));
  const ejecutados = Object.entries(actividad?.meses ?? {}).filter(([, m]) => m.estado === "hecha").map(([n]) => n);

  const cuerpo = (): DatosActividad => ({
    ...datos, meses: meses.map(Number),
    vinculo_modulo: modulo || null, vinculo_clave: modulo ? clave : null,
  });
  const faltan = [...(datos.nombre.trim() ? [] : ["Actividad"]), ...(modulo && !clave ? ["A qué se refiere"] : [])];

  return (
    <PanelEdicion
      abierto
      ancho="amplio"
      titulo={actividad ? "Editar actividad" : "Nueva actividad"}
      descripcion="Qué se hace, quién lo hace, en qué meses y en qué módulo se trabaja. El estado de cada mes se registra después, en la actividad."
      textoGuardar={actividad ? "Guardar" : "Crear actividad"}
      alCerrar={alCerrar}
      completo={faltan.length === 0}
      faltan={faltan}
      alGuardar={() => (actividad ? editarActividad(programaId, actividad.id, cuerpo()) : crearActividad(programaId, cuerpo()))}
      alGuardado={alGuardado}
    >
      <div className="grid items-start gap-4 xl:grid-cols-2">
          <GrupoDeCampos titulo="La actividad">
            <div className="sm:col-span-2">
              <Campo id="act-nombre" etiqueta="Actividad" obligatorio>
                <Input id="act-nombre" value={datos.nombre} maxLength={300} onChange={poner("nombre")} />
              </Campo>
            </div>
            <Campo id="act-ciclo" etiqueta="Ciclo o grupo" ayuda="Agrupa las actividades. Ejemplo: Planear, Hacer.">
              <Input id="act-ciclo" list="act-ciclos" value={datos.ciclo} maxLength={80} onChange={poner("ciclo")} />
              <datalist id="act-ciclos">
                {ciclos.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </Campo>
            <Campo id="act-estandar" etiqueta="Estándar al que sirve" ayuda="De la Resolución 0312. Se elige de la lista, no se escribe.">
              <Desplegable id="act-estandar" value={datos.estandar} onChange={poner("estandar")}>
                <option value="">Sin estándar</option>
                {datos.estandar && !estandares.some((x) => x.codigo === datos.estandar) ? (
                  <option value={datos.estandar}>{datos.estandar} (fuera de la lista)</option>
                ) : null}
                {estandares.map((x) => (
                  <option key={x.codigo} value={x.codigo}>{x.codigo} · {x.nombre}</option>
                ))}
              </Desplegable>
            </Campo>
          </GrupoDeCampos>

          <GrupoDeCampos titulo="Quién y con qué">
            <Campo id="act-responsable" etiqueta="Responsable">
              <Input id="act-responsable" value={datos.responsable} maxLength={160} onChange={poner("responsable")} />
            </Campo>
            <Campo id="act-recursos" etiqueta="Recursos">
              <Input id="act-recursos" value={datos.recursos} maxLength={200} onChange={poner("recursos")} />
            </Campo>
            <div className="sm:col-span-2">
              <Campo id="act-evidencia" etiqueta="Evidencia esperada" ayuda="Qué demuestra que se hizo.">
                <Input id="act-evidencia" value={datos.evidencia} maxLength={300} onChange={poner("evidencia")} />
              </Campo>
            </div>
          </GrupoDeCampos>

          <GrupoDeCampos titulo="Cuándo" apoyo="Marca los meses en que debe hacerse.">
            <div className="sm:col-span-2">
              <OpcionesMultiples
                nombre="act-meses"
                leyenda="Meses programados"
                ayuda={ejecutados.length ? "Un mes ya ejecutado no se puede quitar: primero deshaz su ejecución." : undefined}
                valores={meses}
                columnas={3}
                alCambiar={setMeses}
                opciones={MESES.map((m, i) => ({ valor: String(i + 1), titulo: m }))}
              />
            </div>
          </GrupoDeCampos>

          <GrupoDeCampos titulo="Dónde se hace" apoyo="Si el trabajo vive en otro módulo, el plan lo consulta y te sugiere lo que ya pasó. Tú decides si lo marcas como hecho.">
            <div className="sm:col-span-2">
              <Campo id="act-fuente" etiqueta="Vinculada a">
                <Desplegable
                  id="act-fuente"
                  value={modulo}
                  onChange={(e) => {
                    setModulo(e.target.value);
                    setClave(fuentes.find((x) => x.modulo === e.target.value)?.opciones[0]?.clave ?? "");
                  }}
                >
                  <option value="">Sin vínculo</option>
                  {actual ? <option value={actual.modulo}>{actual.nombre} (sin consultar)</option> : null}
                  {fuentes.filter((x) => x.consultado).map((x) => (
                    <option key={x.modulo} value={x.modulo}>{x.nombre}</option>
                  ))}
                </Desplegable>
              </Campo>
            </div>
            {fuente?.consultado ? (
              <div className="sm:col-span-2">
                <Campo id="act-clave" etiqueta="A qué se refiere" obligatorio>
                  <Desplegable id="act-clave" value={clave} onChange={(e) => setClave(e.target.value)}>
                    {fuente.opciones.map((o) => (
                      <option key={o.clave} value={o.clave}>{o.nombre}</option>
                    ))}
                  </Desplegable>
                </Campo>
              </div>
            ) : null}
          </GrupoDeCampos>
      </div>
    </PanelEdicion>
  );
}
