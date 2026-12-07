// Mapa del sistema: las cuatro fases, sus componentes y cada estándar con su
// check y su soporte. Maqueta: nada se guarda ni se sube.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Map as IconoMapa } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { Campo } from "@/shared/ui/Campo";
import { Desplegable } from "@/shared/ui/Desplegable";
import { FilaCumplimiento, type EstadoCumplimiento } from "@/shared/ui/FilaCumplimiento";
import { FiltroChips } from "@/shared/ui/FiltroChips";
import { PageHeader } from "@/shared/ui/PageHeader";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";
import { Pestanas } from "@/shared/ui/Pestanas";
import { Pill } from "@/shared/ui/Pill";
import { BarraProgreso } from "@/shared/ui/Progreso";
import { SeccionPlegable } from "@/shared/ui/SeccionPlegable";

import { ESTANDARES, type Ciclo, type Estandar } from "./estandares";
import { APLICAN, COMPONENTES } from "./mapa";
import { CICLOS, EMPRESA } from "./modelo";

type Tamano = "7" | "21" | "60";
type Tipo = "enlace" | "archivo" | "documento" | "no_aplica";
type Marca = { listo: boolean; tipo?: Tipo; detalle?: string };

const NOMBRE_TIPO: Record<Tipo, string> = { enlace: "Enlace", archivo: "Archivo", documento: "Documento del sistema", no_aplica: "No aplica" };
const DOCUMENTOS = ["SST-PO-001 · Política de SST", "SST-PR-001 · Inspecciones de seguridad", "SST-PL-001 · Plan anual de trabajo"];

// Ejemplos para que se vean los cuatro estados.
const INICIALES: Record<string, Marca> = {
  "1.1.1": { listo: true, tipo: "enlace", detalle: "https://example.com/designacion-responsable" },
  "1.1.4": { listo: true },
  "2.1.1": { listo: true, tipo: "documento", detalle: DOCUMENTOS[0] },
  "4.1.3": { listo: false, tipo: "no_aplica", detalle: "La empresa no usa esas sustancias." },
};

const estadoDe = (m?: Marca): EstadoCumplimiento =>
  m?.tipo === "no_aplica" ? "no_aplica" : !m?.listo ? "pendiente" : m.tipo ? "listo_con_soporte" : "listo_sin_soporte";

const resumen = (lista: Estandar[], marcas: Record<string, Marca>) => {
  const estados = lista.map((e) => estadoDe(marcas[e.numeral]));
  const resueltos = estados.filter((e) => e !== "pendiente").length;
  const sinSoporte = estados.filter((e) => e === "listo_sin_soporte").length;
  return { total: lista.length, resueltos, sinSoporte };
};

export default function MapaPhvaPage() {
  const navegar = useNavigate();
  const [tamano, setTamano] = useState<Tamano>("60");
  const [ciclo, setCiclo] = useState<Ciclo>("planear");
  const [marcas, setMarcas] = useState(INICIALES);
  const [editando, setEditando] = useState<Estandar | null>(null);

  const aplicables = tamano === "60" ? ESTANDARES : ESTANDARES.filter((e) => APLICAN[tamano].split(" ").includes(e.numeral));
  const poner = (numeral: string, marca: Marca) => setMarcas((m) => ({ ...m, [numeral]: marca }));

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo={EMPRESA}
        titulo="Mapa del sistema"
        descripcion="Qué pide cada fase, dónde se trabaja y qué ya está listo."
        icono={IconoMapa}
      />

      <FiltroChips<Tamano>
        etiqueta="Estándares que aplican a la empresa"
        valor={tamano}
        alCambiar={setTamano}
        opciones={[
          { valor: "7", etiqueta: "Aplican 7" },
          { valor: "21", etiqueta: "Aplican 21" },
          { valor: "60", etiqueta: "Aplican 60" },
        ]}
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {(Object.keys(CICLOS) as Ciclo[]).map((c) => {
          const r = resumen(aplicables.filter((e) => e.ciclo === c), marcas);
          return (
            <Caja key={c} papel="panel" className="space-y-2">
              <p className="text-sm font-bold text-rel-dark">{CICLOS[c]}</p>
              <p className="text-2xl font-black tabular-nums text-rel-dark">
                {r.resueltos}
                <span className="text-sm font-semibold text-rel-muted"> de {r.total}</span>
              </p>
              <BarraProgreso valor={r.total ? r.resueltos / r.total : 0} etiqueta={`Listos en ${CICLOS[c]}`} />
              <p className="text-xs text-rel-muted">{r.sinSoporte ? `${r.sinSoporte} sin soporte` : "Sin soportes pendientes"}</p>
            </Caja>
          );
        })}
      </div>

      <Pestanas<Ciclo>
        etiqueta="Fase del ciclo PHVA"
        valor={ciclo}
        alCambiar={setCiclo}
        pestanas={(Object.keys(CICLOS) as Ciclo[]).map((c) => ({ id: c, nombre: CICLOS[c], cuenta: aplicables.filter((e) => e.ciclo === c).length }))}
      >
        <div className="space-y-3 pt-4">
          {COMPONENTES.map((componente) => {
            const lista = aplicables.filter((e) => e.ciclo === ciclo && componente.numerales.split(" ").includes(e.numeral));
            if (!lista.length) return null;
            const r = resumen(lista, marcas);
            return (
              <SeccionPlegable
                key={`${ciclo}-${componente.nombre}`}
                titulo={componente.nombre}
                estado={<Pill tono={r.resueltos === r.total ? "exito" : "neutro"}>{r.resueltos} de {r.total}</Pill>}
                accion={
                  componente.ruta ? (
                    <Button type="button" variant="relOutline" onClick={() => navegar(componente.ruta!)}>
                      Abrir
                      <ArrowRight aria-hidden="true" />
                    </Button>
                  ) : (
                    <span className="text-xs text-rel-muted">Pantalla por construir</span>
                  )
                }
              >
                <ul className="space-y-2">
                  {lista.map((e) => {
                    const marca = marcas[e.numeral];
                    return (
                      <li key={e.numeral}>
                        <FilaCumplimiento
                          codigo={e.numeral}
                          titulo={e.nombre}
                          seDemuestraCon={e.soporte}
                          estado={estadoDe(marca)}
                          soporte={marca?.tipo ? `${NOMBRE_TIPO[marca.tipo]}: ${marca.detalle}` : undefined}
                          alMarcar={(listo) => poner(e.numeral, { ...marca, listo })}
                          alGestionarSoporte={() => setEditando(e)}
                        />
                      </li>
                    );
                  })}
                </ul>
              </SeccionPlegable>
            );
          })}
        </div>
      </Pestanas>

      {editando ? (
        <PanelSoporte
          estandar={editando}
          marca={marcas[editando.numeral]}
          alCerrar={() => setEditando(null)}
          alGuardar={(marca) => poner(editando.numeral, marca)}
        />
      ) : null}
    </div>
  );
}

function PanelSoporte({
  estandar,
  marca,
  alCerrar,
  alGuardar,
}: {
  estandar: Estandar;
  marca?: Marca;
  alCerrar: () => void;
  alGuardar: (marca: Marca) => void;
}) {
  const [tipo, setTipo] = useState<Tipo>(marca?.tipo ?? "enlace");
  const [detalle, setDetalle] = useState(marca?.detalle ?? "");
  const completo =
    tipo === "enlace" ? /^https:\/\/\S+\.\S+/.test(detalle.trim()) : tipo === "no_aplica" ? detalle.trim().length >= 10 : Boolean(detalle);

  return (
    <PanelEdicion
      abierto
      titulo={`Soporte de ${estandar.numeral}`}
      descripcion={`${estandar.nombre}. Se demuestra con: ${estandar.soporte}.`}
      completo={completo}
      alCerrar={alCerrar}
      alGuardar={async () => alGuardar({ listo: tipo !== "no_aplica", tipo, detalle: detalle.trim() })}
      alGuardado={alCerrar}
    >
      <FiltroChips<Tipo>
        etiqueta="Tipo de soporte"
        valor={tipo}
        alCambiar={(t) => {
          setTipo(t);
          setDetalle("");
        }}
        opciones={(Object.keys(NOMBRE_TIPO) as Tipo[]).map((t) => ({ valor: t, etiqueta: NOMBRE_TIPO[t] }))}
      />
      {tipo === "enlace" ? (
        <Campo id="soporte-enlace" etiqueta="Dirección donde está disponible" obligatorio ayuda="Debe empezar por https://. La plataforma no copia el archivo ni controla quién puede abrirlo.">
          <Input id="soporte-enlace" type="url" maxLength={500} value={detalle} onChange={(e) => setDetalle(e.target.value)} />
        </Campo>
      ) : tipo === "archivo" ? (
        <>
          <Campo id="soporte-archivo" etiqueta="Archivo" obligatorio ayuda="PDF o imagen, hasta 25 MB.">
            <Input id="soporte-archivo" type="file" accept="application/pdf,image/*" onChange={(e) => setDetalle(e.target.files?.[0]?.name ?? "")} />
          </Campo>
          <Aviso tono="info" titulo="En la maqueta no se sube nada">
            La carga se habilita cuando cerremos el almacenamiento.
          </Aviso>
        </>
      ) : tipo === "documento" ? (
        <Campo id="soporte-documento" etiqueta="Documento vigente" obligatorio ayuda="En el producto solo aparecen los aprobados.">
          <Desplegable id="soporte-documento" value={detalle} onChange={(e) => setDetalle(e.target.value)}>
            <option value="">Elige un documento</option>
            {DOCUMENTOS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </Desplegable>
        </Campo>
      ) : (
        <Campo id="soporte-no-aplica" etiqueta="Por qué no aplica" obligatorio ayuda="Al menos diez letras. Queda quién lo declaró y cuándo.">
          <Input id="soporte-no-aplica" maxLength={300} value={detalle} onChange={(e) => setDetalle(e.target.value)} />
        </Campo>
      )}
    </PanelEdicion>
  );
}
