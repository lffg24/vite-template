// Con cuántos días de anticipación avisa cada fuente, por empresa.
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { guardarParametro, listarParametros, type ParametroFuente } from "@/services/vencimientosService";
import { Aviso } from "@/shared/ui/Aviso";
import { PanelLateral } from "@/shared/ui/PanelLateral";

export function PanelAvisos({ alCerrar, alGuardado }: { alCerrar: () => void; alGuardado: () => void }) {
  const [filas, setFilas] = useState<ParametroFuente[]>([]);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    void listarParametros().then(setFilas).catch((e: Error) => setError(e.message));
  }, []);

  const cambiar = (fuente: string, cambio: Partial<ParametroFuente>) =>
    setFilas((actual) => actual.map((f) => (f.fuente === fuente ? { ...f, ...cambio } : f)));
  const invalido = filas.some((f) => !Number.isInteger(f.dias_anticipacion) || f.dias_anticipacion < 1 || f.dias_anticipacion > 180);

  async function guardar() {
    setOcupado(true);
    setError("");
    try {
      for (const f of filas) await guardarParametro(f);
      alGuardado();
    } catch (e) {
      setError((e as Error).message);
      setOcupado(false);
    }
  }

  return (
    <PanelLateral
      abierto
      alCerrar={alCerrar}
      antetitulo="Vencimientos"
      titulo="Avisos"
      descripcion="Cuántos días antes aparece cada cosa como «por vencer» (de 1 a 180)."
      alEnviar={(e) => {
        e.preventDefault();
        void guardar();
      }}
      acciones={
        <>
          <Button type="button" variant="relOutline" onClick={alCerrar}>Cancelar</Button>
          <Button type="submit" variant="rel" disabled={ocupado || invalido || !filas.length}>Guardar</Button>
        </>
      }
    >
      <div className="space-y-4">
        {error ? <Aviso titulo="No se pudo">{error}</Aviso> : null}
        {filas.map((f) => (
          <div key={f.fuente} className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-semibold">{f.nombre}</span>
            <span className="flex items-center gap-3">
              <Input
                type="number"
                min={1}
                max={180}
                className="w-24"
                aria-label={`Días de anticipación de ${f.nombre}`}
                value={Number.isNaN(f.dias_anticipacion) ? "" : f.dias_anticipacion}
                onChange={(e) => cambiar(f.fuente, { dias_anticipacion: e.target.valueAsNumber })}
              />
              <Switch aria-label={`Incluir ${f.nombre}`} checked={f.activo} onCheckedChange={(activo) => cambiar(f.fuente, { activo })} />
            </span>
          </div>
        ))}
      </div>
    </PanelLateral>
  );
}
