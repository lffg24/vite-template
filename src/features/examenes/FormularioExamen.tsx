// Registrar o corregir una evaluación médica. Solo concepto, restricciones y
// recomendaciones: el diagnóstico no se guarda en ningún sitio.
import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  crearEvaluacion, editarEvaluacion, type CatalogosExamenes, type DatosEvaluacion, type Evaluacion,
} from "@/services/examenesService";
import { Aviso } from "@/shared/ui/Aviso";
import { Campo } from "@/shared/ui/Campo";
import { Casilla } from "@/shared/ui/Casilla";
import { DatePicker, isoLocal } from "@/shared/ui/DatePicker";
import { Desplegable } from "@/shared/ui/Desplegable";
import { OpcionesMultiples } from "@/shared/ui/OpcionesMultiples";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";

export function FormularioExamen({
  empleadoId,
  nombre,
  evaluacion,
  catalogos,
  enfasisDelCargo,
  periodicidad,
  alCerrar,
  alGuardado,
}: {
  empleadoId: number;
  nombre: string;
  evaluacion: Evaluacion | null;
  catalogos: CatalogosExamenes;
  /** Lo que el perfil del cargo pide: se propone al registrar uno nuevo. */
  enfasisDelCargo: string[];
  periodicidad: number;
  alCerrar: () => void;
  alGuardado: () => void;
}) {
  const hoy = isoLocal(new Date());
  const [d, setD] = useState({
    tipo: evaluacion?.tipo_evaluacion ?? "PERIODICA",
    fecha: evaluacion?.fecha_examen ?? "",
    proxima: evaluacion?.proxima_fecha ?? "",
    concepto: evaluacion?.concepto ?? "SIN_CLASIFICAR",
    restricciones: evaluacion?.restricciones ?? "",
    recomendaciones: evaluacion?.recomendaciones ?? "",
    entidad: evaluacion?.entidad ?? "",
    soporte: evaluacion?.soporte_url ?? "",
  });
  const [enfasis, setEnfasis] = useState<string[]>(evaluacion?.enfasis ?? enfasisDelCargo);
  const [enviadas, setEnviadas] = useState(evaluacion?.recomendaciones_enviadas ?? false);
  const poner = (k: keyof typeof d) => (e: { target: { value: string } }) => setD((x) => ({ ...x, [k]: e.target.value }));

  const cuerpo = (): DatosEvaluacion => ({
    tipo_evaluacion: d.tipo,
    fecha_examen: d.fecha,
    proxima_fecha: d.proxima || null,
    concepto: d.concepto,
    enfasis,
    restricciones: d.restricciones.trim() || null,
    recomendaciones: d.recomendaciones.trim() || null,
    recomendaciones_enviadas: enviadas,
    entidad: d.entidad.trim() || null,
    soporte_url: d.soporte.trim() || null,
  });
  const faltan = [
    ...(d.fecha ? [] : ["Fecha del examen"]),
    ...(!d.soporte || d.soporte.toLowerCase().startsWith("https://") ? [] : ["Enlace que empiece por https://"]),
  ];

  return (
    <PanelEdicion
      abierto
      ancho="mitad"
      titulo={evaluacion ? "Corregir evaluación" : "Registrar evaluación"}
      descripcion={nombre}
      textoGuardar={evaluacion ? "Guardar" : "Registrar"}
      alCerrar={alCerrar}
      completo={faltan.length === 0}
      faltan={faltan}
      alGuardar={() => (evaluacion ? editarEvaluacion(evaluacion.id, cuerpo()) : crearEvaluacion(empleadoId, cuerpo()))}
      alGuardado={alGuardado}
    >
      <div className="space-y-4">
        <Aviso tono="info">
          Registra el concepto, las restricciones y las recomendaciones. No escribas el diagnóstico: es un dato de salud que este sistema no guarda.
        </Aviso>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="ev-tipo" etiqueta="Tipo de evaluación" obligatorio>
            <Desplegable id="ev-tipo" value={d.tipo} onChange={poner("tipo")}>
              {catalogos.tipos.map((t) => <option key={t.valor} value={t.valor}>{t.etiqueta}</option>)}
            </Desplegable>
          </Campo>
          <DatePicker id="ev-fecha" label="Fecha del examen" value={d.fecha} onChange={(v) => setD((x) => ({ ...x, fecha: v }))} max={hoy} required />
        </div>
        <Campo id="ev-concepto" etiqueta="Concepto" obligatorio>
          <Desplegable id="ev-concepto" value={d.concepto} onChange={poner("concepto")}>
            {catalogos.conceptos.map((c) => <option key={c.valor} value={c.valor}>{c.etiqueta}</option>)}
          </Desplegable>
        </Campo>
        <OpcionesMultiples
          nombre="ev-enfasis"
          leyenda="Énfasis o exámenes practicados"
          ayuda={enfasisDelCargo.length ? "Se propone lo que pide el perfil del cargo." : undefined}
          valores={enfasis}
          alCambiar={setEnfasis}
          opciones={catalogos.enfasis.map((o) => ({ valor: o.valor, titulo: o.etiqueta }))}
        />
        <Campo id="ev-restricciones" etiqueta="Restricciones" ayuda="Qué no puede hacer o con qué condiciones. Hasta 500 caracteres.">
          <Textarea id="ev-restricciones" rows={2} maxLength={500} value={d.restricciones} onChange={poner("restricciones")} />
        </Campo>
        <Campo id="ev-recomendaciones" etiqueta="Recomendaciones" ayuda="Hábitos, controles o remisiones. Hasta 500 caracteres.">
          <Textarea id="ev-recomendaciones" rows={2} maxLength={500} value={d.recomendaciones} onChange={poner("recomendaciones")} />
        </Campo>
        <Casilla etiqueta="Ya se enviaron las recomendaciones a la persona" marcada={enviadas} alCambiar={setEnviadas} />
        <DatePicker
          id="ev-proxima"
          label="Vence el"
          value={d.proxima}
          onChange={(v) => setD((x) => ({ ...x, proxima: v }))}
          min={d.fecha || undefined}
          describedBy="ev-proxima-ayuda"
        />
        <p id="ev-proxima-ayuda" className="-mt-2 text-xs text-rel-muted">
          Opcional. Si lo dejas vacío se calcula a {periodicidad} meses del examen, según el perfil del cargo.
        </p>
        <Campo id="ev-entidad" etiqueta="IPS o proveedor">
          <Input id="ev-entidad" maxLength={160} value={d.entidad} onChange={poner("entidad")} />
        </Campo>
        <Campo id="ev-soporte" etiqueta="Enlace al certificado" ayuda="Dónde está guardado (https://). La subida de archivos llegará después.">
          <Input id="ev-soporte" inputMode="url" maxLength={500} value={d.soporte} onChange={poner("soporte")} />
        </Campo>
      </div>
    </PanelEdicion>
  );
}
