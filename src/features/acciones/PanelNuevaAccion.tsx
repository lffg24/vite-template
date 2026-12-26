// Solo lo necesario para empezar; la causa se pide al iniciar.
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { crearAccion, type TipoAccion } from "@/services/accionesService";
import { Aviso } from "@/shared/ui/Aviso";
import { Campo } from "@/shared/ui/Campo";
import { OpcionesSegmentadas } from "@/shared/ui/OpcionesSegmentadas";
import { PanelLateral } from "@/shared/ui/PanelLateral";

export type OrigenElegido = { tipo: string; id: string; rotulo: string };

export function PanelNuevaAccion({
  origen, alCerrar, alCreada,
}: {
  origen: OrigenElegido | null;
  alCerrar: () => void;
  alCreada: () => void;
}) {
  const [tipo, setTipo] = useState<TipoAccion>("correctiva");
  const [titulo, setTitulo] = useState("");
  const [responsable, setResponsable] = useState("");
  const [fecha, setFecha] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const completo = titulo.trim() !== "" && responsable.trim() !== "" && fecha !== "";

  async function guardar() {
    setOcupado(true);
    setError("");
    try {
      await crearAccion({
        tipo, titulo, responsable, vence_el: fecha,
        ...(origen ? { origen_tipo: origen.tipo, origen_id: origen.id } : {}),
      });
      alCreada();
    } catch (e) {
      setError((e as Error).message);
      setOcupado(false);
    }
  }

  return (
    <PanelLateral
      abierto
      alCerrar={alCerrar}
      antetitulo={origen?.rotulo ?? "Acción"}
      titulo="Nueva acción"
      descripcion="Solo lo necesario para empezar."
      alEnviar={(e) => {
        e.preventDefault();
        if (completo) void guardar();
      }}
      acciones={
        <>
          <Button type="button" variant="relOutline" onClick={alCerrar}>Cancelar</Button>
          <Button type="submit" variant="rel" disabled={!completo || ocupado}>Crear</Button>
        </>
      }
    >
      <div className="space-y-4">
        {error ? <Aviso titulo="No se pudo">{error}</Aviso> : null}
        <Campo id="accion-titulo" etiqueta="Qué hay que hacer" obligatorio ayuda="No escribas diagnósticos ni datos de salud.">
          <Input maxLength={160} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        </Campo>
        <OpcionesSegmentadas<TipoAccion>
          leyenda="Tipo"
          valor={tipo}
          alCambiar={setTipo}
          opciones={[
            { valor: "correctiva", etiqueta: "Correctiva" },
            { valor: "preventiva", etiqueta: "Preventiva" },
            { valor: "mejora", etiqueta: "De mejora" },
          ]}
        />
        <Campo id="accion-responsable" etiqueta="A cargo" obligatorio>
          <Input maxLength={120} value={responsable} onChange={(e) => setResponsable(e.target.value)} />
        </Campo>
        <Campo id="accion-vence" etiqueta="Fecha límite" obligatorio>
          <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </Campo>
      </div>
    </PanelLateral>
  );
}
