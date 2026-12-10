// Método y definición mínimos para las pruebas, con la forma que manda el servidor.
import type { DefinicionMatriz } from "@/services/matrizService";

import type { Metodo } from "./valoracion";

const opciones = (...valores: number[]) => valores.map((valor) => ({ valor, nombre: `Opción ${valor}`, ayuda: "" }));
const nivel = (codigo: string, desde: number, prioritario = false) => ({ codigo, desde, aceptabilidad: `Aceptabilidad ${codigo}`, exige: "Actuar.", prioritario });

export const METODO: Metodo = {
  codigo: "M",
  nombre: "Método de ejemplo",
  escalas: [
    { codigo: "deficiencia", nombre: "Nivel de deficiencia", opciones: [...opciones(10, 6, 2), { valor: 0, nombre: "Bajo", ayuda: "", nivel_directo: "IV" }] },
    { codigo: "exposicion", nombre: "Nivel de exposición", opciones: opciones(4, 3, 2, 1) },
    { codigo: "consecuencia", nombre: "Nivel de consecuencia", opciones: opciones(10, 25, 60, 100) },
  ],
  pasos: [
    {
      codigo: "probabilidad",
      nombre: "Probabilidad",
      factores: ["deficiencia", "exposicion"],
      bandas: [{ desde: 24, nombre: "Muy alta" }, { desde: 10, nombre: "Alta" }, { desde: 6, nombre: "Media" }, { desde: 2, nombre: "Baja" }],
    },
    { codigo: "riesgo", nombre: "Nivel de riesgo", factores: ["probabilidad", "consecuencia"] },
  ],
  niveles: [nivel("I", 600, true), nivel("II", 150, true), nivel("III", 40), nivel("IV", 0)],
  suspender_desde: 360,
};

const campo = (codigo: string, etiqueta: string, extra: Partial<DefinicionMatriz["campos"][number]> = {}) => ({
  codigo, etiqueta, clase: "texto" as const, obligatorio: true, opciones: [], depende_de: null, opciones_por_valor: {}, grupo: null, ...extra,
});

export const DEFINICION: DefinicionMatriz = {
  codigo: "peligros",
  nombre: "Peligros y controles",
  metodo: METODO,
  campos: [
    campo("actividad", "Actividad"),
    campo("clase", "Clasificación", { clase: "lista", opciones: ["Físico", "Químico"] }),
    campo("tipo_peligro", "Tipo", { clase: "lista_dependiente", depende_de: "clase", opciones_por_valor: { Físico: ["Ruido"], Químico: ["Fibras"] } }),
    campo("descripcion", "Qué puede pasar"),
  ],
  exige_cargos: false,
  jerarquia: ["Eliminación", "Control administrativo", "Elemento de protección"],
  jerarquia_complementaria: "Elemento de protección",
  motivos_revision: [{ codigo: "anual", nombre: "Revisión anual" }, { codigo: "legal", nombre: "Cambio en la normativa" }],
};
