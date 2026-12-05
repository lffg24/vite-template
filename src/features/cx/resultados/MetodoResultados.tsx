import { PanelLateral } from "@/shared/ui/PanelLateral";

export function MetodoResultados({ abierto, alCerrar, minimo }: { abierto: boolean; alCerrar: () => void; minimo: number }) {
  return (
    <PanelLateral abierto={abierto} alCerrar={alCerrar} titulo="Cómo se calcula" descripcion="Método y límites de estas cifras.">
      <ul className="list-disc space-y-3 pl-5 text-sm text-rel-dark">
        <li>NPS: porcentaje de promotores (9–10) menos porcentaje de detractores (0–6). Es una convención de mercado, no una norma ISO.</li>
        <li>CSAT: porcentaje de respuestas 4 y 5 en escala 1–5. CES: media en escala 1–7. Factores: media en escala 1–5.</li>
        <li>Cada corte y cada mes se recalcula desde las calificaciones; no se promedian indicadores de grupos.</li>
        <li>Con menos de n={minimo} se muestra la muestra y el indicador no se publica.</li>
        <li>La comparación usa el periodo inmediatamente anterior, de la misma duración y con los mismos filtros. Solo aparece cuando eliges un periodo con inicio y fin.</li>
        <li>Las brechas y los hallazgos describen asociaciones. No prueban causas ni tienen prueba de significancia.</li>
        <li>Marco de medición: ISO 10004. Los contactos se cuentan; nombre, correo y teléfono no se consultan aquí.</li>
        <li>Los resultados se calculan al consultar y pueden tardar más en periodos con muchas respuestas.</li>
      </ul>
    </PanelLateral>
  );
}
