// Qué formación exige cada cargo: lista, alta (curso de Capacitaciones o formación anotada a mano) y baja.
import { useState } from "react";
import { GraduationCap, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  crearRequisito, eliminarRequisito, type CatalogosFormacion, type Fuentes, type Requisito,
} from "@/services/formacionService";
import { Aviso } from "@/shared/ui/Aviso";
import { Campo } from "@/shared/ui/Campo";
import { Caja } from "@/shared/ui/Caja";
import { DialogoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import { Desplegable } from "@/shared/ui/Desplegable";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";
import { Pill } from "@/shared/ui/Pill";

export function RequisitosDeFormacion({
  requisitos,
  catalogos,
  fuentes,
  puedeGestionar,
  alCambiar,
}: {
  requisitos: Requisito[];
  catalogos: CatalogosFormacion;
  fuentes: Fuentes | null;
  puedeGestionar: boolean;
  alCambiar: () => void;
}) {
  const [nuevo, setNuevo] = useState(false);
  const [borrando, setBorrando] = useState<Requisito | null>(null);
  const [d, setD] = useState({ cargo: "", fuente: "MANUAL" as "MANUAL" | "CAPACITACIONES", curso: "", nombre: "", vigencia: "" });
  const cap = fuentes?.capacitaciones;
  const grupos = catalogos.cargos
    .map((c) => ({ cargo: c, items: requisitos.filter((r) => r.cargo_id === c.cargo_id) }))
    .filter((g) => g.items.length > 0);

  const faltan = [
    ...(d.cargo ? [] : ["Cargo"]),
    ...(d.fuente === "CAPACITACIONES" ? (d.curso ? [] : ["Curso"]) : d.nombre.trim() ? [] : ["Nombre de la formación"]),
  ];
  const abrir = () => {
    setD({ cargo: "", fuente: "MANUAL", curso: "", nombre: "", vigencia: "" });
    setNuevo(true);
  };

  return (
    <div className="space-y-4">
      {puedeGestionar ? (
        <div className="flex justify-end">
          <Button type="button" variant="rel" onClick={abrir}>
            <Plus aria-hidden="true" />
            Nuevo requisito
          </Button>
        </div>
      ) : null}

      {grupos.length === 0 ? (
        <EstadoVacio
          titulo="Aún no hay requisitos"
          descripcion="Elige un cargo y dile qué formación necesita: un curso de Capacitaciones o una formación que se anota a mano."
        />
      ) : (
        grupos.map(({ cargo, items }) => (
          <Caja key={cargo.cargo_id}>
            <h3 className="mb-3 text-base font-semibold text-rel-dark">
              {cargo.cargo} <span className="text-sm font-normal text-rel-muted">· {cargo.personas} colaboradores</span>
            </h3>
            <ul className="space-y-2">
              {items.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-rel-control border border-rel-border px-3 py-2">
                  <GraduationCap className="size-4 text-rel-muted" aria-hidden="true" />
                  <span className="min-w-40 flex-1 text-sm font-semibold text-rel-dark">{r.nombre}</span>
                  <Pill tono={r.fuente === "CAPACITACIONES" ? "info" : "neutro"}>{r.fuente === "CAPACITACIONES" ? "Capacitaciones" : "A mano"}</Pill>
                  {r.vigencia_meses ? <span className="text-xs text-rel-muted">Vigencia {r.vigencia_meses} meses</span> : null}
                  {puedeGestionar ? (
                    <Button type="button" variant="relGhost" aria-label={`Quitar: ${r.nombre} de ${r.cargo}`} onClick={() => setBorrando(r)}>
                      <Trash2 aria-hidden="true" />
                      Quitar
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          </Caja>
        ))
      )}

      {nuevo ? (
        <PanelEdicion
          abierto
          ancho="mitad"
          titulo="Nuevo requisito de formación"
          descripcion="Lo que un cargo debe tener vigente."
          textoGuardar="Agregar"
          alCerrar={() => setNuevo(false)}
          completo={faltan.length === 0}
          faltan={faltan}
          alGuardar={() =>
            crearRequisito({
              cargo_id: Number(d.cargo),
              fuente: d.fuente,
              ...(d.fuente === "CAPACITACIONES"
                ? { curso_id: d.curso }
                : { nombre: d.nombre.trim(), vigencia_meses: d.vigencia ? Number(d.vigencia) : null }),
            })
          }
          alGuardado={() => {
            setNuevo(false);
            alCambiar();
          }}
        >
          <div className="space-y-4">
            <Campo id="rq-cargo" etiqueta="Cargo" obligatorio>
              <Desplegable id="rq-cargo" value={d.cargo} onChange={(e) => setD({ ...d, cargo: e.target.value })}>
                <option value="">Elige un cargo</option>
                {catalogos.cargos.map((c) => (
                  <option key={c.cargo_id} value={c.cargo_id}>{c.cargo}</option>
                ))}
              </Desplegable>
            </Campo>
            <Campo id="rq-fuente" etiqueta="De dónde sale" obligatorio>
              <Desplegable id="rq-fuente" value={d.fuente} onChange={(e) => setD({ ...d, fuente: e.target.value as "MANUAL" | "CAPACITACIONES" })}>
                <option value="MANUAL">Formación anotada a mano</option>
                <option value="CAPACITACIONES" disabled={!cap?.disponible}>Un curso de Capacitaciones</option>
              </Desplegable>
            </Campo>
            {!cap?.disponible ? (
              <Aviso tono="info">
                {cap?.registrada
                  ? "Capacitaciones no está disponible para tu rol o tu empresa: por ahora solo puedes anotar formación a mano."
                  : "Capacitaciones no está conectado: por ahora solo puedes anotar formación a mano."}
              </Aviso>
            ) : null}
            {d.fuente === "CAPACITACIONES" ? (
              <Campo id="rq-curso" etiqueta="Curso" obligatorio ayuda="La vigencia la dice la constancia del curso.">
                <Desplegable id="rq-curso" value={d.curso} onChange={(e) => setD({ ...d, curso: e.target.value })}>
                  <option value="">Elige un curso</option>
                  {(cap?.cursos ?? []).map((c) => (
                    <option key={c.id} value={c.id}>{c.titulo}</option>
                  ))}
                </Desplegable>
              </Campo>
            ) : (
              <>
                <Campo id="rq-nombre" etiqueta="Nombre de la formación" obligatorio>
                  <Input id="rq-nombre" maxLength={160} value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} />
                </Campo>
                <Campo id="rq-vigencia" etiqueta="Vigencia en meses" ayuda="Opcional. Sin ella, lo anotado no vence.">
                  <Input id="rq-vigencia" inputMode="numeric" maxLength={3} value={d.vigencia} onChange={(e) => setD({ ...d, vigencia: e.target.value.replace(/\D/g, "") })} />
                </Campo>
              </>
            )}
          </div>
        </PanelEdicion>
      ) : null}

      <DialogoConfirmacion
        abierto={borrando !== null}
        alCerrar={() => setBorrando(null)}
        titulo="¿Quitar este requisito?"
        descripcion={borrando ? `${borrando.cargo} deja de exigir «${borrando.nombre}». Lo anotado a mano para este requisito también se borra. Queda registrado quién lo hizo.` : undefined}
        etiquetaConfirmar="Quitar"
        alConfirmar={async () => {
          if (borrando) await eliminarRequisito(borrando.id);
          setBorrando(null);
          alCambiar();
        }}
      />
    </div>
  );
}
