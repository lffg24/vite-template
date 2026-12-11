// Crear o editar una actividad del programa: qué es, quién, con qué y en qué meses.
import { useState } from "react";

import { Input } from "@/components/ui/input";
import {
  crearActividad, editarActividad, type ActividadPrograma, type DatosActividad,
} from "@/services/programasService";
import { Campo } from "@/shared/ui/Campo";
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
  const poner = (k: keyof typeof datos) => (e: { target: { value: string } }) => setDatos((d) => ({ ...d, [k]: e.target.value }));
  const ejecutados = Object.entries(actividad?.meses ?? {}).filter(([, m]) => m.estado === "hecha").map(([n]) => n);

  const cuerpo = (): DatosActividad => ({ ...datos, meses: meses.map(Number) });
  const faltan = [...(datos.nombre.trim() ? [] : ["Actividad"])];

  return (
    <PanelEdicion
      abierto
      ancho="mitad"
      titulo={actividad ? "Editar actividad" : "Nueva actividad"}
      textoGuardar={actividad ? "Guardar" : "Crear actividad"}
      alCerrar={alCerrar}
      completo={faltan.length === 0}
      faltan={faltan}
      alGuardar={() => (actividad ? editarActividad(programaId, actividad.id, cuerpo()) : crearActividad(programaId, cuerpo()))}
      alGuardado={alGuardado}
    >
      <div className="space-y-4">
        <Campo id="act-nombre" etiqueta="Actividad" obligatorio>
          <Input id="act-nombre" value={datos.nombre} maxLength={300} onChange={poner("nombre")} />
        </Campo>
        <Campo id="act-ciclo" etiqueta="Ciclo o grupo" ayuda="Agrupa las actividades. Ejemplo: Planear, Hacer, Inspecciones.">
          <Input id="act-ciclo" list="act-ciclos" value={datos.ciclo} maxLength={80} onChange={poner("ciclo")} />
          <datalist id="act-ciclos">
            {ciclos.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Campo>
        <Campo id="act-responsable" etiqueta="Responsable">
          <Input id="act-responsable" value={datos.responsable} maxLength={160} onChange={poner("responsable")} />
        </Campo>
        <Campo id="act-recursos" etiqueta="Recursos">
          <Input id="act-recursos" value={datos.recursos} maxLength={200} onChange={poner("recursos")} />
        </Campo>
        <Campo id="act-evidencia" etiqueta="Evidencia esperada" ayuda="Qué demuestra que se hizo.">
          <Input id="act-evidencia" value={datos.evidencia} maxLength={300} onChange={poner("evidencia")} />
        </Campo>
        <Campo id="act-estandar" etiqueta="Estándar al que sirve" ayuda="Número del estándar, por ejemplo 1.2.1.">
          <Input id="act-estandar" value={datos.estandar} maxLength={20} onChange={poner("estandar")} />
        </Campo>
        <OpcionesMultiples
          nombre="act-meses"
          leyenda="Meses programados"
          ayuda={ejecutados.length ? "Un mes ya ejecutado no se puede quitar: primero deshaz su ejecución." : undefined}
          valores={meses}
          alCambiar={setMeses}
          opciones={MESES.map((m, i) => ({ valor: String(i + 1), titulo: m }))}
        />
      </div>
    </PanelEdicion>
  );
}
