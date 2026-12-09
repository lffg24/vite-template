# ABRIL-360 · Focus Experience v1.1

**Especificación UX/UI, arquitectura frontend y directiva de implementación para Codex y Claude Code**  
Fecha: 2026-12-09 · Estado: propuesta de diseño para implementación incremental  
Ámbito: CX, Capacitaciones, Evaluaciones; extensión a otros módulos únicamente cuando sus reglas lo permitan.

> Decisión de diseño: conservar la propuesta Focus Experience aprobada en conversación y sustituir la cuadrícula de botones del NumericOpinionScale por ABRIL Score Rail. La nueva escala es una propuesta que requiere validación de usabilidad y comparabilidad antes de su despliegue general. No se ha auditado el repositorio de producción en esta entrega.

## 1. Directiva para el agente implementador

Actúa como arquitecto frontend senior, diseñador de interacción y especialista en Design Systems, accesibilidad y productos SaaS B2B. Implementa una familia transversal de experiencias de respuesta denominada **ABRIL Focus Experience**, bajo la identidad **REL Calm Intelligence**. No construyas una segunda aplicación ni un framework visual paralelo.

Antes de tocar código, revisa el PRD de cada módulo, la constitución UX/UI, AGENTS.md, CLAUDE.md, los tokens, primitives, componentes de participante, Illustration Registry, Studio Workspace, rutas, contratos API, permisos y pruebas existentes. Localiza los renderers públicos y de preview, formularios, mecanismos de persistencia, modelos de intento, escalas y versiones. Inventaría lo reutilizable, lo adaptable y lo faltante. Las rutas, nombres y contratos de este documento son orientativos hasta esa auditoría. Las reglas de negocio verificadas prevalecen sobre una referencia visual. Si una capacidad no está soportada, no simules su implementación en producción: documenta la brecha y mantenla deshabilitada o fuera de alcance.

Objetivo inmediato: migrar el formulario público CX y adaptar evaluaciones de Capacitaciones sobre el mismo core; conservar todos los comportamientos existentes autorizados, no modificar datos publicados, no introducir regressiones y entregar pruebas. No migrar indiscriminadamente instrumentos oficiales ni cambiar cálculos.

## 2. Relación con el ecosistema ABRIL

| Familia | Propósito |
|---|---|
| Studio Workspace | Construcción, edición, configuración, preview, publicación |
| Focus Experience | Responder, aprender, revisar y finalizar |
| Analytics Experience | Analizar resultados y decidir |
| REL Calm Intelligence | Identidad, tokens, primitives, ilustraciones, motion, accesibilidad |

El Studio debe reutilizar los renderers visuales de Focus en una modalidad de simulación aislada. No crear versiones diferentes de una escala para el builder y el participante. Preview no persiste respuestas reales, consume créditos, emite certificados, activa campañas, modifica indicadores o genera casos. No copiar el shell administrativo al participante público.

## 3. Diagnóstico y objetivos

La referencia inicial contiene una cabecera amplia, título en mayúsculas, ilustración repetida, dos barras de progreso, tarjeta de pregunta, cuadrícula numérica de 0 a 10 que se corta en filas, etiquetas de extremos y CTA inferior. En móvil la cabecera y el footer consumen espacio útil y pueden dejar respuestas o etiquetas fuera de la vista. Desktop tiene amplios márgenes sin propósito claro. Los números se perciben como teclado en lugar de escala ordinal. La selección y la continuidad entre preguntas necesitan un lenguaje de interacción común; las capturas estáticas no permiten evaluar el motion actual.

La pregunta «¿Qué tan satisfecho estás con la experiencia?» aparece con extremos de probabilidad y escala NPS. Revisar su coherencia desde el constructor y el esquema publicado: NPS requiere una pregunta de recomendación; satisfacción es otra medición. No reescribir campañas activas ni reinterpretar datos históricos. Generar una versión nueva mediante el flujo autorizado si se decide corregirla.

Objetivos verificables: reducir esfuerzo y errores, evitar desplazamiento innecesario, mantener la comprensión de la escala, proteger la neutralidad de CX, proporcionar feedback formativo sin comprometer evaluaciones, recuperar el contexto permitido y mejorar la continuidad visual.

## 4. Variantes de dominio

| Característica | Survey Focus (CX) | Learning Focus | Assessment Focus |
|---|---|---|---|
| Intención | Escuchar opiniones | Practicar y aprender | Evaluar conocimientos |
| Expresividad | Moderada, neutral | Moderada/alta | Sobria |
| Ilustraciones | Bienvenida/cierre, ambiente neutral opcional | Contextuales y didácticas | Mínimas, sin pistas |
| Confirmación de selección | Neutral | Neutral hasta validar | Neutral |
| Feedback de acierto | No | Según configuración formativa | Según política del intento, por defecto no anticiparlo |
| Gamificación | No | Opcional y proporcionada | No por defecto |
| Navegación anterior | Si permite el dominio | Según actividad | Según política de examen |
| Revisión | Si aplica | Según actividad | Si está permitida |
| Cierre | Agradecimiento tras confirmación | Continuar curso | Resultado autorizado, estado pendiente si aplica |

No aplicar la misma celebración, retroalimentación ni lógica a todas las modalidades. No presentar un examen como juego obligatorio. No utilizar resultados de una respuesta CX para elogiar o castigar al participante.

## 5. Arquitectura visual

### 5.1 Desktop: Centered Focus

- Cabecera pública compacta con marca oficial, ayuda y salida sólo si aplican. Sin sidebar de backoffice.
- Región principal centrada de 560–760 px como referencia, ampliable según control (Score Rail puede requerir más espacio efectivo).
- Contexto de encuesta/curso en texto discreto; título de pregunta protagonista.
- Un indicador de progreso, control de respuesta y barra de navegación. No repetir el título largo ni el hero en cada paso.
- Pie legal/contextual mínimo, sin competencia con la tarea.
- Preferente para evaluaciones formales y preguntas con alto contenido de lectura.

### 5.2 Desktop: Split Editorial

- Contenedor máximo orientativo 1120–1280 px; dos zonas: contexto/ilustración y área activa de respuesta.
- Zona de contexto estable, con título en sentence case, descripción breve y recurso neutral aprobado. No hacer que el lado ilustrado cambie con cada selección.
- La pregunta y sus controles tienen prioridad. Si el ancho no permite 11 valores táctiles, ampliar la zona de respuesta o adaptar la escala; no comprimirla para conservar el panel decorativo.
- Variante preferida para CX o capacitación cuando aporte valor real; no es obligatoria.

### 5.3 Móvil: App-like Focus

- Diseño mobile-first, header ligero, progreso único, pregunta, respuestas y acciones inferiores.
- Título completo e ilustración en bienvenida o cambios de sección; ocultar decoración durante la pregunta cuando reste área útil.
- Contenedor con scroll natural, sin bloquear el viewport ni obligar a una altura fija. Usar unidades dinámicas de viewport como mejora progresiva.
- CTA persistente cuando sea viable con sticky footer y safe-area; con teclado visible o viewport reducido usar comportamiento que no oculte el campo, su error ni las opciones.
- No solicitar navegación lateral, no permitir scroll horizontal global.
- Tablet y desktop compacto deben responder al ancho del contenedor, no sólo al user agent.

### 5.4 Tokens orientativos

| Token | Valor de referencia |
|---|---|
| Pregunta desktop | 28–36 px, line-height legible |
| Pregunta móvil | 22–26 px |
| Opciones | 15–17 px |
| Target de respuesta | 44 px mínimo como objetivo ABRIL; 48–64 px preferido |
| Padding móvil | 16–24 px |
| Gap respuestas | 8–12 px (Score Rail puede usar 4 px para encajar) |
| Radio tarjeta principal | 20–24 px |
| Radio opción | 12–16 px |
| Ancho de lectura | 560–760 px |
| Separación de regiones | 24–32 px orientativos |

Adoptar tokens reales antes de estos valores. Usar tipografía oficial, navy, teal/turquesa, fondo mint/neutral, superficies blancas y sombras discretas. Colores de referencia no normativos: navy #142331, selección teal oscuro #007D71, superficie #EDF4F2, fondo #EFF7F5, texto secundario #607782. Contrastar valores finales; no crear paleta paralela. Evitar glassmorphism, gradients decorativos excesivos, sombras pesadas y mayúsculas sostenidas en títulos largos.

## 6. Decisión v1.1: ABRIL Score Rail

**Reemplaza la cuadrícula de tarjetas independientes del NumericOpinionScale.** Mantener el nombre público `NumericOpinionScale` si ya existe y añadir la presentación `rail`; si no existe, crear el primitive `ScoreRail` con un wrapper compatible. No construir dos controles de selección con estados duplicados.

### 6.1 Composición oficial propuesta

Desktop amplio: una banda segmentada con números equidistantes, superficie compartida, sin borde alrededor de cada número. Fondo neutral uniforme. El valor seleccionado recibe una cápsula teal oscuro, texto de alto contraste y estado accesible. Debajo, extremos explícitos y confirmación neutral en un espacio estable. Ejemplo:

```text
¿Qué tan probable es que recomiendes nuestro servicio?
Selecciona un valor del 0 al 10.
╭───────────────────────────────────────────────────────╮
│  0   1   2   3   4   5   6   7  [8]   9   10        │
╰───────────────────────────────────────────────────────╯
0 · Nada probable                      10 · Muy probable

[8]  Tu puntuación: 8 de 10                      ✓
     Puedes cambiarla antes de continuar.
```

Móvil/compacto: una superficie común con dos bandas de 6 y 5 segmentos para NPS. Mantener tamaño uniforme de todos los targets, centrar la fila de cinco sin estirarla, conservar orden de lectura 0–10. No dibujar 11 cajas individuales ni codificar categorías con colores. Extremos explícitos como `0 · Nada probable` y `10 · Muy probable`, asociados semánticamente a sus valores. La separación en dos filas es una propuesta visual a validar, no evidencia de equivalencia metodológica; no utilizarla si las pruebas muestran confusión o cambios relevantes de distribución.

```text
╭──────────────────────────────╮
│  0    1    2    3    4    5  │
│    6    7   [8]   9   10    │
╰──────────────────────────────╯
0 · Nada probable   10 · Muy probable
Tu puntuación: 8 de 10
```

Fallback estrecho/accesible: lista vertical única, ascendente, filas de radio de ancho completo, 0 y 10 con sus extremos, valores intermedios simples; no duplicar los mismos controles en DOM. Puede utilizarse como variante móvil principal si resulta superior en pruebas. Para escalas de 5 o 7 valores se aplica el mismo lenguaje visual de banda cuando todos los targets quepan; en caso contrario usar lista vertical o adaptación explícitamente validada. No asumir que 5/7 requieren una distribución idéntica a 11.

### 6.2 Reglas de layout

- Usar container queries o medición equivalente, considerando padding real; no activar una fila por breakpoint de pantalla si el panel de respuesta es estrecho.
- Para once segmentos de 44 px y gap 4 px, la banda requiere 524 px internos más padding. Para seis segmentos requiere 284 px internos más padding. Calcular antes de seleccionar variante. Si no cabe, pasar al layout vertical o ajustar el contenedor; nunca reducir el target por debajo del objetivo para obligar a encajar.
- Mantener DOM y orden visual ascendentes; sin wrap arbitrario. No introducir horizontal scrolling ni ocultar extremos. No dividir por detractores/pasivos/promotores ni destacar 10, 0 o valores intermedios por defecto.
- Números tabulares, peso medio/semibold, tamaños uniformes. Estado seleccionado con un solo indicador de selección, focus visible independiente y contraste suficiente. La animación de cápsula debe ser corta, sin barrer la escala desde un valor inicial inexistente.
- Confirmación de valor reservada en layout para evitar saltos; se puede omitir si resulta redundante, pero siempre comunicar selección mediante semántica nativa. Nunca usar «Excelente» por elegir un número alto.
- Sin preselección; `null` significa sin respuesta. `0` es respuesta válida. No rellenar valores por hover, focus, inicialización o paso de la animación. La selección por teclado debe seguir la semántica radio.
- Tap/click selecciona; CTA separado confirma y avanza por defecto. No enviar ni avanzar al presionar flechas. Si se permite autoavance, requiere política de dominio, posibilidad de corregir y pruebas específicas.

### 6.3 Metodología y neutralidad

Mantener escala, valores, orden, labels y significado del esquema publicado. Para NPS 0–10, no usar slider predeterminado, estrellas, emojis, gradientes de rojo a verde, confeti ni caras que indiquen aprobación. Clasificaciones NPS sólo en analítica. CES usa extremos de esfuerzo/ease según dirección configurada; CSAT satisfacción; factores usan etiquetas autorizadas. No inferir dirección ni tipo por cantidad de valores. Si una pregunta publicada tiene labels incoherentes, reportarla al responsable sin corregir el runtime unilateralmente.

La investigación sobre formatos de respuesta indica que sliders y botones pueden producir resultados distintos; Qualtrics soporta layouts horizontal y vertical, lo cual justifica considerar ambos, no afirmar que nuestra banda ya esté validada [R1–R4]. Antes de cambiar una encuesta activa, evaluar comparabilidad y política de versionado. Registrar versión de UI y layout sólo como telemetría técnica autorizada, sin datos personales ni respuestas; si se necesita estudio de equivalencia vinculado a respuestas, usar un protocolo aprobado y separado de analytics genérico.

### 6.4 Contrato orientativo

```ts
interface NumericOption {
  value: number; label?: string; accessibleLabel?: string;
}
interface ScoreRailProps {
  questionId: string;
  labelledBy: string;
  describedBy?: string;
  options: readonly NumericOption[];
  value: number | null;
  onValueChange: (value: number) => void;
  lowLabel?: string;
  highLabel?: string;
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  errorId?: string;
  layout?: 'auto' | 'rail' | 'two-band' | 'vertical';
}
```

Controlado por el core; opciones y valor vienen del dominio, no se generan basándose en el texto. Validar opciones únicas y valores permitidos. Si el layout solicitado no cabe, degradar de forma segura. Preferir `fieldset/legend` y radios nativos estilizados o el RadioGroup homologado; un solo grupo incluso con dos filas. Con Radix, adaptar el patrón de flechas y focus a la orientación efectiva y comprobar con lector de pantalla. Tab entra/sale del grupo, flechas navegan/seleccionan según patrón radio, Space selecciona; focus no dispara avance o persistencia definitiva. No usar aria-slider para una banda discreta. Mensajes de error asociados al grupo y a la pregunta; check decorativo con aria-hidden. [R5–R7]

### 6.5 Estados visuales y criterios de aceptación específicos

| Estado | Comportamiento |
|---|---|
| Inicial | Todos neutrales, sin selección |
| Hover | Superficie sutil, sin cambiar valor |
| Focus | Anillo visible independiente del seleccionado |
| Pressed | Feedback 100–150 ms |
| Selected | Cápsula uniforme, valor legible, confirmación neutral |
| Disabled | No interacción; conservar valor visible si existe |
| Invalid | Mensaje explicativo, sin colorear categorías |
| Restored | Valor recuperado del intento autorizado |
| Reduced motion | Selección inmediata o fade breve; sin movimiento espacial |

- [ ] Seleccionar 0 y 10 funciona, incluida persistencia y revisión.
- [ ] Todas las opciones tienen mismo peso, tamaño y affordance antes de seleccionar.
- [ ] No hay truncamiento, scroll horizontal, etiquetas ocultas ni filas desbalanceadas por flex-grow.
- [ ] Test en 320, 360, 390, 768, 1024, 1440 px y dentro de preview estrecha.
- [ ] Tab, flechas, Space, lector de pantalla, zoom, touch, cambio de layout y pérdida de red conservan estado.
- [ ] Guardar/cambiar/regresar conserva el valor numérico exacto, no convierte `0` a null.
- [ ] No se reinterpreta scoring, agrupaciones o datos históricos.
- [ ] Validar comprensión y neutralidad con usuarios reales antes de homologar la variante de dos bandas.

## 7. Biblioteca de Response Controls

Todos usan el mismo contrato de controlado/no controlado según convención del proyecto (preferir controlado desde Focus Core), disabled, required, validación, focus, teclado y esquema publicado. Los colores semánticos pertenecen al feedback autorizado, no a las opciones sin confirmar.

| Componente | Uso | Presentación | Fase |
|---|---|---|---|
| NumericOpinionScale / ScoreRail | NPS, CES, escala numérica | Banda segmentada, fallback vertical | P0 |
| SatisfactionScale | CSAT | Tarjetas o banda con etiquetas textuales | P0 si existe |
| SemanticRatingScale | Factores | Valores y labels autorizados | P0 |
| LikertScale | Acuerdo o frecuencia | Radios apilados o banda según longitud | Según dominio |
| SingleChoiceCard | Selección única | Filas/tarjetas A/B/C con radio y check de selección | P0 |
| MultipleChoiceCard | Selección múltiple | Checkbox semántico y límite explícito | P0 si existe |
| BinaryChoice | Sí/no, verdadero/falso | Dos opciones simétricas, sin sugerir acierto | P0 si existe |
| StarRating | Rating autorizado | Estrellas con valor textual accesible | P1 si autorizado |
| ImageChoiceCard | Preguntas con imágenes | Imagen + label, mismo tamaño, alt | P1 |
| OpenFeedback | Comentarios | Textarea, contador si límite real, ayuda | P0 si existe |
| ConfidenceScale | Autoevaluación | Escala autorizada y neutral | P1 |
| OptionalContactForm | Captación voluntaria CX | Campos, consentimiento y posibilidad de omitir | P0 si existe |

SatisfactionScale con caras o iconos expresivos sólo para instrumentos que los autoricen y después de validar posible sesgo; en CX preferir texto/números neutros. No cambiar de forma una escala publicada sin revisar equivalencia. Selección múltiple no debe aparentar radio; opción única no debe aparentar checkbox. Las letras A/B/C son ayudas visuales, no identificadores persistentes. Etiquetas largas deben ajustar altura y no truncarse. Feedback correcto/incorrecto es un estado distinto de selección.

## 8. Focus Progress y navegación

- Una sola representación de progreso (barra segmentada para recorridos cortos, continua para largos). Distinguir `currentIndex` de `answeredCount`. Ejemplo: pregunta 1 de 4 con cero respuestas = 0% respondido, no 25% completado.
- Denominador según preguntas aplicables y reglas de dominio. No contar pasos de bienvenida como respuestas; en rutas condicionales de longitud incierta, mostrar posición o progreso indeterminado sin falsa exactitud. Definir tratamiento de opcionales omitidas; no confundir visitadas con respondidas ni forzar 100% de respondidas cuando el envío válido incluye omisiones.
- Revisar qué cuenta como respuesta válida por tipo: null, string vacío, cero, arreglo vacío, etc. La función de validación del dominio decide.
- `FocusActionBar`: Anterior, Continuar, Omitir (si permitido), Revisar/Enviar/Finalizar según paso. CTA habilitado con respuesta válida, o permitir intento con error explícito según política UX homologada; siempre explicar requisitos. No deshabilitar sin explicación.
- Al volver, preservar respuestas y scroll pertinente. En pregunta nueva, enfocar encabezado y anunciar posición sin duplicar anuncios; no abrir teclado virtual automáticamente. Una sola región interactiva activa durante transiciones.
- Si existe navegación a preguntas, distinguir actual, respondida, pendiente, marcada para revisar, omitida. No revelar acierto durante examen.
- Envío final: feedback de carga, idempotencia, error recuperable, reintento seguro, confirmación real. No mostrar cierre exitoso antes de confirmación del servidor. Un doble clic, refresh o timeout no debe duplicar respuestas o intentos.

## 9. Motion System oficial propuesto

Adoptar motion tokens compartidos con Studio cuando existan. Motion expresa cambios, no decora. Preferir CSS para hover/focus/pressed y Motion for React para transiciones complejas si ya existe o se justifica.

| Interacción | Efecto | Duración de referencia |
|---|---|---|
| Hover | Fondo/borde | 120 ms |
| Pressed | Escala 0.97→1 | 100–150 ms |
| Selección | Fondo, check, cápsula | 150–230 ms |
| Siguiente pregunta | Fade + translateY 8–14 px | 220–280 ms |
| Anterior | Dirección inversa | 220–280 ms |
| Progreso | Ancho/transform suave | 250–350 ms |
| Feedback formativo | Expand/fade | 180–250 ms |
| Ayuda/drawer | Sheet homologado | 200–280 ms |
| Error | Énfasis visual y foco, sin shake | 150 ms |
| Cierre confirmado | Check/entrada suave | 400–600 ms |

Ejemplo de tokens (adaptar a convenciones existentes): `motion.fast=120`, `motion.selection=180`, `motion.question=250`, `motion.progress=300`, `motion.completion=480` (ms); easing `cubic-bezier(.2,.8,.2,1)`; reduced motion sin translate/scale, fade breve o instantáneo. No retrasar el envío o el CTA artificialmente por una animación. No esperar a que una animación termine para comunicar errores o impedir operación indefinidamente.

Implementación: `FocusMotionProvider` o provider existente, `MotionConfig reducedMotion="user"`, `useReducedMotion` para casos especiales, `AnimatePresence` sólo sobre contenido cambiante con key estable por questionId, y `layoutId` aislado si se anima la cápsula. Evitar que dos preguntas permanezcan enfocables simultáneamente. Controlar callbacks obsoletos, pulsaciones rápidas y cambios de ruta; no perder estado por remount. En reduced motion garantizar que también se deshabilitan efectos CSS personalizados. Mantener header, progreso y footer estables para continuidad. [R8–R10]

No introducir animaciones de desplazamiento a pantalla completa, parallax, rebotes constantes, sonidos/hápticos obligatorios ni confeti por puntuaciones altas. Una celebración moderada sólo para hitos de aprendizaje realmente confirmados y accesibles. Lottie/Rive son opcionales, no requisito P0.

## 10. Ilustraciones y contenido

Consumir el Illustration Registry, estilo ABRIL Soft Dimensional: personajes y metáforas teal/navy, formas orgánicas, profundidad suave, sin texto funcional incrustado. No inventar logotipo ni recursos nuevos si existe uno aprobado. El espacio del recurso debe estar dimensionado, usar object-fit adecuado, alt vacío para decoración y texto alternativo útil si informa. Lazy load fuera de viewport; reservar dimensiones y optimizar formatos. La UI funciona sin imagen.

| Momento | Uso |
|---|---|
| Bienvenida | Ilustración contextual de encuesta o capacitación; neutral en CX |
| Preguntas | Ocultar en móvil; ambiente estable opcional desktop; sin señales positivas/negativas |
| Cambio de sección | Sólo si orienta, no agregar pasos innecesarios |
| Feedback formativo | Recurso pequeño cuando explique el concepto |
| Cierre | Agradecimiento, logro, resultado o constancia según estado real |

Copys naturales y breves: «Selecciona una respuesta», «Puedes cambiarla antes de continuar», «Pregunta 2 de 4», «No pudimos enviar tus respuestas. Intenta de nuevo». No prometer duración sin evidencia, anonimato si la captura o infraestructura no lo garantiza, guardado si no se confirmó, ni aprobación por simplemente terminar. Ayuda y metodología extensa en icono i / modal o sheet accesible; información necesaria para responder debe estar visible.

## 11. Capacitaciones y evaluación

- Separar práctica formativa de evaluación calificada. `feedbackPolicy = immediate | deferred | none` como contrato conceptual, mapeado a reglas existentes; no introducir modos no soportados.
- En formativa, si el backend o contenido autorizado confirma acierto, mostrar explicación breve en panel verde; si no, panel de oportunidad de aprendizaje sin tono punitivo. No comunicar la corrección sólo mediante color.
- En examen formal, no enviar al navegador respuestas correctas o explicaciones antes de que estén autorizadas; no depender de ocultarlas mediante CSS. Resultado, nota, número de intentos, aprobación, constancia o reintento vienen del dominio/servidor.
- Mantener navegación, timers, límites de intentos, aleatorización y reglas de revisión actuales. No inventar timer, scoring, gamificación, reanudación ni certificación.
- Recuperación de progreso si está soportada; distinguir continuar actividad, revisar errores (autorizado), volver al curso y solicitar constancia (si emitida). El cierre de un intento no implica aprobarlo.
- Las variantes de feedback inmediato/diferido son patrones documentados en Moodle [R11], no requisitos para modificar la política vigente de ABRIL.

## 12. CX: reglas de negocio y privacidad

- Runtime consume versión publicada inmutable de la encuesta y contexto de campaña autorizado; preview consume borrador sin efectos reales.
- Conservar indicador principal, factores de catálogo, comentarios, obligatoriedad, anonimato y orden según modelo. Validar escalas exactas sin recalcular NPS en UI.
- Datos de contacto se muestran sólo si se habilitan y existe autorización aplicable. Respetar opción de no identificarse y envío anónimo cuando el modelo lo permita. No convertir los campos voluntarios en bloqueo injustificado; no persistir datos de contacto en almacenamiento local genérico. Mantener condiciones de nombre/correo/teléfono según PRD y consentimiento.
- Mantener enlace/QR, contexto operativo y controles de acceso existentes. No cambiar significado de las respuestas ni migrar versiones publicadas silenciosamente.
- No mostrar sugerencias de respuesta, clasificación de promotor/detractor o análisis de sentimiento durante captura. Agradecimiento neutral para todas las puntuaciones.
- Error de sesión inválida/expirada, campaña cerrada, encuesta no disponible, duplicado y fallo de red deben tener pantallas claras, sin exponer identificadores sensibles.

## 13. Componentes core y responsabilidades

| Componente | Responsabilidad | Decisión inicial | Prioridad |
|---|---|---|---|
| FocusExperienceShell | Layout público/participante y responsive | Reutilizar shell existente o componer | P0 |
| FocusHeader | Marca, contexto, ayuda, salida | Adaptar | P0 |
| FocusWelcome | Entrada contextual ilustrada | Adaptar | P1 |
| FocusProgress | Posición y respuestas completadas | Construir/adaptar | P0 |
| FocusQuestion | Heading, instrucciones, contenido y errores | Construir | P0 |
| FocusQuestionTransition | Entrada/salida del contenido | Construir | P0 |
| ResponseControl | Resolver renderer por tipo autorizado | Construir | P0 |
| NumericOpinionScale / ScoreRail | Banda numérica neutral | Reemplazar presentación anterior | P0 |
| SingleChoiceCard | Selección exclusiva | Componer RadioGroup | P0 |
| MultipleChoiceCard | Selección múltiple | Componer Checkbox | P0 si aplica |
| FocusActionBar | Navegación responsive y CTA | Construir/adaptar | P0 |
| FocusSubmissionState | Envío, recuperación de errores | Construir/adaptar | P0 |
| FocusCompletion | Cierre real según dominio | Adaptar | P0 |
| FocusPrivacyNotice | Información y autorización | Reutilizar flujo vigente | P0 CX |
| FocusFeedbackPanel | Explicaciones autorizadas | Construir | P1 |
| FocusQuestionNavigator | Revisión de preguntas | Construir | P1 |
| FocusResumeDialog | Recuperación de sesión | Adaptar si soportado | P1 |
| FocusResultSummary | Nota/estado y acciones | Adaptar | P1 |
| FocusAchievement | Hito/constancia real | Adaptar | P1 |
| FocusMotionProvider | Tokens y reduced motion | Reutilizar/componer | P0 base, P1 efectos avanzados |
| FocusInfoSheet | Ayuda contextual | Adaptar Sheet/Dialog | P0 |

No duplicar Button, RadioGroup, Checkbox, Progress, Dialog, Sheet, Tooltip, Skeleton, FormField, Typography, Illustration ni Toast existentes. Los componentes de una familia pueden ser composiciones en vez de archivos independientes si así lo establece el repositorio. No forzar un componente universal si dos dominios presentan semántica incompatible.

## 14. Arquitectura técnica y contratos

```text
Design System / Focus UI + Response Controls + Motion
                         |
Focus Core (estado de recorrido, validación, navegación, coordinación)
                         |
      CX Survey Adapter | Learning Adapter | Assessment Adapter
                         |
             APIs y políticas reales de cada dominio
```

Focus Core no conoce campañas, créditos, nota mínima, certificación ni reglas normativas. Adapters traducen modelos existentes, permisos y efectos. Los renderers puros no llaman APIs de scoring. Usar registro tipado de controles y feature flags por capacidad. Identificadores estables de preguntas/versión/intento, no índice como identidad. Tipos ilustrativos:

```ts
type FocusVariant = 'survey' | 'learning' | 'assessment';
type FocusAnswer = number | string | boolean | readonly string[] | null;
type FocusAnswers = Readonly<Record<string, FocusAnswer>>;
type FocusPhase = 'loading' | 'welcome' | 'question' | 'review' |
  'submitting' | 'completed' | 'recoverable-error' | 'unavailable';
interface FocusQuestionModel {
  id: string; type: string; prompt: string; description?: string;
  required: boolean; options?: readonly {id: string; label: string; value: string | number | boolean}[];
  minLabel?: string; maxLabel?: string;
}
interface FocusCapabilities {
  canGoBack: boolean; canSkip: boolean; canReview: boolean;
  canResume: boolean; feedback: 'none' | 'immediate' | 'deferred';
}
interface FocusAdapter {
  variant: FocusVariant;
  capabilities: FocusCapabilities;
  load: () => Promise<unknown>; // sustituir por modelo tipado del dominio
  resolveQuestions: (answers: FocusAnswers) => readonly FocusQuestionModel[];
  validate: (questionId: string, value: FocusAnswer) => readonly string[];
  submit: (answers: FocusAnswers, requestId: string) => Promise<unknown>;
  persistDraft?: (answers: FocusAnswers, revision: string) => Promise<unknown>;
}
```

Ejemplo de composición (pseudocódigo):

```tsx
<FocusExperience variant="survey" layout="split-editorial"
  motion="calm" progress="answered" navigation="explicit"
  adapter={cxSurveyAdapter} />
<FocusExperience variant="assessment" layout="centered-focus"
  motion="minimal" progress="answered" navigation="explicit"
  adapter={assessmentAdapter} />
```

Los tipos anteriores son guía, no contrato API final. Adaptar a los tipos reales y evitar `unknown` en interfaces finales de frontera sin validación. No enviar claves de respuesta correctas como parte del modelo público de evaluación formal. No colocar secretos en variables Vite expuestas.

Estructura sugerida, adaptar a convenciones reales:

```text
src/design-system/focus/
  layout/          FocusExperienceShell, FocusHeader, FocusActionBar
  question/        FocusQuestion, FocusProgress, FocusQuestionTransition
  responses/       ResponseControl, ScoreRail, SingleChoiceCard, ...
  feedback/        FocusSubmissionState, FocusCompletion, FocusFeedbackPanel
  motion/          tokens, provider
src/shared/focus-core/
  contracts, registry, state, navigation, validation
src/modules/cx/focus/          adapter y mapeos CX
src/modules/training/focus/    adapter learning/assessment
```

Para flujo sencillo usar reducer/estado existente y transiciones explícitas. XState sólo si el volumen de reglas y estados lo justifica. Evitar almacenar el mismo valor en form state, core y componente visual. Un único dueño de respuestas; cambios locales y confirmaciones del servidor distinguidos.

## 15. Persistencia, concurrencia y seguridad

- No agregar autosave a CX si el modelo sólo soporta envío final; mantener respuestas en memoria mientras el recorrido esté activo. Si existe persistencia de borrador autorizada, aplicar revisión, cancelación/serialización de requests, reintentos controlados y protección de cambios más recientes.
- No guardar datos sensibles, identificadores públicos, respuestas ni tokens en localStorage sin diseño y aprobación específicos. Preferencias visuales no sensibles pueden persistir según política.
- En caso de sesión expirada, informar sin exponer detalles y seguir recuperación autorizada. No simular guardado. Confirmación real antes de mostrar finalización.
- Aislamiento por empresa/campaña/intento, autorización en backend, validación de payload, idempotencia, protección contra replay según mecanismos existentes, sanitización de contenido enriquecido y límites de archivos si aplica. No confiar en controles del frontend para permisos o scoring.
- Telemetría sin respuestas, nombres, correos, tokens, identificadores de participantes ni texto libre. Usar identificadores técnicos no personales aprobados y eventos minimizados.

## 16. Accesibilidad y responsive

Objetivo WCAG 2.2 AA. Los 44 px de target son una meta interna más exigente que el mínimo de 24 CSS px de SC 2.5.8 (que admite excepciones), no confundir con obligación AA. Mantener focus visible, contraste textual y no textual, teclado, zoom/reflow, semántica nativa, labels asociados, errores comprensibles, live regions moderadas, dialogs con gestión de foco y reduced motion. [R5–R7, R12–R13]

Validar 320, 360, 390, 768, 1024, 1280, 1440, 1920 px, landscape, 200% zoom y escenarios de reflow. Probar teclado móvil abierto, safe area inferior, títulos largos, labels de extremos largos, fuentes ampliadas, mensajes de error, sin ilustración y conexión lenta. Utilizar padding/scroll-padding-bottom equivalente al footer real; no permitir que la navegación fija tape el elemento enfocado. Considerar `env(safe-area-inset-bottom)` y altura dinámica. No usar focus trap fuera de modales ni regiones anidadas de scroll innecesarias.

## 17. Tecnologías y adopción

| Tecnología | Uso | Decisión |
|---|---|---|
| React + TypeScript + Tailwind/CSS | Base | Verificar y conservar stack real |
| ShadCN/primitives existentes | UI | Reutilizar |
| RadioGroup nativo o Radix | Score Rail y single choice | P0, preferir existente |
| Lucide | Iconografía | Reutilizar biblioteca vigente |
| CSS transitions, container queries | Responsive y motion simple | P0 |
| Motion for React | AnimatePresence, layout, reduced motion | P0 si existe; justificar incorporación |
| React Hook Form | Formularios complejos/contacto | Según stack |
| Zod | Validación esquemas | Según stack |
| TanStack Query | Consultas, mutations, persistencia | Según stack |
| XState | Máquina de estados compleja | P2 sólo si necesario |
| Lottie/Rive | Ilustración reactiva, logro | Opcional P2, no ambos por defecto |
| Playwright | Pruebas e2e y visuales | Reutilizar suite vigente |
| Storybook | Catálogo de controles | Si existente o aprobado |

Antes de instalar: revisar lockfile, versiones, API disponible, compatibilidad, licencia, bundle, mantenimiento y alternativa nativa. No instalar todo. No introducir frameworks visuales paralelos. Motion docs [R8–R10], Radix [R6] y WCAG [R12] sustentan capacidades técnicas, no garantizan que la implementación final cumpla sin pruebas.

## 18. IA: uso restringido y contextual

En Studio: sugerir claridad, detectar escalas incoherentes, duplicidad y redacción, proponer alternativas con aprobación del creador. Reglas deterministas primero. En Learning: tutor o explicación de contenido autorizado, si el producto lo aprueba. En CX durante respuesta: no sugerir respuestas, reformular preguntas publicadas, introducir follow-ups generativos ni personalizar escalas. En Assessment: no revelar respuestas, ayudas no autorizadas ni alterar scoring. Mantener aislamiento por empresa, minimización de datos y trazabilidad. P2; no bloquear migración core por falta de IA.

## 19. Performance y estabilidad

Renderizar sólo pregunta activa y contexto necesario. Mantener header/footer estables. Evitar medir layout en cada frame; preferir opacity/transform. Dimensionar assets para evitar layout shifts. Cargar componentes pesados bajo demanda. Revisar bundle inicial, tiempo hasta interacción, INP/CLS/LCP en condiciones representativas según baseline del proyecto, no inventar resultados. No duplicar renderers en preview. Evitar fetch por cada hover o pulsación. Preservar estado al cambiar orientación. Medir y documentar antes/después.

## 20. Plan incremental

| Fase | Entregable |
|---|---|
| P0.0 | Auditoría repositorio, reglas, baseline, inventario reuse/adapt/build |
| P0.1 | Shell, header, progreso, action bar, contratos y motion básico |
| P0.2 | Score Rail, controles actuales, estados de validación y preview compartido |
| P0.3 | Migrar CX detrás de mecanismo de rollout si existe; mantener versión y payload |
| P0.4 | Pruebas completas de navegación, anonimato, envío, errores y responsive; validación de escala |
| P1.1 | Bienvenida/cierre ilustrados, motion avanzado, revisión y reanudación si permitida |
| P1.2 | Adaptador de capacitación y evaluación, feedback autorizado |
| P1.3 | Comparación UX y compatibilidad de preview con Studio |
| P2 | IA editorial, animaciones reactivas, lógica avanzada sólo si se justifica |

Si Capacitaciones ya tiene dependencias del core, implementar adaptador en paralelo tras estabilizar contratos sin bloquear la migración CX. No modificar instrumentos psicosociales oficiales por extensión automática del patrón. Documentar rollout/rollback y compatibilidad con sesiones activas.

## 21. Pruebas y Definition of Done

Unitarias: validación de valores, cero, rangos, IDs estables, progreso, opcionales, ramas, políticas, transición de fases, errores, control de revisión. Componentes: radios/checkboxes, teclado, focus, estados, reduced motion, layout estrecho, labels largos. Integración: contratos de adapters, renderer compartido Studio/runtime, persistencia y respuestas tardías, errores de sesión, privacidad y contacto opcional. E2E: recorrido CX completo, escala 0 y 10, cambiar respuesta, volver, omitir autorizado, enviar una sola vez, recuperar fallo, preview sin efectos, evaluación con feedback diferido y formativa según configuración, cierre pendiente y aprobado/no aprobado. Visual: desktop/mobile/tablet, zoom, landscape, keyboard, sin assets, dark mode sólo si vigente. Añadir axe o herramienta existente y revisión manual con lector de pantalla; automatización no sustituye revisión manual.

Checklist de aceptación:

- [ ] Auditoría demuestra qué se reutilizó, adaptó y construyó.
- [ ] Identidad ABRIL preservada, sin nueva paleta o shell paralelo.
- [ ] Score Rail reemplaza apariencia de teclado; valores y metodología intactos.
- [ ] Variante compacta validada y fallback disponible; todos los extremos visibles.
- [ ] Un solo progreso con significado correcto.
- [ ] Estado de selección distinguible y neutral en CX.
- [ ] Las ilustraciones no interfieren ni sugieren respuestas.
- [ ] La transición no borra respuestas, no duplica focus ni retrasa operaciones.
- [ ] El footer no oculta opciones, errores o elementos enfocados.
- [ ] No hay scroll horizontal global.
- [ ] La UI no altera versiones publicadas ni reglas de scoring.
- [ ] Preview no genera datos ni efectos reales.
- [ ] Envío idempotente y confirmación verificada; errores recuperables.
- [ ] Privacidad, permisos y sesión respetados.
- [ ] Feedback sólo cuando autorizado; no se filtran respuestas correctas.
- [ ] Reduced motion y navegación por teclado verificados.
- [ ] Pruebas, lint, typecheck y build superan comandos reales del repositorio.
- [ ] Capturas reales desktop/móvil y breve evidencia de transiciones.
- [ ] Documentación y skill compartido incluidos; limitaciones explícitas.

## 22. Validación de experiencia y medición

Medir finalización, abandono por paso, duración, errores de selección/validación, cambios de respuesta, incidencias de envío y diferencias por viewport. No interpretar mayor NPS como éxito UX. Validar lectura ordenada 0–10 y comprensión de extremos con tareas de usabilidad; incluir usuarios móviles, teclado y tecnologías de asistencia. Comparar banda de dos filas con lista vertical, y con la interfaz anterior si es viable; evitar cambios concurrentes de redacción/escala cuando se busque aislar el efecto visual. Revisar distribuciones y omisiones en piloto autorizado antes de homologar. Si la banda induce confusión, adoptar fallback vertical como principal móvil. Documentar criterios, tamaño de muestra, limitaciones y decisión. No declarar equivalencia estadística sin evidencia.

## 23. Entregables solicitados a Codex/Claude

1. Auditoría de repositorio y matriz reuse/adapt/build.
2. Arquitectura y decisiones técnicas (ADR si corresponde).
3. Componentes Focus core y catálogo de controles; Score Rail como nueva presentación.
4. Adaptador CX funcional y adaptador Capacitaciones/Evaluaciones según reglas disponibles.
5. Integración preview aislada con Studio Workspace.
6. Pruebas, resultados reales, capturas y demostración de motion.
7. Documentación de API, tokens, estados, accesibilidad y fallback.
8. Skill reusable referenciando esta especificación.
9. Plan de despliegue incremental, rollback, brechas y limitaciones.

No detenerse en una maqueta si el objetivo es implementar; no declarar integrado lo que sólo se simula. Si hay bloqueo de contrato/API, implementar partes seguras y documentar qué falta. No hacer cambios destructivos ni refactorizar todo el frontend sin necesidad. Mantener compatibilidad y revisión de cambios.

## 24. Referencias verificadas y fundamento

Consultadas el 9 de diciembre de 2026. Las referencias respaldan capacidades, prácticas o riesgos; el nombre Focus Experience, Score Rail, composición de dos bandas, tokens y componentes son propuestas ABRIL, no estándares externos.

- R1. Qualtrics, NPS Question: https://www.qualtrics.com/support/survey-platform/survey-module/editing-questions/question-types-guide/specialty-questions/net-promoter-score/ — layouts y configuración NPS.
- R2. Qualtrics, Mobile Survey Optimization: https://www.qualtrics.com/support/survey-platform/survey-module/mobile-survey-optimization/ — adaptación vertical en dispositivos estrechos.
- R3. Toepoel et al., formatos de respuesta en encuestas móviles/desktop: https://doi.org/10.1080/08898480.2018.1439245 — riesgo de diferencias entre botones y sliders.
- R4. Typeform, Opinion Scale: https://help.typeform.com/hc/en-us/articles/360052363932-Opinion-Scale-question — etiquetas de escala.
- R5. W3C APG, Radio Group Pattern: https://www.w3.org/WAI/ARIA/apg/patterns/radio/ — semántica y teclado.
- R6. Radix Radio Group: https://www.radix-ui.com/primitives/docs/components/radio-group — primitive accesible.
- R7. W3C, Target Size Minimum: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum — mínimo AA y excepciones.
- R8. Motion, AnimatePresence: https://motion.dev/docs/react-animate-presence — transiciones de salida/entrada.
- R9. Motion, Layout Animation: https://motion.dev/docs/react-layout-animations — layout y shared elements.
- R10. Motion, Accessibility: https://motion.dev/docs/react-accessibility — preferencia de movimiento reducido.
- R11. Moodle, Question behaviours: https://docs.moodle.org/503/en/Question_behaviours — separación de feedback formativo y diferido.
- R12. W3C, WCAG 2.2: https://www.w3.org/TR/WCAG22/ — criterios de accesibilidad.
- R13. W3C, Focus Not Obscured Minimum: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum — elementos enfocados y contenido fijo.
- R14. U.S. Census, Mobile Survey Design Research, Experiment 18: https://www.census.gov/library/working-papers/2024/adrm/rsm2024-02.html — investigación de tamaños y formatos de opciones táctiles.

Referencias adicionales de implementación (verificar contra versiones instaladas): https://ui.shadcn.com/ · https://lucide.dev/ · https://tanstack.com/query/latest · https://react-hook-form.com/ · https://zod.dev/ · https://stately.ai/docs · https://playwright.dev/ · https://storybook.js.org/ · https://rive.app/ · https://lottiefiles.com/.

## 25. Regla final

El resultado debe sentirse como una aplicación de participante continua y moderna, no una colección de formularios administrativos. La estética nunca justifica alterar la medición, revelar respuestas, romper accesibilidad, inventar datos o duplicar el Design System. **Un core de experiencia; múltiples adaptadores de dominio; una identidad ABRIL.**
