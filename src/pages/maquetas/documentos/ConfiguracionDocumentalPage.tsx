// MAQUETA · Configuración de la codificación: viene una base y cada empresa la adapta.
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { Aviso } from "@/shared/ui/Aviso";
import { BotonVolver } from "@/shared/ui/BotonVolver";
import { Caja } from "@/shared/ui/Caja";
import { Campo } from "@/shared/ui/Campo";
import { Casilla } from "@/shared/ui/Casilla";
import { Desplegable } from "@/shared/ui/Desplegable";
import { EncabezadoDocumento } from "@/shared/ui/EncabezadoDocumento";
import { FilaOrdenable, ListaOrdenable } from "@/shared/ui/ListaOrdenable";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pestanas } from "@/shared/ui/Pestanas";

import { EMPRESA, SISTEMAS, TIPOS } from "./datos";

type Pestana = "codigo" | "siglas" | "encabezado";

const PIEZAS: Record<string, { nombre: string; muestra: string }> = {
  sistema: { nombre: "Sistema", muestra: "SST" },
  tipo: { nombre: "Tipo de documento", muestra: "PR" },
  proceso: { nombre: "Proceso", muestra: "GTH" },
  centro: { nombre: "Centro de trabajo", muestra: "PL01" },
};

export default function ConfiguracionDocumentalPage() {
  const [pestana, setPestana] = useState<Pestana>("codigo");
  const [orden, setOrden] = useState(["sistema", "tipo", "proceso", "centro"]);
  const [usadas, setUsadas] = useState<Record<string, boolean>>({ sistema: true, tipo: true });
  const [separador, setSeparador] = useState("-");
  const [digitos, setDigitos] = useState(3);
  const [ver, setVer] = useState({ sistema: true, proceso: false, clasificacion: true });
  const [siglas, setSiglas] = useState<Record<string, string>>({});

  const activas = orden.filter((p) => usadas[p]);
  const ejemplo = [...activas.map((p) => PIEZAS[p].muestra), "1".padStart(digitos, "0")].join(separador);
  const guardar = () => toast({ title: "Codificación guardada", description: "Es una maqueta: no se guarda nada." });

  return (
    <div className="space-y-5">
      <BotonVolver a="/maquetas/sgsst/documentos">Documentos</BotonVolver>
      <PageHeader antetitulo="Control documental" titulo="Codificación y encabezado" descripcion="Viene con una base. Cada empresa la ajusta a como ya trabaja." />

      <Pestanas<Pestana>
        etiqueta="Qué configurar"
        valor={pestana}
        alCambiar={setPestana}
        pestanas={[
          { id: "codigo", nombre: "Código" },
          { id: "siglas", nombre: "Siglas" },
          { id: "encabezado", nombre: "Encabezado" },
        ]}
      >
        {pestana === "codigo" ? (
          <div className="grid gap-4 pt-4 lg:grid-cols-2">
            <Caja papel="panel" className="space-y-4">
              <p className="text-sm text-rel-muted">Elige las piezas y arrástralas para ordenarlas. El consecutivo siempre va al final.</p>
              <ListaOrdenable ids={orden} alReordenar={setOrden} className="space-y-2">
                {orden.map((p) => (
                  <FilaOrdenable key={p} id={p} etiqueta={PIEZAS[p].nombre} className="items-center p-2">
                    <Casilla etiqueta={PIEZAS[p].nombre} marcada={!!usadas[p]} alCambiar={(m) => setUsadas({ ...usadas, [p]: m })} />
                  </FilaOrdenable>
                ))}
              </ListaOrdenable>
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
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                    <option value={4}>4</option>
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
              <Button type="button" variant="rel" disabled={!activas.length} onClick={guardar}>
                Guardar codificación
              </Button>
            </div>
          </div>
        ) : null}

        {pestana === "siglas" ? (
          <div className="grid gap-4 pt-4 lg:grid-cols-2 lg:items-start">
            {[
              { titulo: "Sistemas", lista: SISTEMAS },
              { titulo: "Tipos de documento", lista: TIPOS },
            ].map((grupo) => (
              <Caja key={grupo.titulo} papel="panel" className="space-y-3">
                <h2 className="text-base font-bold text-rel-dark">{grupo.titulo}</h2>
                <ul className="space-y-2">
                  {grupo.lista.map((item) => (
                    <li key={item.sigla} className="flex items-center justify-between gap-3">
                      <span className="text-sm text-rel-dark">{item.nombre}</span>
                      <Input
                        aria-label={`Sigla de ${item.nombre}`}
                        className="w-24 shrink-0 text-center font-semibold uppercase"
                        maxLength={6}
                        value={siglas[item.sigla] ?? item.sigla}
                        onChange={(e) => setSiglas({ ...siglas, [item.sigla]: e.target.value.toUpperCase() })}
                      />
                    </li>
                  ))}
                </ul>
              </Caja>
            ))}
          </div>
        ) : null}

        {pestana === "encabezado" ? (
          <div className="space-y-4 pt-4">
            <Caja papel="panel" className="space-y-1">
              <p className="mb-2 text-sm text-rel-muted">Empresa, tipo, título, código, versión y vigencia siempre aparecen.</p>
              <Casilla etiqueta="Mostrar el sistema" marcada={ver.sistema} alCambiar={(m) => setVer({ ...ver, sistema: m })} />
              <Casilla etiqueta="Mostrar el proceso" marcada={ver.proceso} alCambiar={(m) => setVer({ ...ver, proceso: m })} />
              <Casilla etiqueta="Mostrar la clasificación" marcada={ver.clasificacion} alCambiar={(m) => setVer({ ...ver, clasificacion: m })} />
            </Caja>
            <EncabezadoDocumento
              empresa={EMPRESA}
              sistema={ver.sistema ? "Seguridad y salud en el trabajo" : undefined}
              proceso={ver.proceso ? "Gestión del talento humano" : undefined}
              clasificacion={ver.clasificacion ? "Interno" : undefined}
              tipo="Procedimiento"
              titulo="Título del documento"
              codigo={ejemplo}
              version="1"
              estado="borrador"
            />
          </div>
        ) : null}
      </Pestanas>
    </div>
  );
}
