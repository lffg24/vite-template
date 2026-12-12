// Anotar a mano que un colaborador hizo una formación, y ver lo ya anotado.
import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  crearRegistroFormacion, eliminarRegistroFormacion, listarRegistrosFormacion, type RegistroManual, type Requisito,
} from "@/services/formacionService";
import { Campo } from "@/shared/ui/Campo";
import { EsqueletoLista, ZonaCargando } from "@/shared/ui/Esqueleto";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { DatePicker, isoLocal } from "@/shared/ui/DatePicker";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";

import { fechaFormacion } from "./formatoFormacion";

export function RegistroDeFormacion({
  requisito,
  empleadoId,
  nombre,
  puedeGestionar,
  alCerrar,
  alCambiar,
}: {
  requisito: Requisito;
  empleadoId: number;
  nombre: string;
  puedeGestionar: boolean;
  alCerrar: () => void;
  alCambiar: () => void;
}) {
  const hoy = isoLocal(new Date());
  const [fecha, setFecha] = useState("");
  const [vence, setVence] = useState("");
  const [soporte, setSoporte] = useState("");
  const [previos, setPrevios] = useState<RegistroManual[] | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    listarRegistrosFormacion(requisito.id, empleadoId)
      .then((r) => vigente && setPrevios(r))
      .catch(() => vigente && setPrevios([]));
    return () => {
      vigente = false;
    };
  }, [requisito.id, empleadoId, intento]);

  const faltan = [
    ...(fecha ? [] : ["Fecha en que la hizo"]),
    ...(!soporte || soporte.toLowerCase().startsWith("https://") ? [] : ["Enlace que empiece por https://"]),
  ];

  return (
    <PanelEdicion
      abierto
      ancho="mitad"
      titulo={puedeGestionar ? "Anotar formación realizada" : "Formación anotada"}
      descripcion={`${nombre} · ${requisito.nombre}`}
      textoGuardar="Anotar"
      alCerrar={alCerrar}
      completo={puedeGestionar && faltan.length === 0}
      faltan={faltan}
      alGuardar={() =>
        crearRegistroFormacion({ requisito_id: requisito.id, empleado_id: empleadoId, fecha, vence_el: vence || null, soporte_url: soporte.trim() || null })
      }
      alGuardado={() => {
        alCambiar();
        alCerrar();
      }}
    >
      <div className="space-y-4">
        {puedeGestionar ? (
          <>
            <DatePicker id="rf-fecha" label="Fecha en que la hizo" value={fecha} onChange={setFecha} max={hoy} required />
            <DatePicker
              id="rf-vence"
              label="Vence el"
              value={vence}
              onChange={setVence}
              min={fecha || undefined}
              describedBy="rf-vence-ayuda"
            />
            <p id="rf-vence-ayuda" className="-mt-2 text-xs text-rel-muted">
              Opcional. {requisito.vigencia_meses ? `Si lo dejas vacío vence a los ${requisito.vigencia_meses} meses.` : "Si lo dejas vacío no vence."}
            </p>
            <Campo id="rf-soporte" etiqueta="Enlace al certificado" ayuda="Dónde está guardado (https://).">
              <Input id="rf-soporte" inputMode="url" maxLength={500} value={soporte} onChange={(e) => setSoporte(e.target.value)} />
            </Campo>
          </>
        ) : null}
        <section aria-label="Lo ya anotado">
          <h3 className="mb-2 text-sm font-bold text-rel-dark">Lo ya anotado</h3>
          {previos === null ? (
            <ZonaCargando cargando esqueleto={<EsqueletoLista fichas={2} />} etiqueta="Cargando lo ya anotado"><></></ZonaCargando>
          ) : previos.length === 0 ? (
            <EstadoVacio escena="sgsstCapacitacion" titulo="Aún no se ha anotado nada" descripcion="Cuando se anote una formación de esta persona aparecerá aquí." />
          ) : (
            <ul className="space-y-2">
              {previos.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-rel-control border border-rel-border px-3 py-2 text-sm">
                  <span className="min-w-32 flex-1 text-rel-dark">
                    {fechaFormacion(r.fecha)}
                    {r.vence_el ? ` · vence ${fechaFormacion(r.vence_el)}` : ""}
                  </span>
                  {r.soporte_url ? (
                    <a className="text-rel-primary underline" href={r.soporte_url} target="_blank" rel="noopener noreferrer">Certificado</a>
                  ) : null}
                  {puedeGestionar ? (
                    <Button
                      type="button"
                      variant="relGhost"
                      aria-label={`Quitar el registro del ${fechaFormacion(r.fecha)}`}
                      onClick={async () => {
                        await eliminarRegistroFormacion(r.id);
                        setIntento((n) => n + 1);
                        alCambiar();
                      }}
                    >
                      <Trash2 aria-hidden="true" />
                      Quitar
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </PanelEdicion>
  );
}
