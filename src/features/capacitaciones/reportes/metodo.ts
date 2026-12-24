// Las reglas del cálculo, en un solo sitio: las dicen el panel «Método» y el informe PDF.

export const reglasDelMetodo = (minimo?: number): string[] => [
  "Una convocatoria es una persona en una asignación. Quien recibe dos cursos son dos convocatorias.",
  "El período filtra por la fecha en que la persona fue invitada o se inscribió, en hora de Colombia. Todas las cifras hablan de ese mismo grupo.",
  "Cumplimiento: convocatorias completadas sobre las que tienen lista de convocados.",
  "Los cursos por enlace de grupo no tienen lista de convocados. Se cuentan aparte y no entran en el porcentaje.",
  "Una invitación retirada antes de entrar no cuenta. Una vencida sin entrar, sí.",
  "Una constancia anulada no cuenta como completada.",
  "Los meses recientes pueden subir: esas personas han tenido menos tiempo para terminar.",
  "En evaluaciones vale la mejor nota y basta un intento aprobado. Reprobada significa sin aprobar y sin intentos restantes.",
  `Las preguntas falladas miran solo el primer intento.${minimo ? ` Con menos de ${minimo} respuestas no se publica el porcentaje.` : ""}`,
];
