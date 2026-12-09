// En qué componente se trabaja cada estándar y cuáles aplican a cada tamaño de
// empresa (arts. 3 y 9 de la Res. 0312). Igual a la matriz de requisitos.
export const COMPONENTES: { nombre: string; numerales: string; ruta?: string }[] = [
  { nombre: "Personas y responsables", numerales: "1.1.1 1.1.2 1.1.4 1.1.5 1.2.3 2.6.1" },
  { nombre: "Plan de trabajo y objetivos", numerales: "1.1.3 2.2.1 2.4.1", ruta: "/maquetas/sgsst/plan" },
  { nombre: "Formación", numerales: "1.1.7 1.2.1 1.2.2" },
  { nombre: "Comités", numerales: "1.1.6 1.1.8" },
  { nombre: "Documentos", numerales: "2.1.1 2.5.1 4.2.3", ruta: "/maquetas/sgsst/documentos" },
  { nombre: "Evaluación inicial", numerales: "2.3.1", ruta: "/maquetas/sgsst/estandares" },
  { nombre: "Requisitos legales", numerales: "2.7.1" },
  { nombre: "Comunicación", numerales: "2.8.1" },
  { nombre: "Compras y contratistas", numerales: "2.9.1 2.10.1" },
  { nombre: "Gestión del cambio", numerales: "2.11.1" },
  { nombre: "Peligros y controles", numerales: "4.1.1 4.1.2 4.1.3 4.1.4 4.2.1", ruta: "/maquetas/sgsst/peligros" },
  { nombre: "Salud en el trabajo", numerales: "3.1.1 3.1.2 3.1.3 3.1.4 3.1.5 3.1.6 3.1.7" },
  { nombre: "Inspecciones, EPP y equipos", numerales: "3.1.8 3.1.9 4.2.2 4.2.4 4.2.5 4.2.6" },
  { nombre: "Accidentes e incidentes", numerales: "3.2.1 3.2.2 3.2.3" },
  { nombre: "Indicadores", numerales: "3.3.1 3.3.2 3.3.3 3.3.4 3.3.5 3.3.6 6.1.1" },
  { nombre: "Emergencias y brigada", numerales: "5.1.1 5.1.2" },
  { nombre: "Auditoría y revisión por la dirección", numerales: "6.1.2 6.1.3 6.1.4" },
  { nombre: "Acciones y mejora", numerales: "7.1.1 7.1.2 7.1.3 7.1.4" },
];

export const APLICAN: Record<"7" | "21", string> = {
  "7": "1.1.1 1.1.4 1.2.1 2.4.1 3.1.4 4.1.2 4.2.1",
  "21": "1.1.1 1.1.3 1.1.4 1.1.6 1.1.8 1.2.1 2.1.1 2.4.1 2.5.1 3.1.1 3.1.2 3.1.4 3.1.6 3.2.1 3.2.2 4.1.2 4.2.5 4.2.6 5.1.1 5.1.2 6.1.3",
};

// Cómo se resuelve cada estándar: solo los de «check» se marcan a mano; el resto
// tiene pantalla. Misma clasificación que la matriz de requisitos.
export const CON_CHECK = "1.1.1 1.1.2 1.1.3 1.1.4 1.1.5 1.2.3 2.1.1 2.6.1 2.9.1 3.1.1 3.1.3 3.1.5 4.1.1 4.1.4";

export const GESTION: Record<string, string> = {
  "Matriz o inventario": "2.7.1 4.1.2 4.1.3 4.2.1",
  "Inspección o verificación": "3.1.8 3.1.9 4.2.2 4.2.4",
  "Programa con cronograma": "1.2.1 2.2.1 2.4.1 3.1.2 3.1.7 4.2.5 5.1.1",
  "Seguimiento por persona": "1.1.7 1.2.2 3.1.4 3.1.6 4.2.6",
  "Caso con seguimiento": "2.8.1 2.10.1 2.11.1 3.2.1 3.2.2 3.2.3",
  "Comité o brigada": "1.1.6 1.1.8 5.1.2",
  "Auditoría y revisión": "6.1.2 6.1.3 6.1.4",
  "Acciones de mejora": "7.1.1 7.1.2 7.1.3 7.1.4",
  "Indicadores": "3.3.1 3.3.2 3.3.3 3.3.4 3.3.5 3.3.6 6.1.1",
  "Control documental": "2.5.1 4.2.3",
  "Autoevaluación": "2.3.1",
};

export const POR_CONFIRMAR = "1.1.2 2.9.1 3.1.1 4.1.4 6.1.4";
