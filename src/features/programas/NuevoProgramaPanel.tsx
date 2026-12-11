// Alta de un programa: de cero o a partir de una plantilla que la empresa ajusta.
import { useEffect, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import {
  crearPrograma, listarIndicadores, listarPlantillas, type Indicador, type IndicadorCodigo, type PlantillaPrograma,
} from "@/services/programasService";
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
  const [indicador, setIndicador] = useState<IndicadorCodigo | "">("");
  const [indicadores, setIndicadores] = useState<Indicador[]>([]);
  const creado = useRef("");

  useEffect(() => {
    void listarPlantillas().then(setPlantillas).catch(() => undefined);
    void listarIndicadores().then(setIndicadores).catch(() => undefined);
  }, []);

  const elegir = (codigo: string) => {
    setPlantilla(codigo);
    const p = plantillas.find((x) => x.codigo === codigo);
    if (p && !nombre.trim()) setNombre(p.nombre);
  };
  const elegida = plantillas.find((p) => p.codigo === plantilla);
  const elegido = indicadores.find((i) => i.codigo === indicador);
  const metaNumero = meta === "" ? null : Number(meta);
  const metaValida = metaNumero === null || (Number.isInteger(metaNumero) && metaNumero >= 1 && metaNumero <= 100);

  return (
    <PanelEdicion
      abierto
      ancho="mitad"
      titulo="Nuevo programa"
      descripcion={`Programa de ${anio}. Lo ajustas después: actividades, meses y responsables.`}
      textoGuardar="Crear programa"
      alCerrar={alCerrar}
      completo={Boolean(nombre.trim()) && metaValida}
      faltan={[...(nombre.trim() ? [] : ["Nombre"]), ...(metaValida ? [] : ["Meta (un número de 1 a 100)"])]}
      alGuardar={async () => {
        const nuevo = await crearPrograma({
          clave: clave(nombre) || "programa", anio, nombre: nombre.trim(), objetivo: objetivo.trim() || null,
          meta_porcentaje: metaNumero, indicador_codigo: indicador || null,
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            id="programa-meta"
            etiqueta="Meta (%)"
            ayuda="Un número de 1 a 100. Ejemplo: 90 es cumplir el 90 % de lo programado."
            error={metaValida ? undefined : "Escribe un número entero de 1 a 100."}
          >
            <Input id="programa-meta" type="number" inputMode="numeric" min={1} max={100} step={1} value={meta} onChange={(e) => setMeta(e.target.value)} />
          </Campo>
          <Campo
            id="programa-indicador"
            etiqueta="Indicador"
            ayuda={elegido ? elegido.descripcion : "La cifra con la que se mide la meta. El sistema la calcula sola."}
          >
            <Desplegable id="programa-indicador" value={indicador} onChange={(e) => setIndicador(e.target.value as IndicadorCodigo | "")}>
              <option value="">Sin indicador</option>
              {indicadores.map((x) => (
                <option key={x.codigo} value={x.codigo}>{x.nombre}</option>
              ))}
            </Desplegable>
          </Campo>
        </div>
      </div>
    </PanelEdicion>
  );
}
