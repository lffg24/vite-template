// Alta de un programa: de cero o a partir de una plantilla que la empresa ajusta.
import { useEffect, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { crearPrograma, listarPlantillas, type PlantillaPrograma } from "@/services/programasService";
import { Campo } from "@/shared/ui/Campo";
import { Desplegable } from "@/shared/ui/Desplegable";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";

const clave = (nombre: string) =>
  nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

export function NuevoProgramaPanel({
  anio,
  alCerrar,
  alCreado,
}: {
  anio: number;
  alCerrar: () => void;
  alCreado: (id: string) => void;
}) {
  const [plantillas, setPlantillas] = useState<PlantillaPrograma[]>([]);
  const [plantilla, setPlantilla] = useState("");
  const [nombre, setNombre] = useState("");
  const [objetivo, setObjetivo] = useState("");
  const [meta, setMeta] = useState("");
  const [indicador, setIndicador] = useState("");
  const creado = useRef("");

  useEffect(() => {
    void listarPlantillas().then(setPlantillas).catch(() => undefined);
  }, []);

  const elegir = (codigo: string) => {
    setPlantilla(codigo);
    const p = plantillas.find((x) => x.codigo === codigo);
    if (p && !nombre.trim()) setNombre(p.nombre);
  };
  const elegida = plantillas.find((p) => p.codigo === plantilla);

  return (
    <PanelEdicion
      abierto
      ancho="mitad"
      titulo="Nuevo programa"
      descripcion={`Programa de ${anio}. Lo ajustas después: actividades, meses y responsables.`}
      textoGuardar="Crear programa"
      alCerrar={alCerrar}
      completo={Boolean(nombre.trim())}
      faltan={nombre.trim() ? [] : ["Nombre"]}
      alGuardar={async () => {
        const nuevo = await crearPrograma({
          clave: clave(nombre) || "programa", anio, nombre: nombre.trim(), objetivo, meta, indicador,
          plantilla: plantilla || null,
        });
        creado.current = nuevo.id;
      }}
      alGuardado={() => alCreado(creado.current)}
    >
      <div className="space-y-4">
        <Campo id="programa-plantilla" etiqueta="Partir de" ayuda={elegida ? `${elegida.descripcion} (${elegida.actividades} actividades)` : "Puedes empezar vacío y agregar tus actividades."}>
          <Desplegable id="programa-plantilla" value={plantilla} onChange={(e) => elegir(e.target.value)}>
            <option value="">Un programa vacío</option>
            {plantillas.map((p) => (
              <option key={p.codigo} value={p.codigo}>{p.nombre}</option>
            ))}
          </Desplegable>
        </Campo>
        <Campo id="programa-nombre" etiqueta="Nombre" obligatorio>
          <Input id="programa-nombre" value={nombre} maxLength={160} onChange={(e) => setNombre(e.target.value)} />
        </Campo>
        <Campo id="programa-objetivo" etiqueta="Objetivo">
          <Input id="programa-objetivo" value={objetivo} onChange={(e) => setObjetivo(e.target.value)} />
        </Campo>
        <Campo id="programa-meta" etiqueta="Meta" ayuda="Ejemplo: cumplir el 90 % de las actividades programadas.">
          <Input id="programa-meta" value={meta} onChange={(e) => setMeta(e.target.value)} />
        </Campo>
        <Campo id="programa-indicador" etiqueta="Indicador">
          <Input id="programa-indicador" value={indicador} onChange={(e) => setIndicador(e.target.value)} />
        </Campo>
      </div>
    </PanelEdicion>
  );
}
