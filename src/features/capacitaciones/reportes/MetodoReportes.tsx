import { PanelLateral } from "@/shared/ui/PanelLateral";

export function MetodoReportes({ abierto, alCerrar, minimo }: { abierto: boolean; alCerrar: () => void; minimo?: number }) {
  return (
    <PanelLateral abierto={abierto} alCerrar={alCerrar} titulo="Cómo se calcula" descripcion="Qué cuenta cada cifra y qué no.">
      <ul className="list-disc space-y-3 pl-5 text-sm text-rel-dark">
        <li>Una convocatoria es una persona en una asignación. Quien recibe dos cursos son dos convocatorias.</li>
        <li>El período filtra por la fecha en que la persona fue invitada o se inscribió, en hora de Colombia. Todas las cifras hablan de ese mismo grupo.</li>
        <li>Cumplimiento: convocatorias completadas sobre las que tienen lista de convocados.</li>
        <li>Los cursos por enlace de grupo no tienen lista de convocados. Se cuentan aparte y no entran en el porcentaje.</li>
        <li>Una invitación retirada antes de entrar no cuenta. Una vencida sin entrar, sí.</li>
        <li>Una constancia anulada no cuenta como completada.</li>
        <li>Los meses recientes pueden subir: esas personas han tenido menos tiempo para terminar.</li>
        <li>En evaluaciones vale la mejor nota y basta un intento aprobado. Reprobada significa sin aprobar y sin intentos restantes.</li>
        <li>Las preguntas falladas miran solo el primer intento.{minimo ? ` Con menos de ${minimo} respuestas no se publica el porcentaje.` : ""}</li>
      </ul>
    </PanelLateral>
  );
}
