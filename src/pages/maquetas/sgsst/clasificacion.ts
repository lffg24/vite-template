// Clasificación de peligros en dos niveles, tabla de la GTC 45 tal como la trae
// un procedimiento de empresa. Es parámetro: cada empresa puede ajustarla.
export const CLASIFICACION: Record<string, string[]> = {
  Biológico: ["Virus", "Bacterias", "Hongos", "Rickettsias", "Parásitos", "Picaduras", "Mordeduras", "Fluidos o excrementos"],
  Físico: ["Ruido", "Iluminación", "Vibración", "Temperaturas extremas", "Presión atmosférica", "Radiaciones ionizantes", "Radiaciones no ionizantes"],
  Químico: ["Polvos orgánicos o inorgánicos", "Fibras", "Líquidos (nieblas y rocíos)", "Gases y vapores", "Humos metálicos o no metálicos", "Material particulado"],
  Psicosocial: ["Gestión organizacional", "Organización del trabajo", "Grupo social de trabajo", "Condiciones de la tarea", "Interfaz persona y tarea", "Jornada de trabajo"],
  Biomecánico: ["Postura", "Esfuerzo", "Movimiento repetitivo", "Manipulación manual de cargas"],
  "Condiciones de seguridad": ["Mecánico", "Eléctrico", "Locativo", "Tecnológico", "Accidentes de tránsito", "Públicos", "Trabajo en alturas", "Espacios confinados"],
  "Fenómenos naturales": ["Sismo", "Terremoto", "Vendaval", "Inundación", "Derrumbe", "Precipitaciones"],
};
