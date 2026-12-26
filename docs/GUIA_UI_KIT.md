# Guía del UI kit de ABRIL-360

> Para quien desarrolla el frontend: persona, Codex o Claude. Léela antes de
> escribir cualquier pantalla o componente. Lo que no esté aquí, está en el
> catálogo vivo (`/ui-kit`) o en la cabecera de cada pieza.

## 1. La regla única

**Antes de escribir una pieza visual, búscala en el catálogo. Si existe, se
usa. Si no existe, se crea en `src/shared/ui/` y se suma al catálogo en el
mismo cambio.** Una pantalla que dibuja a mano lo que el kit ya resuelve es un
defecto, aunque se vea bien: son esas diferencias las que hicieron que el
producto tuviera «tablas distintas, botones distintos, secciones distintas».

## 2. Dónde está el catálogo

La página `/ui-kit` muestra cada pieza real con sus estados, las 90 escenas del
registro de ilustraciones y los iconos. Existe solo en desarrollo o con
`VITE_UI_KIT=1`:

```powershell
npm run dev      # luego abrir http://localhost:5173/ui-kit
```

Archivo: `src/pages/dev/CatalogoUiKitPage.tsx`.

## 3. Qué pieza uso

| Necesito… | Pieza | Archivo |
|---|---|---|
| Carga global de rutas | `CargaModulo` | `shared/ui/CargaModulo.tsx` |
| Preview con viewport real | `VistaPreviaDispositivo` | `shared/ui/VistaPreviaDispositivo.tsx` |
| Escala numérica neutral | `ScoreRail` | `shared/ui/ScoreRail.tsx` |
| Posición, respondidas y motion accesible | `FocusProgress` + `FocusQuestion` | `shared/ui/FocusExperience.tsx` |
| Un contenedor | `Caja` (papel `panel` · `caja` · `fila`) | `shared/ui/Caja.tsx` |
| Una tarjeta que ES la acción | `Caja viva` | ídem |
| Una sección con título | `Panel` | `shared/ui/Panel.tsx` |
| El encabezado de una pantalla | `PageHeader` | `shared/ui/PageHeader.tsx` |
| Volver a la pantalla superior | `BotonVolver` antes de `PageHeader`, sin margen negativo | `shared/ui/BotonVolver.tsx` |
| Un botón | `Button` (variantes `rel`, `relOutline`) | `components/ui/button.tsx` |
| La acción principal de móvil | `BotonAccion` + `BarraAccionesMovil` | `shared/ui/BotonAccion.tsx` |
| Texto multilínea con límite Unicode y contador accesible | `CampoTexto` | `shared/ui/CampoTexto.tsx` |
| Un dato de una línea | `Campo` + `Input` | `shared/ui/Campo.tsx` |
| Una carga masiva desde Excel/CSV (formato, columnas, subida y vista previa) | `DialogoCargaMasiva` | `shared/ui/DialogoCargaMasiva.tsx` |
| Agrupar los campos de un panel ancho por asunto, en dos columnas | `GrupoDeCampos` | `shared/ui/GrupoDeCampos.tsx` |
| Elegir entre pocas / varias | `OpcionesExcluyentes` / `OpcionesMultiples` | `shared/ui/Opciones*.tsx` |
| Responder con 2–4 opciones cortas (Cumple / No cumple) | `OpcionesSegmentadas` | `shared/ui/OpcionesSegmentadas.tsx` |
| Elegir entre muchas, con búsqueda (opt-in: «Registrar nuevo» al inicio) | `Seleccion` | `shared/ui/Seleccion.tsx` |
| Buscar opciones paginadas en servidor | `Seleccion` con `alBuscar` + `longitudMaximaBusqueda`; `etiquetaSeleccionada` conserva el valor fuera de la página | `shared/ui/Seleccion.tsx` |
| Elegir VARIOS de una lista larga, como fichas | `SeleccionVarios` | `shared/ui/SeleccionVarios.tsx` |
| Avisar sin cortar el trabajo (flotante, arriba a la derecha) | `toast()` | `hooks/use-toast` + `components/ui/toaster.tsx` |
| Lista + tablero + detalle de tareas | `VistaTareas` (y sus piezas) | `shared/ui/tablero/` |
| Una decisión que exige datos al mover | `DialogoTransicion` | `shared/ui/tablero/` |
| Esqueleto con la forma de la pantalla | `EsqueletoCurso`, `…PaginaLista`, `…Detalle`… | `shared/ui/EsqueletoPantalla.tsx` |
| Elegir entre pocas, sin buscar | `Desplegable` | `shared/ui/Desplegable.tsx` |
| Una fecha | `DatePicker` | `shared/ui/DatePicker.tsx` |
| Una contraseña | `EntradaClave` | `shared/ui/EntradaClave.tsx` |
| Confirmar una afirmación | `Casilla` | `shared/ui/Casilla.tsx` |
| El estado de una fila | `Pill` | `shared/ui/Pill.tsx` |
| Pasar de una empresa a otra en un módulo core | `SelectorEmpresa` (con `SelectorContexto`) | `shared/ui/SelectorEmpresa.tsx` |
| El logo de una empresa (menú, constancias, páginas públicas) | `LogoEmpresa` | `shared/ui/LogoEmpresa.tsx` |
| Un mensaje que para la lectura | `Aviso` | `shared/ui/Aviso.tsx` |
| Una lista sin nada | `EstadoVacio` | `shared/ui/EstadoVacio.tsx` |
| Carga de una forma conocida | `Esqueleto` | `shared/ui/Esqueleto.tsx` |
| Listar registros | `TablaDatos` | `shared/ui/TablaDatos.tsx` |
| Tabla que junto a la barra lateral esconde columnas | `TablaDatos tarjetasBajo={px}` | `shared/ui/TablaDatos.tsx` |
| Paginar por cursor un listado del servidor | `useListadoCursor` + `TablaDatos` | `hooks/useListadoCursor.ts` |
| Buscar en un listado del servidor | `BuscadorListado` (en la `cabecera` de la tabla) | `shared/ui/BuscadorListado.tsx` |
| Un listado que no cargó | `ErrorDeCarga` | `shared/ui/ErrorDeCarga.tsx` |
| Qué toca cada mes del año | `CronogramaAnual` | `shared/ui/CronogramaAnual.tsx` |
| Soportes esperados frente a los que hay | `ListaEvidencias` | `shared/ui/ListaEvidencias.tsx` |
| Marcar un requisito como listo y respaldarlo (definiciones, políticas, designaciones) | `FilaCumplimiento` | `shared/ui/FilaCumplimiento.tsx` |
| Un requisito que no se marca porque se gestiona en su pantalla | `FilaRequisitoGestionado` | `shared/ui/FilaCumplimiento.tsx` |
| Enlaces o documentos del sistema registrados como respaldo: abrir y retirar | `ListaEnlaces` | `shared/ui/ListaEnlaces.tsx` |
| Dos escalas cruzadas con cuántos registros hay en cada cruce (matriz de riesgo) | `MapaCalor` | `shared/ui/MapaCalor.tsx` |
| Encabezado de un documento controlado | `EncabezadoDocumento` | `shared/ui/EncabezadoDocumento.tsx` |
| Escribir un documento controlado | `EditorDocumento` | `shared/ui/EditorDocumento.tsx` |
| El cuerpo de un documento, por secciones | `SeccionesDocumento` | `shared/ui/SeccionesDocumento.tsx` |
| Guardar solo mientras se escribe | `useAutoguardado` | `hooks/useAutoguardado.ts` |
| Pedir al API conservando el motivo del servidor | `pedir` | `lib/pedir.ts` |
| Cargar al abrir una pantalla, con error y reintento | `useConsulta` | `hooks/useConsulta.ts` |
| Quién elaboró, revisó y aprobó | `FlujoFirmas` | `shared/ui/FlujoFirmas.tsx` |
| Firmar con acuerdo y código de un solo uso (opt-in: `sinCodigo` para tipos que no se firman, `children` + `listoExtra` para datos adicionales, `aviso` tras pedir el código) | `PanelFirma` | `shared/ui/PanelFirma.tsx` |
| Vistas hermanas | `Pestanas` | `shared/ui/Pestanas.tsx` |
| Muchas vistas en poco ancho: una fila que se desliza y trae la activa a la vista | `Pestanas desplazable` | `shared/ui/Pestanas.tsx` |
| Un bloque largo que se pliega | `SeccionPlegable` | `shared/ui/SeccionPlegable.tsx` |
| Un dato que se edita donde se lee (texto, número, fecha) | `CampoEnLinea` | `shared/ui/CampoEnLinea.tsx` |
| Elegir de una lista y guardar al elegir | `SeleccionEnLinea` | `shared/ui/SeleccionEnLinea.tsx` |
| Cargar muchos registros desde un CSV (columnas, errores por fila, todo o nada) | `AsistenteImportacion` | `shared/ui/AsistenteImportacion.tsx` |
| Crear varias cosas seguidas con Enter (nombre y descripción opcional) | `CreacionRapida` | `shared/ui/CreacionRapida.tsx` |
| Filtros y acciones de un bloque en el botón «⋯» | `MenuOpciones` | `shared/ui/MenuOpciones.tsx` |
| Varios valores cortos como etiquetas (correos, opciones múltiples), guardados al instante | `EtiquetasEnLinea` | `shared/ui/EtiquetasEnLinea.tsx` |
| Un texto largo con formato (títulos, listas, tablas) que se edita donde se lee | `TextoEnriquecidoEnLinea` | `shared/ui/TextoEnriquecidoEnLinea.tsx` |
| Una URL con su tipo, «Abrir» y vista previa de Google | `VistaEnlace` | `shared/ui/VistaEnlace.tsx` |
| Cuánto (porcentaje) | `BarraProgreso` / `AnilloProgreso` | `shared/ui/Progreso.tsx` |
| Cuántos y cuál (pasos) | `PasosCurso` | `shared/ui/PasosCurso.tsx` |
| Una cifra que acaba de resultar | `NumeroQueCuenta` | `shared/ui/NumeroQueCuenta.tsx` |
| Una cifra que es el punto | `IndicadorKpi` | `shared/ui/IndicadorKpi.tsx` |
| Una decisión corta | `DialogoCasa` | `shared/ui/DialogoCasa.tsx` |
| Crear/editar un registro y guardarlo | `PanelEdicion` | `shared/ui/PanelEdicion.tsx` |
| Otro formulario lateral (filtros, método, firma) | `PanelLateral` | `shared/ui/PanelLateral.tsx` |
| Filtros de un reporte y sus fichas | `BarraFiltros` + `FiltrosActivos` | `shared/ui/reporte/FiltrosReporte.tsx` |
| Evolución de un indicador | `LineaTemporal` | `shared/ui/reporte/LineaTemporal.tsx` |
| Forma de una serie dentro de una tarjeta, con su meta | `MiniTendencia` | `shared/ui/reporte/MiniTendencia.tsx` |
| Un indicador con estado, meta y tendencia que abre su ficha | `TarjetaIndicador` | `shared/ui/reporte/TarjetaIndicador.tsx` |
| Partes de un total | `ComposicionBarra` | `shared/ui/reporte/ComposicionBarra.tsx` |
| Varias distribuciones de un total, con leyenda que refluye | `ComposicionBarra compacta` (misma semántica y valores accesibles) | `shared/ui/reporte/ComposicionBarra.tsx` |
| Distribución sobre una escala | `Histograma` | `shared/ui/reporte/Histograma.tsx` |
| Comparar segmentos | `BarrasClasificadas` | `shared/ui/reporte/BarrasClasificadas.tsx` |
| Comparar en paneles estrechos, con barra debajo de etiqueta y cifra | `BarrasClasificadas compacta` | `shared/ui/reporte/BarrasClasificadas.tsx` |
| Más barras de las que caben: pasar de página en vez de alargar la pantalla | `BarrasClasificadas porPagina` | `shared/ui/reporte/BarrasClasificadas.tsx` |
| Brecha entre grupos | `Mancuerna` | `shared/ui/reporte/Mancuerna.tsx` |
| Un tablero de cifras parametrizable | `CuadroDeMando` + `CifraDelCuadro` | `shared/ui/cuadro/CuadroDeMando.tsx` |
| Armar el tablero (cifras, orden, meta) | `EditorCuadro` | `shared/ui/cuadro/EditorCuadro.tsx` |
| Qué mirar primero, con evidencia | `HallazgoClave` | `shared/ui/reporte/HallazgoClave.tsx` |
| Varios hallazgos como filas de un mismo panel | `HallazgoClave compacto` | `shared/ui/reporte/HallazgoClave.tsx` |
| Cuatro cifras en dos filas en móvil | `IndicadorKpi compacto` | `shared/ui/IndicadorKpi.tsx` |
| Filtros que en móvil no empujan el reporte | `BarraFiltros plegarEnMovil`, siempre con `FiltrosActivos` | `shared/ui/reporte/FiltrosReporte.tsx` |
| La tabla que respalda una gráfica | `DatosDeGrafica` | `shared/ui/reporte/DatosDeGrafica.tsx` |
| Escribir cifras y exportar CSV | `formatearCifra`, `descargarCsv` | `shared/ui/reporte/formato.ts` |
| Una imagen de estado | `Illustration` + nombre del registro | `shared/ui/illustration/` |
| Un icono con fondo | `AzulejoIcono` | `shared/ui/AzulejoIcono.tsx` |

### Reportes y tableros

Antes de construir uno, lee la skill `abril360-reportes-dashboards`: fija el
orden de lectura, los estados obligatorios y qué no se hace. Las gráficas salen
de `shared/ui/reporte`; una pantalla no dibuja las suyas.

### Actividad asíncrona en `VistaTareas`

Cuando el detalle necesita cargar actividad al abrirse, usa
`alCambiarTareaAbierta(id)`: recibe el ID de la tarea seleccionada y `null` al
cerrar el panel. La pantalla consumidora controla cancelación, carga y errores;
la pieza muestra `actividad`, `cargandoActividad` y `actividadAccion` dentro de
la pestaña compartida. No cargues datos desde `detalle`, porque esa función se
ejecuta durante el render.

## 4. Cómo se añade una pieza nueva

1. **Confirma que el hueco es real.** Busca en el catálogo y en `shared/ui`. Si
   una pieza existente casi sirve, se extiende con una propiedad (opt-in); no se
   duplica.
2. **Nombre en español**, por lo que es y no por cómo se ve (`PasosCurso`, no
   `SegmentedBar`).
3. **Vive en `src/shared/ui/`.** Nunca dentro de una pantalla si la usará más de
   una.
4. **Cabecera de documentación** al inicio del archivo: qué es, **por qué
   existe** (qué defecto o repetición resuelve), qué NO hace, y la
   accesibilidad. Mira `PasosCurso.tsx` o `Caja.tsx` como modelo.
5. **Solo tokens.** Color `rel-*`, esquina `rounded-rel-*`, relieve
   `shadow-rel-*`, duración `duration-press|exit|enter|context`, curva
   `ease-rel-out` (el rebote `ease-rel-spring` solo en confirmaciones). Ningún
   hex, ningún `rem` suelto, ninguna duración en milisegundos.
6. **Objetivo táctil de 44 px** como mínimo (56 en la acción principal de
   móvil). El estado nunca se dice solo con color.
7. **Movimiento:** `motion-reduce:` siempre. En Tailwind 4, `translate-*`,
   `scale-*` y `rotate-*` escriben las propiedades `translate`/`scale`/`rotate`,
   **no** `transform`: una transición que nombre `transform` no las cubre (la
   guardia «la transición nombra la propiedad que la utilidad escribe» lo
   comprueba).
8. **Prueba** al lado (`Pieza.test.tsx`): comportamiento y accesibilidad, no
   clases decorativas. Sin `user-event`: se usa `fireEvent`.
9. **Entrada en el catálogo** (`CatalogoUiKitPage.tsx`): nombre, archivo, cuándo
   se usa, y la muestra real con sus estados.
10. **Verifica** (sección 7) y comprueba el resultado en pantalla, no solo la
    suite.

## 5. Ilustraciones

- Se piden **por nombre** al registro
  (`shared/ui/illustration/illustration.registry.ts`), nunca por ruta ni con
  `<img src>`. Claves nuevas en camelCase por **intención** (`evidenceReady`).
- Una sola familia visual: Soft Dimensional, turquesa de marca. No se inventan
  ilustraciones; si falta una, se pide a Diseño.
- Decorativa: `decorative` (alt vacío + `aria-hidden`). Informativa:
  `decorative={false}` con un `alt` que no repita el texto visible.
- **Ninguna** dentro de tablas densas, matrices, constructores, formularios
  densos ni modales CRUD. Sí en estados, vacíos, éxitos y la experiencia del
  participante.
- La ilustración **llena su superficie** (`size="full"` en una
  `IllustrationSurface`); un tamaño fijo pequeño en una caja grande se ve
  perdido.
- Presupuesto: hero < 250 KB, spot < 100 KB, ambient < 50 KB, WebP.

## 6. Iconos

- Una sola librería: Lucide. Tamaños de la escala (`h-4`, `h-5`, `h-6`…).
- Todo icono declara qué es: decorativo (`aria-hidden="true"`) o el control
  (con nombre accesible). La guardia «todo icono declara…» lo exige.
- El color lo da el significado (éxito, atención, peligro, información), no el
  gusto. El turquesa de marca no es el verde de éxito.

## 7. Verificación

```powershell
npx tsc --noEmit -p .
npx vitest run src/shared/ui        # incluye nucleo.test.ts (las guardias)
npm run build
```

- **`nucleo.test.ts` son las leyes del kit** (45 guardias). Si una falla, el
  mensaje dice qué ley rompiste y cómo se arregla; no se silencia ni se sube un
  contador para que pase.
- Lo visual se mira de verdad: capturas en **390, 768, 1024 y 1440 px**, y se
  mide `document.documentElement.scrollWidth` (no debe pasar del ancho).
- Una transición o animación se verifica con `el.getAnimations()`, no
  muestreando estilos con el reloj.

## 8. Lo que no se toca

- **Psicosocial**: ni componentes, ni scoring, ni baremos, ni textos
  certificados. Las piezas base compartidas (`components/ui`) se cambian con
  cuidado: Psicosocial las consume.
- **Credenciales**: nunca en documentos, commits ni mensajes.
- El ZIP de pantallas es inventario de alcance, no especificación visual.

## 9. Mantenimiento de esta guía

Cuando se añada o retire una pieza, se actualiza la **tabla de la sección 3** y
el catálogo. La guía es corta a propósito: el detalle de cada pieza vive en su
cabecera, donde no se desactualiza sin que se vea.

## 10. Regreso entre pantallas

En detalles y editores, usa `BotonVolver` antes de `PageHeader`, dentro del mismo contenedor y alineado con el borde del contenido. Mantén el enlace también durante carga y error. El destino es explícito y conserva `viewTransition`; no depende de la historia del navegador ni lleva márgenes negativos. La muestra está en `/ui-kit#acciones`.

El regreso de página no sustituye `Anterior` dentro de una encuesta o evaluación: esos controles conservan sus reglas y ubicación en la barra de acciones del recorrido.

Verificación de la adopción en el constructor CX (2026-12-09, base `cdbb58b`): 57 pruebas Vitest del constructor y guardas del kit; 4 pruebas de navegador Chromium en 390, 768, 1024 y 1440 px verificaron alineación, contorno, ausencia de desborde y navegación al listado. La prueba de componente también cubre carga, error y entrada por enlace directo. Las APIs del recorrido visual se simulan; no se modifica información real. Capturas locales en `outputs/playwright/cx-navigation/` del worktree raíz QA.

## 11. Carga, edición compacta y simulación

`CargaModulo` reemplaza el fallback global de Suspense para todas las rutas y se reutiliza al inicializar la sesión y resolver el destino de entrada. Consume la ilustración aprobada `archivo-cargando`, tokens y movimiento reducido; no simula porcentajes ni retarda la carga del módulo. La carga del menú usa el esqueleto compartido y mantiene el anuncio accesible, sin ocupar toda la pantalla.

`GrupoSeccionesPlegables` compone `SeccionPlegable` con apertura exclusiva por `idGrupo`. Conserva montado el contenido, aplica `inert` al cerrado y mantiene la transición del kit. Se adopta en preguntas CX, privacidad del borrador y preguntas del constructor compartido del banco y las lecciones. Las claves editoriales viven en memoria y no se agregan al payload HTTP.

`VistaPreviaDispositivo` renderiza mediante portal en un iframe con viewport propio. `allow-scripts` y `allow-same-origin` permiten los eventos React en WebKit; el marco aloja únicamente JSX propio y nunca HTML del usuario ni documentos remotos. No es una frontera de seguridad para contenido no confiable. Formularios, popups y navegación superior siguen sin habilitarse. Replica las hojas de estilo y da un viewport propio de 390 px; el marco se escala al ancho disponible. El adaptador CX usa `VistaPreguntasCalificacion`, el mismo renderer de la captura pública, con respuestas en memoria, navegación, reinicio y cierre de simulación. No llama servicios de escritura ni finge una respuesta registrada. La autorización de contacto requiere el texto vigente publicado y no se inventa en el preview del borrador.


### Ilustración en CX

Las escenas `cxSurveyDesign` y `cxCampaignDistribution` provienen de la carpeta aprobada `ILUSTRACIONES/CX`. Se distribuyen como WebP de hasta 640 px, sin recortar ni recolorear. El registro central es la única fuente de rutas. Encuestas usa la cabecera institucional compartida; el editor conserva la cabecera operativa y usa una escena solo cuando no hay borrador. Campañas y Resultados usan escenas en vacíos legítimos; los errores conservan sus acciones de recuperación.

Las imágenes son decorativas, con `alt` vacío; ninguna cifra o instrucción depende de leer el dibujo. No se usan las escenas de dashboard con valores simulados junto a resultados reales. En móvil la cabecera ilustrada omite la escena para priorizar título y acción; los vacíos conservan su composición del kit.

### Marca en recorridos públicos (CX y Capacitaciones)

`CabeceraParticipante` recibe `marcaEmpresa` (nombre y URLs ya resueltas) y
`contexto`. Reserva una ranura estable, elige logo horizontal → principal y usa
`Marca` como respaldo si falta o falla la imagen. `LogoEmpresa` añade las props
opcionales `respaldo` y `prioridad`; sus consumidores existentes conservan las
iniciales y carga diferida. `ParticipanteLayout` adapta el DTO público y muestra
ABRIL360 en el pie. No obtiene la marca de la sesión del administrador.

Los reportes de comentarios reutilizan `IndicadorKpi`, `Panel`,
`BarrasClasificadas`, `LineaTemporal`, `Pill`, `TablaDatos`, `PanelLateral`,
`Campo`, `CampoTexto`, `Desplegable` y `Casilla`. Clasificación humana y evidencia
no son nuevas primitivas del kit: viven en `features/cx/resultados/`.

## 12. Botón de relleno, avisos flotantes y Ambiente (2026-12-11)

**Botón de relleno.** El relleno de marca es el turquesa profundo `--primary`
(`#008573`) con texto **blanco** (4,6:1; 5,6:1 al pasar el cursor; 6,9:1 al
pulsar). El turquesa claro sigue en `--brand-turquoise`/`--brand-sky` para
degradados y acentos sin texto: con él, el blanco da 2,5:1. La pareja correcta es
`bg-primary text-primary-foreground` o `bg-rel-accent text-rel-accent-foreground`;
un guardia en `nucleo.test.ts` rechaza texto oscuro sobre el relleno. La clase
`.boton-relleno` pone relieve, brillo al pasar el cursor (solo con puntero real y
sin `prefers-reduced-motion`), levantado de 1 px y hundido al pulsar. Va en
`@layer components` para no pisar el anillo de foco.

**Avisos flotantes (`toast`).** Flotan arriba al centro. Duración por tono, con
barra de cuenta atrás: éxito 4 s, información 5 s, atención 7 s, error 9 s; más
tiempo de lectura si el texto es largo y nunca menos de 10 s si trae un botón
(tope 15 s). Se detienen con el cursor o el foco encima y, en móvil, se quitan
deslizando hacia arriba. `duration` explícito manda. Qué va dónde: **el resultado
de una acción** («Se guardó», «No pudimos guardar») es un aviso flotante; **el
estado de la pantalla o del formulario** (un campo inválido, un módulo sin
acceso) es un `Aviso` en línea que se queda.

**Ambiente.** Capa decorativa con tokens detrás del contenido
(`shared/ui/ambiente/Ambiente.tsx` y las formas de `shared/ui/ambiente/formas.tsx`). Ver
`docs/design/ABRIL360_AMBIENT.md`.
