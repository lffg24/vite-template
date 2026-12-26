// Cada movimiento pide solo lo que ese paso exige. El servidor decide; aquí se pregunta.
import { useState } from "react";

import { Input } from "@/components/ui/input";
import {
  anularAccion, avanzarAccion, reprogramarAccion, verificarAccion, type Accion,
} from "@/services/accionesService";
import { Aviso } from "@/shared/ui/Aviso";
import { Campo } from "@/shared/ui/Campo";
import { CampoTexto } from "@/shared/ui/CampoTexto";
import { OpcionesSegmentadas } from "@/shared/ui/OpcionesSegmentadas";
import { DialogoTransicion } from "@/shared/ui/tablero";

export type Movimiento = "avanzar" | "verificar" | "fecha" | "anular";

export function DialogoDeAccion({
  accion, movimiento, alCerrar, alHecho,
}: {
  accion: Accion;
  movimiento: Movimiento;
  alCerrar: () => void;
  alHecho: () => void;
}) {
  const iniciando = movimiento === "avanzar" && accion.paso === "por_iniciar";
  const [texto, setTexto] = useState("");
  const [eficaz, setEficaz] = useState<"si" | "no" | null>(null);
  const [fecha, setFecha] = useState(accion.vence_el);

  const titulos: Record<Movimiento, string> = {
    avanzar: iniciando ? "Iniciar" : "Marcar como hecha",
    verificar: "Verificar eficacia",
    fecha: "Cambiar la fecha límite",
    anular: "Anular la acción",
  };
  const preguntas: Record<Movimiento, string> = {
    avanzar: iniciando ? "Qué causó el problema" : "Qué se hizo",
    verificar: "Cómo se comprobó",
    fecha: "Por qué cambia",
    anular: "Por qué se anula",
  };
  // Preventiva y de mejora pueden empezar sin causa; la correctiva no.
  const opcional = iniciando && accion.tipo !== "correctiva";
  const valido =
    (opcional || texto.trim().length > 0) &&
    (movimiento !== "verificar" || eficaz !== null) &&
    (movimiento !== "fecha" || (fecha !== "" && fecha !== accion.vence_el));

  async function confirmar() {
    const nota = texto.trim();
    if (movimiento === "avanzar") await avanzarAccion(accion.id, accion.version, nota);
    else if (movimiento === "verificar") await verificarAccion(accion.id, accion.version, eficaz === "si", nota);
    else if (movimiento === "fecha") await reprogramarAccion(accion.id, accion.version, fecha, nota);
    else await anularAccion(accion.id, accion.version, nota);
    alHecho();
  }

  return (
    <DialogoTransicion
      abierto
      alCerrar={alCerrar}
      titulo={titulos[movimiento]}
      descripcion={accion.titulo}
      textoConfirmar={eficaz === "no" ? "Devolver a ejecución" : "Confirmar"}
      valido={valido}
      alConfirmar={confirmar}
    >
      {movimiento === "verificar" ? (
        <>
          {accion.la_hizo_usted ? (
            <Aviso tono="atencion" titulo="Vas a verificar tu propio trabajo">
              Se permite, y queda registrado que fue la misma persona.
            </Aviso>
          ) : null}
          <OpcionesSegmentadas<"si" | "no">
            leyenda="¿Resolvió el problema?"
            valor={eficaz}
            alCambiar={setEficaz}
            opciones={[
              { valor: "si", etiqueta: "Sí, fue eficaz", tono: "exito" },
              { valor: "no", etiqueta: "No", tono: "peligro" },
            ]}
          />
        </>
      ) : null}
      {movimiento === "fecha" ? (
        <Campo id="accion-fecha" etiqueta="Nueva fecha límite" obligatorio>
          <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </Campo>
      ) : null}
      <CampoTexto
        id="accion-nota"
        etiqueta={opcional ? `${preguntas[movimiento]} (opcional)` : preguntas[movimiento]}
        valor={texto}
        alCambiar={setTexto}
        maxCaracteres={movimiento === "fecha" || movimiento === "anular" ? 300 : 500}
      />
    </DialogoTransicion>
  );
}
