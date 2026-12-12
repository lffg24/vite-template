// Registrar o editar un caso: qué pasó, a quién y los datos propios de su tipo.
//
// Los campos del tipo vienen del servidor (parametría): esta pantalla no sabe qué es un
// accidente. Nunca se piden datos clínicos; el servidor tampoco los admite.
import { useEffect, useState } from "react";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  buscarPersonasCaso, crearCaso, editarCaso, type CampoCaso, type CasoDetalle, type TipoCaso,
} from "@/services/casosService";
import { Campo } from "@/shared/ui/Campo";
import { DatePicker, isoLocal } from "@/shared/ui/DatePicker";
import { Desplegable } from "@/shared/ui/Desplegable";
import { GrupoDeCampos } from "@/shared/ui/GrupoDeCampos";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";

type Valores = Record<string, string>;

function CampoDelTipo({ campo, valor, alCambiar }: { campo: CampoCaso; valor: string; alCambiar: (v: string) => void }) {
  const id = `caso-${campo.clave}`;
  return (
    <Campo id={id} etiqueta={campo.etiqueta} ayuda={campo.ayuda || undefined}>
      {campo.tipo === "opcion" ? (
        <Desplegable id={id} value={valor} onChange={(e) => alCambiar(e.target.value)}>
          <option value="">Sin indicar</option>
          {campo.opciones.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
        </Desplegable>
      ) : campo.tipo === "fecha" ? (
        <DatePicker id={id} value={valor} onChange={alCambiar} max={isoLocal(new Date())} label={campo.etiqueta} hideLabel />
      ) : campo.tipo === "numero" ? (
        <Input id={id} type="number" inputMode="numeric" min={0} max={9999} step={1} value={valor} onChange={(e) => alCambiar(e.target.value)} />
      ) : (
        <Textarea id={id} rows={2} maxLength={500} value={valor} onChange={(e) => alCambiar(e.target.value)} />
      )}
    </Campo>
  );
}

export function FormularioCaso({
  tipos,
  caso,
  puedeVerPersonas,
  alCerrar,
  alGuardado,
}: {
  tipos: TipoCaso[];
  caso: CasoDetalle | null;
  puedeVerPersonas: boolean;
  alCerrar: () => void;
  alGuardado: (id: string) => void;
}) {
  const [tipoClave, setTipoClave] = useState(caso?.tipo ?? "");
  const [titulo, setTitulo] = useState(caso?.titulo ?? "");
  const [fecha, setFecha] = useState(caso?.ocurrio_el ?? isoLocal(new Date()));
  const [lugar, setLugar] = useState(caso?.lugar ?? "");
  const [descripcion, setDescripcion] = useState(caso?.descripcion ?? "");
  const [responsable, setResponsable] = useState(caso?.responsable ?? "");
  const [datos, setDatos] = useState<Valores>(
    Object.fromEntries(Object.entries(caso?.datos ?? {}).map(([k, v]) => [k, String(v)])),
  );
  const persona = caso?.persona && !caso.persona.oculta ? caso.persona : null;
  const [empleadoId, setEmpleadoId] = useState(persona?.empleado_id ? String(persona.empleado_id) : "");
  const [libre, setLibre] = useState(persona && !persona.empleado_id ? (persona.nombre ?? "") : "");
  const [busqueda, setBusqueda] = useState("");
  const [candidatos, setCandidatos] = useState<{ id: number; nombre: string }[]>(
    persona?.empleado_id ? [{ id: persona.empleado_id, nombre: persona.nombre ?? "" }] : [],
  );
  const creado = useState({ id: caso?.id ?? "" })[0];

  const tipo = tipos.find((t) => t.clave === tipoClave) ?? null;
  const mostrarPersona = Boolean(tipo?.pide_persona) && puedeVerPersonas;

  useEffect(() => {
    if (!mostrarPersona) return;
    let vigente = true;
    buscarPersonasCaso(busqueda).then((l) => vigente && setCandidatos((previos) => {
      const elegido = previos.find((p) => String(p.id) === empleadoId);
      return elegido && !l.some((p) => p.id === elegido.id) ? [elegido, ...l] : l;
    })).catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [busqueda, mostrarPersona, empleadoId]);

  const cambiarTipo = (clave: string) => {
    setTipoClave(clave);
    setDatos({});
  };
  const numeroValido = (c: CampoCaso) => {
    const v = datos[c.clave];
    return c.tipo !== "numero" || !v || (Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 9999);
  };
  const malos = tipo?.campos.filter((c) => !numeroValido(c)) ?? [];
  const completo = Boolean(tipo) && Boolean(titulo.trim()) && Boolean(fecha) && malos.length === 0 && !(empleadoId && libre.trim());
  const faltan = [
    ...(tipo ? [] : ["Tipo de caso"]), ...(titulo.trim() ? [] : ["Título"]), ...(fecha ? [] : ["Fecha"]),
    ...malos.map((c) => `${c.etiqueta} (un número de 0 a 9999)`),
    ...(empleadoId && libre.trim() ? ["Elige un colaborador o escribe un nombre, no ambos"] : []),
  ];

  return (
    <PanelEdicion
      abierto
      ancho="mitad"
      titulo={caso ? `Editar el caso ${caso.numero}` : "Registrar un caso"}
      descripcion="Cuenta qué pasó, sin datos clínicos: ni diagnósticos ni historia médica."
      textoGuardar={caso ? "Guardar" : "Registrar caso"}
      alCerrar={alCerrar}
      completo={completo}
      faltan={faltan}
      alGuardar={async () => {
        const cuerpo = {
          titulo: titulo.trim(), descripcion: descripcion.trim() || null, ocurrio_el: fecha,
          lugar: lugar.trim() || null, responsable: responsable.trim() || null,
          datos: Object.fromEntries(
            (tipo?.campos ?? []).filter((c) => datos[c.clave]?.trim()).map((c) => [c.clave, c.tipo === "numero" ? Number(datos[c.clave]) : datos[c.clave].trim()]),
          ),
          ...(mostrarPersona ? { empleado_id: empleadoId ? Number(empleadoId) : null, persona_libre: libre.trim() || null } : {}),
        };
        if (caso) {
          await editarCaso(caso.id, cuerpo);
        } else {
          creado.id = (await crearCaso({ ...cuerpo, tipo: tipoClave })).id;
        }
      }}
      alGuardado={() => alGuardado(creado.id)}
    >
      <div className="space-y-4">
        <GrupoDeCampos titulo="Qué pasó" apoyo={tipo?.descripcion}>
          <Campo id="caso-tipo" etiqueta="Tipo de caso" obligatorio>
            {caso ? (
              <p className="min-h-11 py-2.5 text-sm text-rel-dark">{tipo?.nombre}</p>
            ) : (
              <Desplegable id="caso-tipo" value={tipoClave} onChange={(e) => cambiarTipo(e.target.value)}>
                <option value="">Elige el tipo</option>
                {tipos.map((t) => <option key={t.clave} value={t.clave}>{t.nombre}</option>)}
              </Desplegable>
            )}
          </Campo>
          <Campo id="caso-titulo" etiqueta="Título" obligatorio ayuda="Una frase que lo identifique.">
            <Input id="caso-titulo" value={titulo} maxLength={160} onChange={(e) => setTitulo(e.target.value)} />
          </Campo>
          <Campo id="caso-fecha" etiqueta="Cuándo ocurrió" obligatorio>
            <DatePicker id="caso-fecha" value={fecha} onChange={setFecha} max={isoLocal(new Date())} label="Cuándo ocurrió" hideLabel />
          </Campo>
          <Campo id="caso-lugar" etiqueta="Dónde">
            <Input id="caso-lugar" value={lugar} maxLength={160} onChange={(e) => setLugar(e.target.value)} />
          </Campo>
          <div className="sm:col-span-2">
            <Campo id="caso-descripcion" etiqueta="Qué pasó, en pocas líneas">
              <Textarea id="caso-descripcion" rows={3} maxLength={4000} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
            </Campo>
          </div>
        </GrupoDeCampos>

        {tipo?.pide_persona ? (
          <GrupoDeCampos titulo="Quién" apoyo="La persona afectada solo la ven quienes tienen ese permiso.">
            {mostrarPersona ? (
              <>
                <Campo id="caso-buscar" etiqueta="Buscar colaborador">
                  <Input id="caso-buscar" type="search" value={busqueda} maxLength={60} onChange={(e) => setBusqueda(e.target.value)} />
                </Campo>
                <Campo id="caso-colaborador" etiqueta="Colaborador">
                  <Desplegable id="caso-colaborador" value={empleadoId} onChange={(e) => setEmpleadoId(e.target.value)}>
                    <option value="">Ninguno</option>
                    {candidatos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                  </Desplegable>
                </Campo>
                <div className="sm:col-span-2">
                  <Campo id="caso-libre" etiqueta="O escribe el nombre" ayuda="Para contratistas, visitantes o quien no esté registrado.">
                    <Input id="caso-libre" value={libre} maxLength={160} onChange={(e) => setLibre(e.target.value)} />
                  </Campo>
                </div>
              </>
            ) : (
              <p className="text-sm text-rel-muted sm:col-span-2">
                Quien tenga el permiso de ver la persona afectada podrá indicarla.
              </p>
            )}
            <Campo id="caso-responsable" etiqueta="Responsable del caso" ayuda="Un nombre o cargo, como lo usan en la empresa.">
              <Input id="caso-responsable" value={responsable} maxLength={120} onChange={(e) => setResponsable(e.target.value)} />
            </Campo>
          </GrupoDeCampos>
        ) : tipo ? (
          <GrupoDeCampos titulo="Quién lo atiende">
            <Campo id="caso-responsable" etiqueta="Responsable del caso">
              <Input id="caso-responsable" value={responsable} maxLength={120} onChange={(e) => setResponsable(e.target.value)} />
            </Campo>
          </GrupoDeCampos>
        ) : null}

        {tipo && tipo.campos.length > 0 ? (
          <GrupoDeCampos titulo={`Datos del ${tipo.nombre.toLowerCase()}`}>
            {tipo.campos.map((c) => (
              <div key={c.clave} className={c.tipo === "texto" ? "sm:col-span-2" : undefined}>
                <CampoDelTipo campo={c} valor={datos[c.clave] ?? ""} alCambiar={(v) => setDatos((d) => ({ ...d, [c.clave]: v }))} />
              </div>
            ))}
          </GrupoDeCampos>
        ) : null}
      </div>
    </PanelEdicion>
  );
}
