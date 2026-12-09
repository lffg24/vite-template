# Focus Experience — piloto QA, 9 de diciembre de 2026

Base frontend: `1de5189d90706a46ed89dc7c3fbf67f751bccfaf`. Referencia evaluada: `ABRIL360_FOCUS_EXPERIENCE_V1.1.md` proporcionada por la persona responsable. La constitución del producto prevalece sobre los colores y rutas orientativos de la propuesta.

## Inventario y decisión

| Pieza | Decisión |
|---|---|
| ParticipanteLayout, CabeceraParticipante | Reutilizar el shell; reservar dinámicamente el espacio del dock |
| BotonAccion, Button rel/relOutline | Conservar variantes, focus y press de la casa |
| BarraAccionesMovil | Adaptar posición, área segura, altura observada y resize |
| BarraProgreso | Reutilizar dentro de FocusProgress; posición distinta de respondidas |
| OpcionesExcluyentes, OpcionesMultiples | Conservar en evaluación; sin nuevo primitive radio/checkbox |
| ScoreRail | Renderer controlado con radios nativos para escalas numéricas |
| FocusQuestion | Composición de entrada suave usando tokens existentes; movimiento reducido |
| Illustration Registry | Conservar recursos; ocultar ilustración durante preguntas en móvil |
| Constructor CX | Usar ScoreRail real en preview; estado efímero sin API ni persistencia |

No se incorporan librerías, nuevos contratos API, almacenamiento, telemetría ni dependencias. El estado de respuestas sigue perteneciendo a cada dominio. Publicaciones, QR, contacto voluntario, consentimiento, idempotencia, envío y resultados conservan sus servicios existentes.

## Uso del kit

`ScoreRail`: `valores` ordenados, `valor: number | null`, `alCambiar`, `nombre`, `labelledBy`, extremos y estados requeridos/deshabilitados/inválidos. Cero es un valor válido; no hay preselección. El consumidor entrega valores válidos y únicos según su esquema. El control no avanza ni interpreta la puntuación. Un solo grupo de radios mantiene la semántica nativa de teclado. Los extremos se asocian al grupo por descripción accesible.

El layout responde al contenedor: lista vertical estrecha; banda de 5 o 7 cuando caben objetivos de 44 px; 11 valores en dos bandas uniformes de 6 y 5 a partir de 308 px internos, y una banda a partir de 556 px. El orden DOM es ascendente. La selección usa tokens de alto contraste y conserva un anillo independiente. La confirmación ocupa espacio reservado.

`FocusProgress` recibe posición, total y número de respuestas; no estima duración ni cuenta la pregunta visible como contestada. `FocusQuestion` usa `animate-entrada` y `motion-reduce:animate-none`. Las transiciones y botones reutilizan los tokens de la casa. El autoavance CX ya autorizado se conserva; flechas no lo disparan y la última pregunta exige acción explícita.

Las muestras interactivas están en `/ui-kit#focus`. No persisten respuestas. El preview debe reiniciar la puntuación al cambiar el tipo para no conservar un valor fuera de escala.

## Rollout y reversión

La presentación rail está activa en desarrollo (QA local). Una compilación de producción conserva tarjetas salvo `VITE_FOCUS_EXPERIENCE=1` explícito. No habilitar el flag de compilación para uso general hasta validar comprensión, orden de lectura y comparabilidad de la variante de dos bandas con personas reales. Para volver a tarjetas en una compilación, omitir ese flag y compilar; no hay migraciones ni cambios en las respuestas históricas.

La composición compacta y las mejoras accesibles se comparten. Ningún texto de pregunta publicada se reescribe. La incoherencia entre un enunciado de satisfacción y un indicador NPS requiere revisión editorial y nueva versión mediante el constructor; no se corrige en runtime.

## Alcance y pendientes de la propuesta

Este lote entrega P0 visual en CX y composición compartida en evaluación de Capacitaciones. No introduce estados inexistentes de bienvenida, revisión, reanudación, feedback inmediato, IA ni gamificación. Se requiere piloto con usuarios y lectores de pantalla reales para certificar usabilidad/comparabilidad; la emulación no certifica dispositivos físicos. Rendimiento de campo (INP/CLS/LCP), teclado móvil físico y comportamiento de barras de navegador requieren medición representativa.

Las pruebas de navegador de esta entrega usan API simulada para comprobar UI y payload; no certifican persistencia real ni aislamiento del backend. No se deben reportar como certificación E2E integral de producción.

## Evidencia ejecutada

Código verificado: `88d7448`, desde base frontend `1de5189d90706a46ed89dc7c3fbf67f751bccfaf`. Integración exclusivamente local en `qa/local`; sin publicación ni despliegue.

- **VERIFICADO** `npm run build`: TypeScript y Vite completaron con salida 0. El build emitió avisos sobre CSS del desplegable y tamaño de chunks; no se modificaron en este lote.
- **VERIFICADO** `vitest run --maxWorkers=2`: 112 archivos y 595 pruebas aprobaron. El comando terminó con salida 1 por dos timeouts de arranque de workers, sin ejecutar esos dos archivos; esa corrida completa no se etiqueta como verde.
- **VERIFICADO** repetición aislada con `vitest run src/lib/captureDraft.test.ts src/features/psicosocial/api/psicoInformesIndividualesService.test.ts --maxWorkers=1`: 2 archivos, 7 pruebas, salida 0. Total cubierto entre ambas corridas: 114 archivos y 602 pruebas. No se cambió código psicosocial.
- **VERIFICADO** `playwright test e2e/cx-publico-flow.spec.ts e2e/participacion-flow.spec.ts e2e/focus-experience.spec.ts`: 59 aprobaron, 4 omitidas por incompatibilidad intencional perfil/motor, salida 0. Chromium, Firefox y WebKit; anchos de 320, 360, 375, 390/393, 768, 1024, 1280, 1440 y 1920 px, perfiles iPhone Safari y Android Chrome emulados. Incluye cero, flechas sin autoavance, retorno, payload, reintento con igual clave, movimiento reducido y asistencia.
- **VERIFICADO** capturas inspeccionadas en 390, 768 y 1440 px; captura adicional en 1024 px. Las cuatro mediciones `scrollWidth` fueron iguales al ancho configurado. Evidencia local: `outputs/playwright/focus-experience/` del worktree raíz de QA.
- **VERIFICADO** QA `http://127.0.0.1:5173` devuelve HTTP 200 para el nuevo componente. Sólo 5173 permanece escuchando entre 5173/5174/4173 tras cerrar la suite.

La navegación por flechas reveló una pérdida de la modalidad de teclado al moverse el foco entre radios; se corrigió para no disparar el autoavance de puntero. Las primeras pruebas de navegador también se adaptaron a esperar el autoavance real en vez de competir con él mediante un segundo clic en Siguiente.
