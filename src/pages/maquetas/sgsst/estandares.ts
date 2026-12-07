// DATOS DE EJEMPLO para las maquetas de SG-SST. No son de ningún cliente.
// Numerales y pesos cotejados el 2026-12-06 con el normograma del MinTIC (Res. 0312).

export type Ciclo = "planear" | "hacer" | "verificar" | "actuar";
export type EstadoEstandar = "cumple" | "no_cumple" | "no_aplica" | "en_curso" | "sin_iniciar" | "vencido";

export type Estandar = {
  numeral: string;
  nombre: string;
  peso: number;
  grupo: string;
  ciclo: Ciclo;
  herramienta: string;
  soporte: string;
  estado: EstadoEstandar;
};

export const ESTANDARES: Estandar[] = [
  { numeral: "1.1.1", nombre: "Responsable del SG-SST", peso: 0.5, grupo: "Recursos", ciclo: "planear", herramienta: "Personas · Roles", soporte: "Designación firmada, licencia vigente", estado: "cumple" },
  { numeral: "1.1.2", nombre: "Responsabilidades en SST", peso: 0.5, grupo: "Recursos", ciclo: "planear", herramienta: "Personas · Roles", soporte: "Matriz de responsabilidades con acuse", estado: "cumple" },
  { numeral: "1.1.3", nombre: "Asignación de recursos", peso: 0.5, grupo: "Recursos", ciclo: "planear", herramienta: "Plan de trabajo", soporte: "Presupuesto aprobado por el representante legal", estado: "no_cumple" },
  { numeral: "1.1.4", nombre: "Afiliación a riesgos laborales", peso: 0.5, grupo: "Recursos", ciclo: "planear", herramienta: "Personas", soporte: "Soporte de afiliación (PILA)", estado: "cumple" },
  { numeral: "1.1.5", nombre: "Alto riesgo y pensión especial", peso: 0.5, grupo: "Recursos", ciclo: "planear", herramienta: "Personas", soporte: "Lista de trabajadores y cotización", estado: "no_aplica" },
  { numeral: "1.1.6", nombre: "COPASST o vigía conformado", peso: 0.5, grupo: "Recursos", ciclo: "planear", herramienta: "Comités", soporte: "Acta de elección e integrantes con vigencia", estado: "sin_iniciar" },
  { numeral: "1.1.7", nombre: "Capacitación del COPASST", peso: 0.5, grupo: "Recursos", ciclo: "planear", herramienta: "Formación", soporte: "Constancias (módulo Capacitación)", estado: "cumple" },
  { numeral: "1.1.8", nombre: "Comité de convivencia", peso: 0.5, grupo: "Recursos", ciclo: "planear", herramienta: "Comités", soporte: "Acta de conformación y reuniones", estado: "en_curso" },
  { numeral: "1.2.1", nombre: "Programa de capacitación", peso: 2, grupo: "Recursos", ciclo: "planear", herramienta: "Formación", soporte: "Programa anual y ejecución", estado: "en_curso" },
  { numeral: "1.2.2", nombre: "Inducción y reinducción", peso: 2, grupo: "Recursos", ciclo: "planear", herramienta: "Formación", soporte: "Constancias por trabajador", estado: "cumple" },
  { numeral: "1.2.3", nombre: "Responsable con curso de 50 h", peso: 2, grupo: "Recursos", ciclo: "planear", herramienta: "Personas · Roles", soporte: "Certificado con vencimiento", estado: "vencido" },
  { numeral: "2.1.1", nombre: "Política de SST", peso: 1, grupo: "Gestión integral", ciclo: "planear", herramienta: "Documentos", soporte: "Política firmada y divulgada con acuse", estado: "cumple" },
  { numeral: "2.2.1", nombre: "Objetivos del SG-SST", peso: 1, grupo: "Gestión integral", ciclo: "planear", herramienta: "Plan de trabajo", soporte: "Objetivos medibles con meta", estado: "cumple" },
  { numeral: "2.3.1", nombre: "Evaluación inicial", peso: 1, grupo: "Gestión integral", ciclo: "planear", herramienta: "Estándares", soporte: "La propia autoevaluación cerrada", estado: "no_cumple" },
  { numeral: "2.4.1", nombre: "Plan anual de trabajo", peso: 2, grupo: "Gestión integral", ciclo: "planear", herramienta: "Plan de trabajo", soporte: "Plan firmado con cronograma y avance", estado: "cumple" },
  { numeral: "2.5.1", nombre: "Archivo y retención documental", peso: 2, grupo: "Gestión integral", ciclo: "planear", herramienta: "Documentos", soporte: "Listado maestro y tabla de retención", estado: "cumple" },
  { numeral: "2.6.1", nombre: "Rendición de cuentas", peso: 1, grupo: "Gestión integral", ciclo: "planear", herramienta: "Revisión y auditoría", soporte: "Informe anual por responsable", estado: "sin_iniciar" },
  { numeral: "2.7.1", nombre: "Matriz de requisitos legales", peso: 2, grupo: "Gestión integral", ciclo: "planear", herramienta: "Requisitos legales", soporte: "Matriz vigente y su evaluación", estado: "cumple" },
  { numeral: "2.8.1", nombre: "Comunicación", peso: 1, grupo: "Gestión integral", ciclo: "planear", herramienta: "Comunicación", soporte: "Canal, autorreporte y registro de respuestas", estado: "en_curso" },
  { numeral: "2.9.1", nombre: "Adquisiciones con criterios SST", peso: 1, grupo: "Gestión integral", ciclo: "planear", herramienta: "Contratistas y compras", soporte: "Criterios y órdenes verificadas", estado: "en_curso" },
  { numeral: "2.10.1", nombre: "Proveedores y contratistas", peso: 2, grupo: "Gestión integral", ciclo: "planear", herramienta: "Contratistas y compras", soporte: "Evaluación y soportes vigentes", estado: "cumple" },
  { numeral: "2.11.1", nombre: "Gestión del cambio", peso: 1, grupo: "Gestión integral", ciclo: "planear", herramienta: "Peligros y controles", soporte: "Registro del cambio y su evaluación", estado: "vencido" },
  { numeral: "3.1.1", nombre: "Diagnóstico de salud y sociodemográfico", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Salud", soporte: "Perfil agregado, sin diagnósticos", estado: "cumple" },
  { numeral: "3.1.2", nombre: "Promoción y prevención en salud", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Salud", soporte: "Actividades en el plan con asistencia", estado: "cumple" },
  { numeral: "3.1.3", nombre: "Perfiles de cargo al médico", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Salud", soporte: "Perfiles enviados con fecha", estado: "no_cumple" },
  { numeral: "3.1.4", nombre: "Evaluaciones médicas ocupacionales", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Salud", soporte: "Concepto de aptitud y vencimiento", estado: "cumple" },
  { numeral: "3.1.5", nombre: "Custodia de historias clínicas", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Salud", soporte: "Soporte de la IPS (la plataforma no las guarda)", estado: "cumple" },
  { numeral: "3.1.6", nombre: "Restricciones y recomendaciones", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Salud", soporte: "Seguimiento a cada recomendación", estado: "sin_iniciar" },
  { numeral: "3.1.7", nombre: "Estilos de vida saludables", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Salud", soporte: "Programa y asistencia", estado: "cumple" },
  { numeral: "3.1.8", nombre: "Agua, servicios sanitarios y basuras", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Inspecciones", soporte: "Lista de chequeo con evidencia", estado: "en_curso" },
  { numeral: "3.1.9", nombre: "Eliminación de residuos", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Inspecciones", soporte: "Chequeo y certificados de disposición", estado: "en_curso" },
  { numeral: "3.2.1", nombre: "Reporte de accidentes y enfermedades", peso: 2, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Eventos", soporte: "Reporte dentro del plazo legal", estado: "cumple" },
  { numeral: "3.2.2", nombre: "Investigación de accidentes", peso: 2, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Eventos", soporte: "Investigación con causas y acciones", estado: "vencido" },
  { numeral: "3.2.3", nombre: "Registro y análisis estadístico", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Eventos", soporte: "Estadística calculada", estado: "cumple" },
  { numeral: "3.3.1", nombre: "Frecuencia de accidentalidad", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Indicadores", soporte: "Ficha y serie mensual", estado: "cumple" },
  { numeral: "3.3.2", nombre: "Severidad de accidentalidad", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Indicadores", soporte: "Ficha y serie mensual", estado: "no_cumple" },
  { numeral: "3.3.3", nombre: "Mortalidad por accidente", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Indicadores", soporte: "Ficha y cifra anual", estado: "cumple" },
  { numeral: "3.3.4", nombre: "Prevalencia de enfermedad laboral", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Indicadores", soporte: "Ficha y cifra anual", estado: "cumple" },
  { numeral: "3.3.5", nombre: "Incidencia de enfermedad laboral", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Indicadores", soporte: "Ficha y cifra anual", estado: "sin_iniciar" },
  { numeral: "3.3.6", nombre: "Ausentismo por causa médica", peso: 1, grupo: "Gestión de la salud", ciclo: "hacer", herramienta: "Indicadores", soporte: "Ficha y serie mensual", estado: "cumple" },
  { numeral: "4.1.1", nombre: "Metodología de peligros y riesgos", peso: 4, grupo: "Peligros y riesgos", ciclo: "hacer", herramienta: "Peligros y controles", soporte: "Metodología aprobada", estado: "en_curso" },
  { numeral: "4.1.2", nombre: "Identificación con participación", peso: 4, grupo: "Peligros y riesgos", ciclo: "hacer", herramienta: "Peligros y controles", soporte: "Matriz vigente con participantes", estado: "en_curso" },
  { numeral: "4.1.3", nombre: "Carcinógenos o toxicidad aguda", peso: 3, grupo: "Peligros y riesgos", ciclo: "hacer", herramienta: "Peligros · Químicos", soporte: "Inventario de sustancias", estado: "no_aplica" },
  { numeral: "4.1.4", nombre: "Mediciones ambientales", peso: 4, grupo: "Peligros y riesgos", ciclo: "hacer", herramienta: "Peligros y controles", soporte: "Informe y acciones derivadas", estado: "vencido" },
  { numeral: "4.2.1", nombre: "Medidas de prevención y control", peso: 2.5, grupo: "Peligros y riesgos", ciclo: "hacer", herramienta: "Peligros y controles", soporte: "Controles ejecutados con soporte", estado: "cumple" },
  { numeral: "4.2.2", nombre: "Cumplimiento por los trabajadores", peso: 2.5, grupo: "Peligros y riesgos", ciclo: "hacer", herramienta: "Inspecciones", soporte: "Verificación en campo", estado: "cumple" },
  { numeral: "4.2.3", nombre: "Procedimientos e instructivos", peso: 2.5, grupo: "Peligros y riesgos", ciclo: "hacer", herramienta: "Documentos", soporte: "Procedimientos vigentes divulgados", estado: "no_cumple" },
  { numeral: "4.2.4", nombre: "Inspecciones con el COPASST", peso: 2.5, grupo: "Peligros y riesgos", ciclo: "hacer", herramienta: "Inspecciones", soporte: "Inspección firmada y hallazgos", estado: "cumple" },
  { numeral: "4.2.5", nombre: "Mantenimiento periódico", peso: 2.5, grupo: "Peligros y riesgos", ciclo: "hacer", herramienta: "Inspecciones · Equipos", soporte: "Cronograma y soportes", estado: "cumple" },
  { numeral: "4.2.6", nombre: "Entrega de elementos de protección", peso: 2.5, grupo: "Peligros y riesgos", ciclo: "hacer", herramienta: "EPP", soporte: "Entrega firmada y reposición", estado: "sin_iniciar" },
  { numeral: "5.1.1", nombre: "Plan de emergencias", peso: 5, grupo: "Amenazas", ciclo: "hacer", herramienta: "Emergencias", soporte: "Plan, vulnerabilidad y simulacro", estado: "cumple" },
  { numeral: "5.1.2", nombre: "Brigada de emergencias", peso: 5, grupo: "Amenazas", ciclo: "hacer", herramienta: "Emergencias", soporte: "Integrantes, formación y dotación", estado: "en_curso" },
  { numeral: "6.1.1", nombre: "Indicadores del SG-SST", peso: 1.25, grupo: "Verificación", ciclo: "verificar", herramienta: "Indicadores", soporte: "Fichas y tablero al día", estado: "en_curso" },
  { numeral: "6.1.2", nombre: "Auditoría anual", peso: 1.25, grupo: "Verificación", ciclo: "verificar", herramienta: "Revisión y auditoría", soporte: "Programa e informe", estado: "cumple" },
  { numeral: "6.1.3", nombre: "Revisión por la alta dirección", peso: 1.25, grupo: "Verificación", ciclo: "verificar", herramienta: "Revisión y auditoría", soporte: "Acta firmada con decisiones", estado: "vencido" },
  { numeral: "6.1.4", nombre: "Planificación de auditoría con COPASST", peso: 1.25, grupo: "Verificación", ciclo: "verificar", herramienta: "Revisión y auditoría", soporte: "Acta de planificación", estado: "cumple" },
  { numeral: "7.1.1", nombre: "Acciones preventivas y correctivas", peso: 2.5, grupo: "Mejoramiento", ciclo: "actuar", herramienta: "Acciones", soporte: "Acción con eficacia verificada", estado: "cumple" },
  { numeral: "7.1.2", nombre: "Mejora tras revisión de la dirección", peso: 2.5, grupo: "Mejoramiento", ciclo: "actuar", herramienta: "Acciones", soporte: "Acciones originadas en el acta", estado: "no_cumple" },
  { numeral: "7.1.3", nombre: "Mejora tras investigar eventos", peso: 2.5, grupo: "Mejoramiento", ciclo: "actuar", herramienta: "Acciones", soporte: "Acciones originadas en la investigación", estado: "cumple" },
  { numeral: "7.1.4", nombre: "Plan de mejoramiento por requerimientos", peso: 2.5, grupo: "Mejoramiento", ciclo: "actuar", herramienta: "Acciones", soporte: "Plan y avances reportados", estado: "cumple" },
];
