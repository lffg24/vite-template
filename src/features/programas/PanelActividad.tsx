// Una actividad: qué es y, mes a mes, qué se hizo. Aquí se registra la ejecución.
import { useState } from "react";
import { CheckCircle2, ExternalLink, Pencil, Trash2, Undo2 } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registrarEjecucion, retirarActividad, type ActividadPrograma, type EstadoMes } from "@/services/programasService";
import { Aviso } from "@/shared/ui/Aviso";
import { Caja } from "@/shared/ui/Caja";
import { Campo } from "@/shared/ui/Campo";
import { DatePicker, isoLocal } from "@/shared/ui/DatePicker";
import { DialogoConfirmacion } from "@/shared/ui/DialogoConfirmacion";
import { PanelLateral } from "@/shared/ui/PanelLateral";
import { Pill, type TonoPill } from "@/shared/ui/Pill";

import { fechaCorta, MESES } from "./formato";

const ESTADO: Record<EstadoMes, { texto: string; tono: TonoPill }> = {
  programada: { texto: "Programada", tono: "info" },
  hecha: { texto: "Hecha", tono: "exito" },
  atrasada: { texto: "Atrasada", tono: "peligro" },
};

export function PanelActividad({
  programaId,
  actividad,
  anio,
  puedeGestionar,
  puedeEjecutar,
  alCerrar,
  alCambiar,
  alEditar,
}: {
  programaId: string;
  actividad: ActividadPrograma;
  anio: number;
  puedeGestionar: boolean;
  puedeEjecutar: boolean;
  alCerrar: () => void;
  alCambiar: () => void;
  alEditar: () => void;
}) {
  const hoy = isoLocal(new Date());
  const [registrando, setRegistrando] = useState<number | null>(null);
  const [fecha, setFecha] = useState(hoy);
  const [nota, setNota] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [retirando, setRetirando] = useState(false);

  const correr = async (accion: () => Promise<unknown>) => {
    setOcupado(true);
    setError("");
    try {
      await accion();
      setRegistrando(null);
      setNota("");
      alCambiar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  const meses = Object.entries(actividad.meses).map(([n, m]) => [Number(n), m] as const).sort((a, b) => a[0] - b[0]);
  const dato = (etiqueta: string, valor: string | null) =>
    valor ? (
      <div>
        <dt className="text-xs text-rel-muted">{etiqueta}</dt>
        <dd className="text-sm text-rel-dark">{valor}</dd>
      </div>
    ) : null;

  return (
    <>
      <PanelLateral
        abierto
        alCerrar={alCerrar}
        antetitulo={[actividad.ciclo, actividad.estandar ? `Estándar ${actividad.estandar}` : null].filter(Boolean).join(" · ") || "Actividad"}
        titulo={actividad.nombre}
        acciones={
          puedeGestionar ? (
            <>
              <Button type="button" variant="outline" onClick={alEditar}>
                <Pencil aria-hidden="true" />
                Editar
              </Button>
              <Button type="button" variant="outline" onClick={() => setRetirando(true)}>
                <Trash2 aria-hidden="true" />
                Retirar
              </Button>
            </>
          ) : undefined
        }
      >
        <dl className="grid gap-3 sm:grid-cols-2">
          {dato("Responsable", actividad.responsable)}
          {dato("Recursos", actividad.recursos)}
          {dato("Evidencia esperada", actividad.evidencia)}
        </dl>

        {actividad.vinculo ? (
          <div className="mt-4">
            {actividad.vinculo.consultado ? (
              <p className="flex flex-wrap items-center gap-2 text-sm text-rel-dark">
                Se hace en <strong>{actividad.vinculo.nombre}</strong>
                {actividad.vinculo.ruta ? (
                  <Link className="inline-flex items-center gap-1 text-rel-primary underline" to={actividad.vinculo.ruta}>
                    Abrir
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </Link>
                ) : null}
              </p>
            ) : (
              <Aviso tono="info" titulo="Sin consultar">
                Esta actividad se hace en {actividad.vinculo.nombre}, pero tu rol no puede consultarlo. Eso no quiere decir que no se haya hecho.
              </Aviso>
            )}
          </div>
        ) : null}

        <h3 className="mt-6 text-sm font-semibold text-rel-dark">Mes a mes de {anio}</h3>
        {error ? <p role="alert" className="mt-2 text-sm text-rel-danger">{error}</p> : null}
        <ul className="mt-2 divide-y divide-rel-border">
          {meses.map(([mes, m]) => (
            <li key={mes} className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <span className="w-24 font-semibold text-rel-dark">{MESES[mes - 1]}</span>
                  <Pill tono={ESTADO[m.estado].tono}>{ESTADO[m.estado].texto}</Pill>
                </span>
                {puedeEjecutar && registrando !== mes ? (
                  m.estado === "hecha" ? (
                    <Button type="button" variant="outline" disabled={ocupado} onClick={() => void correr(() => registrarEjecucion(programaId, actividad.id, mes, null))}>
                      <Undo2 aria-hidden="true" />
                      Deshacer
                    </Button>
                  ) : (
                    <Button type="button" variant="outline" onClick={() => { setRegistrando(mes); setFecha(hoy); setNota(""); }}>
                      <CheckCircle2 aria-hidden="true" />
                      Registrar ejecución
                    </Button>
                  )
                ) : null}
              </div>
              {m.sugerida && registrando !== mes ? (
                <div className="mt-2 flex flex-wrap items-center gap-2 rounded-rel-control bg-rel-info-subtle px-3 py-2 text-sm text-rel-dark">
                  <span className="min-w-40 flex-1">
                    {actividad.vinculo?.nombre} registra {m.sugerida.cantidad} el {fechaCorta(m.sugerida.fecha)}.
                  </span>
                  {puedeEjecutar ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={ocupado}
                      onClick={() => void correr(() => registrarEjecucion(programaId, actividad.id, mes, m.sugerida!.fecha))}
                    >
                      Usar esta fecha
                    </Button>
                  ) : null}
                </div>
              ) : null}
              {m.ejecutado_en ? (
                <p className="mt-1 text-xs text-rel-muted">
                  Ejecutada el {fechaCorta(m.ejecutado_en)}
                  {m.observacion ? ` · ${m.observacion}` : ""}
                </p>
              ) : null}
              {registrando === mes ? (
                <Caja papel="fila" tono="hundida" className="mt-3 space-y-3">
                  <DatePicker id={`ej-fecha-${mes}`} label="Fecha en que se hizo" value={fecha} onChange={setFecha} max={hoy} min={`${anio}-01-01`} required />
                  <Campo id={`ej-nota-${mes}`} etiqueta="Observación" ayuda="Opcional. Qué se hizo o dónde queda el registro.">
                    <Input id={`ej-nota-${mes}`} value={nota} maxLength={1000} onChange={(e) => setNota(e.target.value)} />
                  </Campo>
                  <div className="flex gap-2">
                    <Button type="button" variant="rel" disabled={ocupado || !fecha} onClick={() => void correr(() => registrarEjecucion(programaId, actividad.id, mes, fecha, nota))}>
                      Guardar ejecución
                    </Button>
                    <Button type="button" variant="outline" disabled={ocupado} onClick={() => setRegistrando(null)}>
                      Cancelar
                    </Button>
                  </div>
                </Caja>
              ) : null}
            </li>
          ))}
        </ul>
      </PanelLateral>

      <DialogoConfirmacion
        abierto={retirando}
        alCerrar={() => setRetirando(false)}
        titulo="¿Retirar esta actividad?"
        descripcion="Deja de contar en el cronograma y en las cifras. Lo ejecutado queda en el historial."
        etiquetaConfirmar="Retirar"
        alConfirmar={async () => {
          await retirarActividad(programaId, actividad.id);
          setRetirando(false);
          alCerrar();
          alCambiar();
        }}
      />
    </>
  );
}
