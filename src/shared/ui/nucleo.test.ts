import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

/**
 * Un componente por trabajo, y que siga siendo uno.
 *
 * ## Por qué esta prueba y no una convención escrita
 *
 * La convención ya estaba escrita y aun así el producto acumuló **tres
 * componentes muertos duplicados** —dos `ToastCard`, dos `ConfirmDialog`, dos
 * `SuperAdminLayout`— y **dos paginaciones**. No fue descuido de nadie: copiar un
 * componente para tocarlo sin romper lo de al lado es lo razonable en el momento,
 * y nada avisa después.
 *
 * Esto avisa. No impide crear un componente nuevo: impide que aparezca un SEGUNDO
 * componente para un trabajo que ya tiene el suyo, que es distinto.
 *
 * ## Psicosocial NO se migra
 *
 * Es el monolito inicial, funciona, y tocarlo no compra nada. La dirección es la
 * contraria: del monolito se **extrae** lo que el núcleo necesita y se replica
 * aquí; cuando el núcleo haya madurado, se decidirá qué conviene traer. Estas
 * reglas gobiernan el NÚCLEO y lo que se construye sobre él.
 *
 * ## Por qué la lista de pendientes está aquí dentro
 *
 * Congelar la deuda en una lista tiene una propiedad que un comentario no tiene:
 * **no puede crecer**. Cada archivo que se migra sale de la lista; cada archivo
 * nuevo que incumpla, falla. Una lista que solo mengua es una deuda que se paga;
 * un comentario es una deuda que se olvida.
 */

const RAIZ = join(process.cwd(), "src");

function archivos(directorio: string, acumulado: string[] = []): string[] {
  for (const entrada of readdirSync(directorio)) {
    const ruta = join(directorio, entrada);
    if (statSync(ruta).isDirectory()) {
      archivos(ruta, acumulado);
    } else if (/\.tsx?$/.test(entrada) && !/\.test\.tsx?$/.test(entrada)) {
      acumulado.push(ruta);
    }
  }
  return acumulado;
}

const TODOS = archivos(RAIZ);

/** Ruta relativa con barras normales: en Windows `sep` es `\` y la lista no. */
function comoRuta(absoluta: string): string {
  return relative(RAIZ, absoluta).split(sep).join("/");
}

/**
 * El fuente SIN comentarios.
 *
 * Hace falta, y no es cosmética: **cuatro veces** un guardia ha señalado un
 * comentario que explicaba justo la deuda que el guardia persigue. La primera
 * cazó la clase prohibida nombrada dentro de la explicación de por qué está
 * prohibida; la última, una sombra arbitraria citada dentro del comentario que
 * cuenta que se retiró.
 *
 * Cada vez se arregló reescribiendo el comentario, y eso es tratar el síntoma:
 * mientras el lector no distinga código de prosa, el siguiente que documente
 * bien su trabajo volverá a romper la prueba. Los guardias miran lo que el
 * navegador ejecuta, así que lo que leen es el código.
 */
function contenido(absoluta: string): string {
  return readFileSync(absoluta, "utf-8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^[ \t]*\/\/.*$/gm, "");
}

/**
 * El PERÍMETRO, en código y en un solo sitio.
 *
 * Estaba escrito dentro de la prueba de los botones porque nació ahí, y eso
 * tenía un coste: cada guardia nuevo lo volvía a escribir, y un perímetro
 * copiado es un perímetro que se va a desincronizar. Ahora lo comparten todos.
 *
 *   - **Las piezas base no cuentan.** `shared/ui`, `components/ui` y
 *     `components/common` SON el botón, el cajón, la tabla: dibujar un
 *     `<button>` es su trabajo.
 *   - **Psicosocial no cuenta.** No se migra.
 *   - **Todo lo demás cuenta**, incluidas las pantallas de superadmin que
 *     gestionan psicólogos: administran la plataforma, no son el instrumento.
 */
const esPiezaBase = (r: string) =>
  r.startsWith("shared/ui/") ||
  r.startsWith("components/ui/") ||
  r.startsWith("components/common/");

const esPsicosocial = (r: string) =>
  r.includes("/psicosocial/") ||
  r.startsWith("features/psicosocial/") ||
  [
    "pages/ReportesPsico.tsx",
    "pages/ReportesOficialesPsicoPage.tsx",
    "pages/ResponderEvaluacion.tsx",
    "layout/PsicologoLayout.tsx",
  ].includes(r);

/**
 * Herramientas internas: el catálogo del UI kit. MUESTRA los tokens (cajas,
 * botones y sombras en bruto, a propósito), así que contarlo como pantalla del
 * producto haría subir los topes por lo mismo que está enseñando.
 */
const esHerramientaInterna = (r: string) => r.startsWith("pages/dev/");

/** Lo que el perímetro vigila: ni pieza base ni Psicosocial ni herramienta interna. */
const DENTRO_DEL_PERIMETRO = TODOS.filter((ruta) => {
  const r = comoRuta(ruta);
  return !esPiezaBase(r) && !esPsicosocial(r) && !esHerramientaInterna(r);
});

describe("el núcleo es uno solo", () => {
  it("ningún componente tiene un gemelo con el mismo nombre", () => {
    // Es la forma que tomó el problema las tres veces: alguien copió el archivo
    // a su módulo, el original siguió evolucionando, y quedó una copia muerta
    // que el siguiente en llegar podía importar sin enterarse.
    const porNombre = new Map<string, string[]>();
    for (const ruta of TODOS) {
      if (comoRuta(ruta).startsWith("pages/")) continue;
      const nombre = ruta.split(sep).pop()!;
      // Solo los que exportan un componente: un `constants.ts` repetido por
      // módulo es normal y deseable.
      if (!/^[A-Z]/.test(nombre)) continue;
      porNombre.set(nombre, [...(porNombre.get(nombre) ?? []), comoRuta(ruta)]);
    }

    const gemelos = [...porNombre.entries()].filter(([, rutas]) => rutas.length > 1);
    expect(gemelos, `Hay componentes duplicados: ${JSON.stringify(gemelos)}`).toEqual([]);
  });

  it("la animación de entrada no deja un transform puesto al terminar", () => {
    // Con `forwards`/`both` el contenedor sigue transformado y los paneles y
    // diálogos `fixed` que lleva dentro dejan de cubrir la ventana.
    const css = readFileSync(join(RAIZ, "index.css"), "utf-8");
    const regla = /--animate-entrada:([^;]+);/.exec(css)?.[1] ?? "";
    expect(regla).toContain("backwards");
  });

  it("hay UNA paginación en el proyecto", () => {
    // Llegó a haber tres: `StandardPagination`, `SuperAdminPagination` y las
    // listas que no paginaban. Dos de ellas se veían distintas en pantallas
    // contiguas.
    const paginaciones = TODOS.filter((ruta) =>
      /Pagination\.tsx$/.test(ruta) && !comoRuta(ruta).startsWith("components/ui/")
    ).map(comoRuta);

    expect(paginaciones).toEqual(["components/common/StandardPagination.tsx"]);
  });

  /**
   * Pantallas que arman su tabla con las piezas crudas de shadcn en vez de
   * `TablaDatos`.
   *
   * **La lista está vacía, y eso es el final de esta deuda.** Empezó con
   * veinticuatro pantallas; la última —Psicólogos— salió el 2026-11-17. Se deja
   * aquí, vacía, porque la lista vacía es lo que convierte el guardia en una
   * regla: cualquier nombre que vuelva a aparecer aquí es una pantalla nueva
   * incumpliendo, no deuda heredada.
   */
  const TABLAS_SIN_MIGRAR: string[] = [];

  it("las tablas salen de TablaDatos, y la deuda no crece", () => {
    // `TablaDatos` y `Panel` SON la tabla de la casa, no consumidores suyos:
    // desde la homologacion no duplican los estilos de `components/ui/table`
    // sino que los consumen, que es justo lo que esta prueba quiere que pase.
    // Exentos por ser la implementacion, no por deber nada.
    const IMPLEMENTACION = ["shared/ui/TablaDatos.tsx", "shared/ui/Panel.tsx"];

    const crudas = TODOS.filter(
      (ruta) =>
        contenido(ruta).includes('from "@/components/ui/table"') &&
        !comoRuta(ruta).startsWith("components/ui/") &&
        !IMPLEMENTACION.includes(comoRuta(ruta))
    ).map(comoRuta);

    const nuevas = crudas.filter((r) => !TABLAS_SIN_MIGRAR.includes(r));
    expect(
      nuevas,
      "Usa `TablaDatos` de `@/shared/ui`: trae orden, paginación y la celda " +
        "principal enlazada, y es lo que hace que todas las tablas se lean igual."
    ).toEqual([]);

    // Y al revés: cuando una de la lista se migre, hay que sacarla de aquí. Sin
    // esto la lista se queda con nombres de pantallas que ya no incumplen y deja
    // de decir la verdad.
    const yaMigradas = TABLAS_SIN_MIGRAR.filter((r) => !crudas.includes(r));
    expect(
      yaMigradas,
      "Ya no usan la tabla cruda: bórralas de TABLAS_SIN_MIGRAR."
    ).toEqual([]);
  });

  /**
   * Pantallas que arman la tabla con `<table>` a mano, sin pasar por ninguna de
   * las dos piezas del sistema.
   *
   * El guardia de arriba no las veía: mira quién IMPORTA `@/components/ui/table`,
   * y estas no importan nada — escriben el marcado. Por eso la deuda medida era
   * de una pantalla cuando en realidad eran veinticuatro, y por eso en ellas
   * llegaron a convivir DIEZ `<thead>` distintos y VEINTIUNA combinaciones de
   * relleno para `<th>`.
   *
   * **Esta lista solo puede menguar**, igual que `TABLAS_SIN_MIGRAR`.
   */
  /**
   * Psicosocial escribe sus tablas a mano y **así se queda**.
   *
   * No es deuda: es el monolito inicial, funciona, está certificado, y la
   * dirección del proyecto es no tocarlo. Está separado de la deuda de verdad
   * para que el número no engañe. De las veinticuatro pantallas que escribían
   * `<table>` a mano, CATORCE son estas: contarlas como pendientes hacía
   * parecer que faltaba el triple de lo que falta.
   */
  const PSICOSOCIAL_NO_SE_MIGRA = [
    "components/ui/reportes/TablaDominios.tsx",
    "features/psicosocial/components/SociodemographicChartCard.tsx",
    "features/psicosocial/components/resultados/IndividualRiskTable.tsx",
    "pages/ReportesPsico.tsx",
    "pages/psicosocial/AplicacionDetallePage.tsx",
    "pages/psicosocial/AplicacionResultadosPage.tsx",
    "pages/psicosocial/AplicacionesBTPage.tsx",
    "pages/psicosocial/EmpresaAplicacionesPage.tsx",
    "pages/psicosocial/EmpresaAreasCargosPage.tsx",
    "pages/psicosocial/EmpresaEmpleadosPage.tsx",
    "pages/psicosocial/EmpresaPerfilPage.tsx",
    "pages/psicosocial/EmpresasPsicoPage.tsx",
    "pages/psicosocial/PsicoEmpleadoResultadosPage.tsx",
    "pages/psicosocial/PsicologoDashboardPage.tsx",
  ];

  /**
   * Tablas que NO son listados, y por eso no pasan por `TablaDatos`.
   *
   * `TablaDatos` resuelve un listado: filas homogéneas que se ordenan, se
   * paginan y se abren. Estas dos no lo son y forzarlas sería peor que
   * dejarlas:
   *
   *   - **La matriz de capacitaciones** es una tabla cruzada —una columna por
   *     curso, primera columna fija— donde las columnas las decide el dato, no
   *     el código.
   *   - **La previsualización de importación** muestra lo que va a pasar con
   *     cada fila de un archivo antes de confirmar. No se ordena ni se pagina:
   *     el orden ES el del archivo.
   *
   * Lo que sí se les exige está comprobado abajo: usar las piezas de tabla de
   * la casa. La excepción es «no es un listado», nunca «tengo mi propia
   * tabla».
   */
  const NO_SON_LISTADOS = [
    "pages/capacitaciones/CapacitacionesMatrizPage.tsx",
    "pages/capacitaciones/CapacitacionesParticipantesPage.tsx",
  ];

  /**
   * Quién puede escribir `<table>`. Esta lista solo puede menguar.
   *
   * El 2026-11-16 salieron ocho pantallas: las cuatro de CX, las tres de
   * superadministración y la selección de asignación. Para que pudieran salir
   * hubo que ampliar `TablaDatos` con lo que les faltaba —paginación del
   * servidor, paginación por cursor, tarjetas en móvil, estado de carga y
   * estado vacío—, que es exactamente la razón por la que no se habían
   * migrado antes.
   *
   * Lo que queda no es deuda pendiente: es Psicosocial, que no se migra, y dos
   * tablas que no son listados.
   */
  const TABLAS_A_MANO = [...PSICOSOCIAL_NO_SE_MIGRA, ...NO_SON_LISTADOS];

  it("nadie escribe una tabla a mano, y esa deuda tampoco crece", () => {
    // `shared/ui/TablaDatos.tsx` es el único sitio donde `<table>` es correcto:
    // es la tabla. `components/ui/table.tsx` no aparece porque define `<table>`
    // dentro del propio componente.
    const IMPLEMENTACION = ["shared/ui/TablaDatos.tsx", "components/ui/table.tsx"];

    const aMano = TODOS.filter((ruta) => contenido(ruta).includes("<table"))
      .map(comoRuta)
      .filter((r) => !IMPLEMENTACION.includes(r));

    const nuevas = aMano.filter((r) => !TABLAS_A_MANO.includes(r));
    expect(
      nuevas,
      "No escribas `<table>`: usa `TablaDatos` de `@/shared/ui`, o las " +
        "primitivas de `@/components/ui/table` si la tabla no es un listado."
    ).toEqual([]);

    const yaMigradas = TABLAS_A_MANO.filter((r) => !aMano.includes(r));
    expect(
      yaMigradas,
      "Ya no escriben la tabla a mano: bórralas de TABLAS_A_MANO."
    ).toEqual([]);
  });

  it("lo que no es listado usa igualmente las piezas de tabla de la casa", () => {
    // Que una tabla no sea un listado la exime de `TablaDatos`, no de verse
    // como el resto del producto. Sin esto, «no es un listado» se convierte en
    // la puerta por la que vuelve a entrar un `<thead>` propio.
    const sinPiezas = NO_SON_LISTADOS.filter((ruta) => {
      const texto = contenido(join(RAIZ, ...ruta.split("/")));
      return !/TablaHead|TableHeader|@\/components\/ui\/table/.test(texto);
    });
    expect(
      sinPiezas,
      "Usa `TablaHead` / `TablaBody` de `@/shared/ui/Panel` o las primitivas " +
        "de `@/components/ui/table`: el encabezado y las filas son los mismos."
    ).toEqual([]);
  });

  /**
   * El significado no se dice con color crudo.
   *
   * `bg-red-50` es un color; `bg-danger-subtle` es un significado. La
   * diferencia no es de estilo: el token cambia en modo oscuro y el color
   * crudo no. Un aviso de error escrito con `bg-red-50 text-red-700` se queda
   * en rosa claro con texto rojo oscuro sobre una página oscura, y deja de
   * leerse justo cuando más falta hace.
   *
   * Solo entran aquí las familias SEMÁNTICAS —rojo, ámbar, verde…—, que son
   * las que dicen «esto va bien» o «esto va mal» y para las que existe un
   * token. El gris (`slate-*`) es una deuda aparte y mucho mayor, con su
   * propia lista pendiente.
   */
  const COLOR_CRUDO = /(?:bg|text|border|ring|divide)-(?:red|rose|emerald|amber|green|yellow|orange)-\d{2,3}/;

  /** Solo puede menguar. */
  /* `ToastCard` salió de esta lista el 2026-11-18. Era el último que quedaba
     fuera de `components/ui` y de Psicosocial, y era el peor sitio donde
     estar: la pieza que dice si algo funcionó o falló tenía su propio sistema
     de color —emerald, amber, rose, sky, más una sombra tintada a mano por
     tono— y `bg-white/95` con texto casi negro encima, que en tema oscuro es
     una caja blanca sobre una página oscura. */
  const COLOR_CRUDO_PENDIENTE = [
    "components/ui/cargos/ListaCargos.tsx",
    "components/ui/evaluaciones/BienvenidaUsuario.tsx",
    "components/ui/evaluaciones/EvaluacionesPendientes.tsx",
    "components/ui/evaluaciones/ListaEvaluaciones.tsx",
    "components/ui/preguntas/ListaPreguntas.tsx",
    "components/ui/preguntas/PreguntaSemaforo.tsx",
    "components/ui/reportes/TablaDominios.tsx",
    "components/ui/usuarios/FormularioUsuario.tsx",
    "components/ui/usuarios/ListaUsuarios.tsx",
    "features/psicosocial/components/SociodemographicDashboardSection.tsx",
    "features/psicosocial/components/aplicaciones/ApplicationLinkModal.tsx",
    "features/psicosocial/components/empleado/EmployeeProfileHeader.tsx",
    "features/psicosocial/components/resultados/IndividualRiskTable.tsx",
    "pages/ReportesOficialesPsicoPage.tsx",
    "pages/ReportesPsico.tsx",
    "pages/ResponderEvaluacion.tsx",
    "pages/SolicitarRecuperacionClave.tsx",
    "pages/psicosocial/AplicacionDetallePage.tsx",
    "pages/psicosocial/AplicacionResultadosPage.tsx",
    "pages/psicosocial/AplicacionesBTPage.tsx",
    "pages/psicosocial/EmpresaAplicacionesPage.tsx",
    "pages/psicosocial/EmpresaAreasCargosPage.tsx",
    "pages/psicosocial/EmpresaEmpleadosPage.tsx",
    "pages/psicosocial/EmpresaPerfilPage.tsx",
    "pages/psicosocial/EmpresasPsicoPage.tsx",
    "pages/psicosocial/PsicoEmpleadoInformesPage.tsx",
    "pages/psicosocial/PsicoEmpleadoPerfilPage.tsx",
    "pages/psicosocial/PsicoEmpleadoRespuestasPage.tsx",
    "pages/psicosocial/PsicoEmpleadoResultadosPage.tsx",
    "pages/psicosocial/PsicologoDashboardPage.tsx",
    "pages/psicosocial/PsicologoPerfilPage.tsx",
  ];

  it("el estado no se dice con color crudo, y esa deuda tampoco crece", () => {
    const crudos = TODOS.filter((ruta) => COLOR_CRUDO.test(contenido(ruta))).map(comoRuta);

    const nuevos = crudos.filter((r) => !COLOR_CRUDO_PENDIENTE.includes(r));
    expect(
      nuevos,
      "Usa los tokens semánticos (`success`, `warning`, `danger`, `info`) o " +
        "`Pill` / `Aviso`: el color crudo de Tailwind no tiene modo oscuro."
    ).toEqual([]);

    const yaLimpios = COLOR_CRUDO_PENDIENTE.filter((r) => !crudos.includes(r));
    expect(
      yaLimpios,
      "Ya no usan color crudo: bórralos de COLOR_CRUDO_PENDIENTE."
    ).toEqual([]);
  });

  /**
   * El gris crudo, que es la otra mitad de la misma deuda.
   *
   * Va aparte de `COLOR_CRUDO` porque el gris no dice nada: no hay un «gris
   * semántico». Es el color del texto, del borde y de la superficie, o sea
   * justo lo que los tokens de la casa resuelven —`foreground`,
   * `foreground-soft`, `muted-foreground`, `border`, `surface-subtle`—. Una
   * pantalla que escribe `text-slate-600` a mano no es que use otro gris: es
   * que no participa del sistema.
   *
   * El prefijo `(?:^|[^a-z-])` no es cosmético: sin él, `-translate-y-1/2`
   * contiene «slate-» y cualquier medida de esta deuda sale inflada. La
   * primera cuenta de este proyecto dio 1.238 por ese motivo.
   */
  const GRIS_CRUDO =
    /(?:^|[^a-z-])(?:bg|text|border|ring|divide|from|to|via|shadow|placeholder|outline|accent|caret|fill|stroke)-slate-\d{2,3}/;

  /**
   * Solo puede menguar.
   *
   * Desde el 2026-11-17 la lista ES exactamente el perímetro de Psicosocial,
   * sin una sola excepción fuera: la última que quedaba —Psicólogos— salió con
   * la homologación de esa pantalla. Ahí no se migra nada, así que cualquier
   * archivo NUEVO en esta lista es una pantalla del resto del producto
   * escribiendo su propio gris otra vez.
   */
  const GRIS_CRUDO_PENDIENTE = [
    "features/psicosocial/components/SociodemographicChartCard.tsx",
    "features/psicosocial/components/SociodemographicDashboardSection.tsx",
    "features/psicosocial/components/aplicaciones/ApplicationLinkModal.tsx",
    "features/psicosocial/components/empleado/EmployeeInfoCards.tsx",
    "features/psicosocial/components/empleado/EmployeeProfileHeader.tsx",
    "features/psicosocial/components/empleado/InfoField.tsx",
    "features/psicosocial/components/participantes/ParticipantNameLink.README.tsx",
    "features/psicosocial/components/resultados/IndividualRiskTable.tsx",
    "features/psicosocial/components/sociodemografia/SociodemografiaFields.tsx",
    "layout/PsicologoLayout.tsx",
    "pages/ReportesOficialesPsicoPage.tsx",
    "pages/ReportesPsico.tsx",
    "pages/psicosocial/AplicacionDetallePage.tsx",
    "pages/psicosocial/AplicacionResultadosPage.tsx",
    "pages/psicosocial/AplicacionesBTPage.tsx",
    "pages/psicosocial/EmpresaAplicacionesPage.tsx",
    "pages/psicosocial/EmpresaAreasCargosPage.tsx",
    "pages/psicosocial/EmpresaEmpleadosPage.tsx",
    "pages/psicosocial/EmpresaPerfilPage.tsx",
    "pages/psicosocial/EmpresasPsicoPage.tsx",
    "pages/psicosocial/PsicoEmpleadoInformesPage.tsx",
    "pages/psicosocial/PsicoEmpleadoPerfilPage.tsx",
    "pages/psicosocial/PsicoEmpleadoRespuestasPage.tsx",
    "pages/psicosocial/PsicoEmpleadoResultadosPage.tsx",
    "pages/psicosocial/PsicologoPerfilPage.tsx",
  ];

  /**
   * Texto sobre el turquesa o el verde de éxito: tinta de la casa, nunca blanco.
   *
   * Blanco sobre el turquesa de marca da 2,5:1 y sobre el verde de éxito 3,2:1;
   * la tinta (`primary-foreground`, `success-foreground`) da 6,6:1. Lo detectó
   * una auditoría de contraste sobre el catálogo: los chips de filtro
   * seleccionados y los pasos de la ruta de aprendizaje llevaban `text-white`.
   * Psicosocial no cuenta: no se migra.
   */
  it("el texto sobre turquesa o verde de éxito usa la tinta, no el blanco", () => {
    const sobreTurquesa =
      /bg-(?:rel-)?(?:primary|success|accent)(?![-/\w])[^"']*text-white(?![-/\w])|text-white(?![-/\w])[^"']*bg-(?:rel-)?(?:primary|success|accent)(?![-/\w])/;
    const culpables = TODOS.filter((ruta) => {
      const r = comoRuta(ruta);
      return !esPsicosocial(r) && sobreTurquesa.test(contenido(ruta));
    }).map(comoRuta);
    expect(
      culpables,
      "Usa `text-rel-primary-foreground` o `text-success-foreground`: el blanco no contrasta con estos fondos."
    ).toEqual([]);
  });

  it("el gris sale de los tokens, y esa deuda tampoco crece", () => {
    const grises = TODOS.filter((ruta) => GRIS_CRUDO.test(contenido(ruta))).map(comoRuta);

    const nuevos = grises.filter((r) => !GRIS_CRUDO_PENDIENTE.includes(r));
    expect(
      nuevos,
      "Usa los tokens de la casa (`foreground`, `foreground-soft`, " +
        "`muted-foreground`, `border`, `surface-subtle`). Sobre fondo oscuro, " +
        "blanco con opacidad."
    ).toEqual([]);

    const yaLimpios = GRIS_CRUDO_PENDIENTE.filter((r) => !grises.includes(r));
    expect(
      yaLimpios,
      "Ya no usan gris crudo: bórralos de GRIS_CRUDO_PENDIENTE."
    ).toEqual([]);
  });

  /**
   * Etiqueta, campo y error: UNA pieza.
   *
   * Había OCHO componentes locales llamados `Field` o `Campo`, uno por
   * pantalla. No se parecían: uno envolvía al hijo en el `<label>` —lo que
   * convierte una lista de opciones entera en el área de clic de la etiqueta—,
   * otros usaban `htmlFor`, unos marcaban lo obligatorio y otros no, y **casi
   * todos pintaban el error como un párrafo rojo suelto**, sin relación con el
   * campo: quien usa lector de pantalla no recibía el motivo del rechazo.
   *
   * Es el mismo patrón que trajo los dos `ToastCard` y los dos
   * `ConfirmDialog`, con una diferencia: un campo de formulario se escribe
   * decenas de veces por pantalla, así que la divergencia se multiplica más
   * rápido que en cualquier otra pieza.
   *
   * Los cuatro que quedan son de Psicosocial y **ahí se quedan**, por lo mismo
   * que todo lo demás de Psicosocial. Solo puede menguar.
   */
  const CAMPO_LOCAL_PENDIENTE = [
    "pages/psicosocial/AplicacionDetallePage.tsx",
    "pages/psicosocial/EmpresaAreasCargosPage.tsx",
    "pages/psicosocial/EmpresaEmpleadosPage.tsx",
    "pages/psicosocial/EmpresaPerfilPage.tsx",
  ];

  it("el campo de formulario tiene UNA definición, y esa deuda tampoco crece", () => {
    const IMPLEMENTACION = ["shared/ui/Campo.tsx"];

    const locales = TODOS.filter((ruta) => /\bfunction (Field|Campo)\s*\(/.test(contenido(ruta)))
      .map(comoRuta)
      .filter((r) => !IMPLEMENTACION.includes(r));

    const nuevos = locales.filter((r) => !CAMPO_LOCAL_PENDIENTE.includes(r));
    expect(
      nuevos,
      "Usa `Campo` de `@/shared/ui/Campo`: enlaza la etiqueta con `htmlFor` y " +
        "—esto es lo que no se puede dejar a cada pantalla— asocia el error al " +
        "campo con `aria-invalid` y `aria-describedby`."
    ).toEqual([]);

    const yaMigrados = CAMPO_LOCAL_PENDIENTE.filter((r) => !locales.includes(r));
    expect(
      yaMigrados,
      "Ya no definen su propio campo: bórralos de CAMPO_LOCAL_PENDIENTE."
    ).toEqual([]);
  });

  /**
   * El campo de contraseña tiene su propio interruptor, y también es uno.
   *
   * Estaba escrito a mano en cuatro pantallas y ninguna declaraba
   * `aria-pressed`, así que el ojo de mostrar/ocultar no era un interruptor
   * para un lector de pantalla: era un botón que cambiaba de nombre. Tres de
   * las cuatro ya usan `EntradaClave`; la que falta es de Psicosocial.
   */
  const CLAVE_LOCAL_PENDIENTE = ["pages/psicosocial/PsicologoPerfilPage.tsx"];

  it("el campo de contraseña tiene UNA definición", () => {
    const IMPLEMENTACION = ["shared/ui/EntradaClave.tsx"];

    const locales = TODOS.filter((ruta) => contenido(ruta).includes("EyeOff"))
      .map(comoRuta)
      .filter((r) => !IMPLEMENTACION.includes(r));

    const nuevos = locales.filter((r) => !CLAVE_LOCAL_PENDIENTE.includes(r));
    expect(
      nuevos,
      "Usa `EntradaClave` de `@/shared/ui/EntradaClave`: el interruptor se " +
        "anuncia con `aria-pressed` y el icono y el relleno van juntos."
    ).toEqual([]);

    const yaMigrados = CLAVE_LOCAL_PENDIENTE.filter((r) => !locales.includes(r));
    expect(
      yaMigrados,
      "Ya no dibujan su propio ojo: bórralos de CLAVE_LOCAL_PENDIENTE."
    ).toEqual([]);
  });

  /**
   * Las esquinas tienen SIETE radios, y no un octavo.
   *
   * Esta es la medida que mejor explica la queja de fondo —«muchos
   * comportamientos distintos, tablas distintas, secciones, listas»—: el
   * producto usaba **veinticuatro** radios de esquina diferentes. No
   * veinticuatro estilos: veinticuatro numeros, varios de ellos a 2 px uno de
   * otro. `rounded-2xl` (20 px) y `rounded-3xl` (24 px) convivian 370 y 104
   * veces, y entre medias habia `[22px]`, `[24px]`, `[26px]`, `[28px]`,
   * `[30px]` y `[2rem]`.
   *
   * Dos esquinas a 2 px una de otra no se distinguen de una en una. Lado a
   * lado si, y es exactamente lo que se percibe como «esto no esta terminado»
   * sin poder senalar por que.
   *
   * La escala, por papel y de mayor a menor:
   *
   *   - **2xl** (20 px) la caja de contenido: tarjeta, panel, dialogo.
   *   - **xl** (16 px) una caja dentro de otra caja.
   *   - **lg** (14 px) el control: campo, boton, azulejo. Es `--radius`.
   *   - **md** (12 px) y **sm** (10 px) lo pequeno: etiqueta, chip.
   *   - **xs** (5 px) la casilla de verificacion. Se creo el 2026-11-17 por el
   *     unico radio a mano que quedaba en una pieza base: con `sm`, una caja
   *     de 16 px se ve casi redonda.
   *   - **full** pildora y avatar.
   *
   * `rel-control`, `rel-card` y `rel-panel` son los mismos tres valores con
   * nombre por papel; `[var(--...)]` es un token y tambien vale. Lo que no
   * vale es un numero.
   *
   * El 2026-11-17 se plegaron 31 esquinas en 10 archivos. Lo que queda en la
   * lista es Psicosocial, que no se migra.
   */
  const RADIO_FUERA_DE_ESCALA_PENDIENTE = [
    "features/psicosocial/components/WebDirectBulkUploadModal.tsx",
    "features/psicosocial/components/WebDirectSetupCard.tsx",
    "features/psicosocial/components/aplicaciones/ApplicationLinkModal.tsx",
    "features/psicosocial/components/empleado/EmployeeInfoCards.tsx",
    "features/psicosocial/components/empleado/EmployeeProfileHeader.tsx",
    "features/psicosocial/components/resultados/IndividualRiskTable.tsx",
    "features/psicosocial/web-direct/WebDirectConditionalQuestionScreen.tsx",
    "features/psicosocial/web-direct/WebDirectContentFrame.tsx",
    "features/psicosocial/web-direct/WebDirectIdentificationScreen.tsx",
    "features/psicosocial/web-direct/WebDirectQuestionScreen.tsx",
    "features/psicosocial/web-direct/WebDirectWelcomeScreen.tsx",
    "pages/ReportesOficialesPsicoPage.tsx",
    "pages/ReportesPsico.tsx",
    "pages/psicosocial/AplicacionDetallePage.tsx",
    "pages/psicosocial/AplicacionResultadosPage.tsx",
    "pages/psicosocial/AplicacionesBTPage.tsx",
    "pages/psicosocial/EmpresaAplicacionesPage.tsx",
    "pages/psicosocial/EmpresaAreasCargosPage.tsx",
    "pages/psicosocial/EmpresaEmpleadosPage.tsx",
    "pages/psicosocial/EmpresaPerfilPage.tsx",
    "pages/psicosocial/EmpresasPsicoPage.tsx",
    "pages/psicosocial/PsicoEmpleadoPerfilPage.tsx",
    "pages/psicosocial/PsicoEmpleadoRespuestasPage.tsx",
    "pages/psicosocial/PsicoEmpleadoResultadosPage.tsx",
    "pages/psicosocial/PsicologoDashboardPage.tsx",
    "pages/psicosocial/WebDirectPublicPage.tsx",
  ];

  it("las esquinas salen de la escala, y no aparece un radio nuevo", () => {
    const ESCALA = new Set([
      "none", "xs", "sm", "md", "lg", "xl", "2xl", "full",
      "rel-control", "rel-card", "rel-panel",
    ]);
    // `rounded-r-`, `rounded-tl-` y demas llevan lado: son la misma escala
    // aplicada a una esquina, y el valor va detras del lado.
    const RADIO = /\brounded-(?!r-|l-|t-|b-|tl-|tr-|bl-|br-)([a-z0-9[\].rem%px()-]+)/g;
    const culpables: string[] = [];

    for (const ruta of TODOS) {
      const malos = [...contenido(ruta).matchAll(RADIO)]
        .map((m) => m[1])
        // Un token con nombre es una decision del sistema, no un numero.
        /* `[var(--x)]` en la v3 y `(--x)` en la v4: las dos formas son la
           misma variable, y las dos son una decision del sistema. */
        .filter((v) => !ESCALA.has(v) && !v.startsWith("[var(") && !v.startsWith("(--"));
      if (malos.length) culpables.push(comoRuta(ruta));
    }

    const nuevos = culpables.filter((r) => !RADIO_FUERA_DE_ESCALA_PENDIENTE.includes(r));
    expect(
      nuevos,
      "La escala es 2xl · xl · lg · md · sm · xs · full. Un radio nuevo no se " +
        "distingue del de al lado de uno en uno, pero lado a lado es justo lo " +
        "que se ve como «sin terminar»."
    ).toEqual([]);

    const yaEnEscala = RADIO_FUERA_DE_ESCALA_PENDIENTE.filter((r) => !culpables.includes(r));
    expect(
      yaEnEscala,
      "Ya estan en la escala: borralos de RADIO_FUERA_DE_ESCALA_PENDIENTE."
    ).toEqual([]);
  });

  /**
   * Un control nunca lleva la esquina de una caja de contenido.
   *
   * La escala cerrada no basta por si sola: dos pantallas pueden estar las dos
   * dentro de la escala y aun asi dibujar el MISMO campo distinto. Es lo que
   * pasaba en las tres pantallas de acceso —entrar, pedir clave nueva,
   * cambiarla—: el campo y el boton iban a 20 px, el radio de una tarjeta,
   * mientras los mismos componentes en el resto del producto van a 14 px. El
   * alto (`h-14`) si es una decision de enfasis legitima en una pantalla de
   * entrada, y se queda; la esquina no, porque no enfatiza nada: solo hace que
   * el campo no se reconozca como el mismo campo.
   *
   * `2xl`, `xl` y `rel-panel`/`rel-card` son radios de CAJA. Un control usa
   * `lg` —es `--radius`, el token que lleva ese nombre justamente por esto—,
   * o `md`/`sm`/`xs` si es mas pequeno, o `full` si es una pildora.
   */
  const CONTROL_CON_RADIO_DE_CAJA_PENDIENTE = [
    "features/psicosocial/components/WebDirectSetupCard.tsx",
    "pages/ReportesOficialesPsicoPage.tsx",
    "pages/psicosocial/AplicacionDetallePage.tsx",
    "pages/psicosocial/EmpresaEmpleadosPage.tsx",
    "pages/psicosocial/EmpresasPsicoPage.tsx",
    "pages/psicosocial/PsicoEmpleadoInformesPage.tsx",
  ];

  it("ningun control lleva el radio de una caja de contenido", () => {
    // Solo las piezas de la casa —`Input`, `Button`, `Textarea`,
    // `SelectTrigger`—, y no un `<button>` a mano. La diferencia no es de
    // forma, es de que cosa es: un `<button>` escrito a mano suele ser una
    // TARJETA entera que se puede pulsar —una opcion de una lista de roles,
    // por ejemplo—, y una tarjeta pulsable sigue siendo una tarjeta, con su
    // esquina de tarjeta. Los `<button>` a mano ya los cuenta y los tapa
    // `TOPE_BOTONES_A_MANO`.
    //
    // `[^<]` y no `[^<>]`: un `onClick={() => ...}` antes de `className`
    // lleva un `>` dentro, y con `[^<>]` la prueba se saltaba en silencio
    // todo control que tuviera uno. `[^<]` no puede cruzar a otra etiqueta,
    // porque toda etiqueta empieza por `<`.
    //
    // Sin bandera `g`, y a proposito: un `RegExp` global guarda `lastIndex`
    // entre llamadas a `test`, asi que reutilizado en un filtro se salta
    // archivos alternos. Esta prueba nacio con ese fallo y daba once culpables
    // donde hay trece.
    const CONTROL =
      /<(?:Input|Button|Textarea|SelectTrigger)\b[^<]{0,600}?\brounded-(?:2xl|3xl|rel-panel|rel-card)\b/;
    const culpables = TODOS.filter((ruta) => CONTROL.test(contenido(ruta))).map(comoRuta);

    const nuevos = culpables.filter((r) => !CONTROL_CON_RADIO_DE_CAJA_PENDIENTE.includes(r));
    expect(
      nuevos,
      "El campo y el boton usan `rounded-lg`. Si hace falta mas presencia, " +
        "sube el alto, no la esquina: la esquina es lo que hace que se " +
        "reconozca como el mismo control que en el resto del producto."
    ).toEqual([]);

    const yaLimpios = CONTROL_CON_RADIO_DE_CAJA_PENDIENTE.filter(
      (r) => !culpables.includes(r)
    );
    expect(
      yaLimpios,
      "Ya usan radio de control: borralos de CONTROL_CON_RADIO_DE_CAJA_PENDIENTE."
    ).toEqual([]);
  });

  /**
   * Un solo nombre por radio.
   *
   * La escala de esquinas se cerró en siete VALORES y seguía teniendo **once
   * nombres**, porque tres de ellos estaban escritos dos veces:
   *
   *   - `rounded-lg` === `rounded-rel-control` (las dos valen `--radius`)
   *   - `rounded-xl` === `rounded-rel-card` (las dos valen `--radius-lg`)
   *   - `rounded-2xl` === `rounded-rel-panel` (las dos valen `--radius-xl`)
   *
   * Y **86 sitios del perímetro usaban la segunda forma**. El efecto no es
   * estético, es que nadie podía saber leyendo el código si dos cajas tenían
   * la misma esquina: se veían iguales en pantalla y distintas en el fuente.
   * El guardia anterior de esto tuvo que listar las dos ortografías, que es la
   * señal de que el problema estaba en los nombres y no en los valores.
   *
   * Se queda el nombre que dice el PAPEL —control, caja, panel—. El genérico
   * no dice nada: `lg` es grande respecto de nada. `md` y `sm` se quedan donde
   * están porque son derivados (`--radius` menos 2 y 4 px) y no tienen nombre
   * de papel.
   */
  it("en el perímetro, el radio se escribe por su papel", () => {
    const culpables = DENTRO_DEL_PERIMETRO.filter((ruta) =>
      /\brounded-(?:lg|xl|2xl)\b/.test(contenido(ruta))
    ).map(comoRuta);

    expect(
      culpables,
      "Usa `rounded-rel-control`, `rounded-rel-card` o `rounded-rel-panel`. " +
        "Valen lo mismo que `lg`, `xl` y `2xl`, y encima dicen de qué son."
    ).toEqual([]);
  });

  /**
   * El relieve sale del sistema, no de las utilidades genéricas.
   *
   * El perímetro usaba seis sombras: `shadow-xs` (22 veces), `shadow-card`,
   * `shadow-floating`, `shadow-lg`, `shadow-xl` y `shadow-none`. Tres de ellas
   * son de Tailwind y **no son versiones más pequeñas de la de la casa: son
   * negras**. La del producto va tintada de azul —`rgba(12, 22, 44, …)`—, así
   * que veintidós cajas proyectaban una sombra gris en un producto cuya sombra
   * es azul. Es el mismo problema que el gris crudo, en otra propiedad.
   *
   * Quedan tres: la caja que se levanta, la cosa que flota y nada.
   */
  it("el relieve del perímetro sale de los tokens de la casa", () => {
    /* El `(?<!-)` es lo que distingue el relieve de una CAJA de la sombra de
       un TEXTO: el `drop-shadow-[…]` del titular de la pantalla de entrada es
       legítimo y no es una elevación. Sin él, el guardia señalaba esa línea y
       daba la cifra mal, que es la tercera vez que una medida mía cuenta algo
       que no era. */
    const PERMITIDAS = new Set([
      "shadow-rel-card",
      "shadow-rel-floating",
      "shadow-rel-soft",
      "shadow-none",
    ]);

    /* `lib/utils.ts` es donde los nombres se DECLARAN, no donde se usan: ahi
       `shadow-sm` es la clave del grupo que `cn` ensena a `tailwind-merge`, para
       que `shadow-none` pueda quitarle el relieve a una pieza. Sin esta
       excepcion el guardia llama clase a una clave de configuracion. */
    const DECLARA_LOS_NOMBRES = "lib/utils.ts";

    const culpables: string[] = [];
    for (const ruta of DENTRO_DEL_PERIMETRO) {
      if (comoRuta(ruta) === DECLARA_LOS_NOMBRES) continue;
      const sobra = [...contenido(ruta).matchAll(/(?<!-)\bshadow(?:-[^\s"'`{}]+)?/g)]
        .map((coincidencia) => coincidencia[0])
        .filter((clase) => !PERMITIDAS.has(clase));
      if (sobra.length > 0) {
        culpables.push(`${comoRuta(ruta)}: ${[...new Set(sobra)].join(", ")}`);
      }
    }

    expect(
      culpables,
      "Usa `shadow-rel-card` (una caja que se levanta de la página) o " +
        "`shadow-rel-floating` (algo que flota encima). Las de Tailwind son " +
        "negras y las de la casa van tintadas de azul."
    ).toEqual([]);
  });

  /**
   * La caja tiene UNA definición y el aire por dentro tres valores.
   *
   * 66 cajas dibujadas a mano en **47 formas distintas**: casi cada caja era
   * su propia caja. Y lo que divergía no era el color ni el radio —esos ya
   * estaban cerrados—, era lo que se nota al poner dos cajas una al lado de la
   * otra: el aire por dentro, en siete valores (`p-2`, `p-3`, `p-4`, `p-5`,
   * `p-6`, `p-8` y ninguno).
   *
   * Ahora son tres —ajustado, normal, amplio— y los decide el PAPEL de la
   * caja, no quien la escribe: un panel de página, una caja dentro de un panel
   * y una fila de lista no necesitan el mismo aire, y por eso el papel trae
   * radio, relieve y aire juntos. Elegirlos por separado es como se llega a 47
   * formas.
   *
   * Dos excepciones medidas y documentadas: la fila del aviso (`px-4 py-3`) y
   * el menú desplegable de asignaciones (`p-2`), que no es una caja de
   * contenido sino algo que flota.
   */
  /* Dos excepciones mas desde que el patron ve `bg-card` y `bg-white`, y
     ninguna es una caja de contenido: `px-8 py-3` es el sello de ANULADA
     girado sobre la hoja de la constancia, donde el aire es tipografico,
     y `p-3.5` es un recuadro pequeno sobre el encabezado oscuro. */
  const AIRE_DE_CAJA = new Set([
    "p-4", "p-5", "p-6", "", "px-4 py-3", "p-2", "px-8 py-3", "p-3.5",
  ]);

  it("el aire de la caja sale de tres valores", () => {
    const CAJA = /className=(?:"|\{`)([^"`]*\brounded-rel-(?:card|panel)\b[^"`]*\bborder\b[^"`]*\bbg-(?:(?:rel-)?surface|card|white)\b[^"`]*)(?:"|`\})/g;

    const fuera: string[] = [];
    for (const ruta of DENTRO_DEL_PERIMETRO) {
      const texto = contenido(ruta);
      for (const [, clases] of texto.matchAll(CAJA)) {
        const aire = clases
          .split(/\s+/)
          .filter((c) => /^p[xy]?-\S/.test(c))
          .sort()
          .join(" ");
        if (!AIRE_DE_CAJA.has(aire)) fuera.push(`${comoRuta(ruta)}: ${aire}`);
      }
    }

    expect(
      fuera,
      "Usa `Caja` de `@/shared/ui/Caja` y deja que el papel decida el aire, " +
        "o quédate en `p-4` / `p-5` / `p-6`."
    ).toEqual([]);
  });

  /**
   * Cuántas cajas quedan dibujadas a mano.
   *
   * El tope solo puede bajar, como el de los botones. No obliga a migrar nada
   * de golpe; obliga a que ninguna pantalla nueva añada la caja número 67.
   */
  // 66 -> 2 el 2026-11-18, y 2 -> 9 el 2026-11-19 SIN que haya vuelto
  // ninguna deuda: el patron no veia una caja dibujada con `bg-card` o
  // `bg-white`, y habia doce. Seis eran cajas de verdad y ya piden la
  // pieza; las otras seis entran ahora en la cuenta y son legitimas:
  //
  //   - La hoja de la constancia y su sello de ANULADA: el papel es
  //     blanco, y esa hoja se imprime.
  //   - Tres recuadros de la barra lateral y uno del panel oscuro de la
  //     entrada: son veladuras sobre una superficie oscura permanente,
  //     no cajas sobre una pagina.
  //   - El recuadro del encabezado oscuro de recursos, por lo mismo.
  //
  // Mas las dos de siempre: la fila del aviso y el menu que flota.
  // La cifra subio porque mejoro el instrumento, no porque empeorara el
  // producto. Desde aqui solo puede bajar.
  const TOPE_CAJAS_A_MANO = 9;

  it("las cajas a mano no aumentan", () => {
    const CAJA = /className=(?:"|\{`)[^"`]*\brounded-rel-(?:card|panel)\b[^"`]*\bborder\b[^"`]*\bbg-(?:(?:rel-)?surface|card|white)\b[^"`]*(?:"|`\})/g;
    const cuenta = DENTRO_DEL_PERIMETRO.reduce(
      (suma, ruta) => suma + (contenido(ruta).match(CAJA) ?? []).length,
      0
    );

    expect(
      cuenta,
      `Hay ${cuenta} cajas dibujadas a mano y el tope es ${TOPE_CAJAS_A_MANO}. ` +
        "Usa `Caja` de `@/shared/ui/Caja`: trae el radio, el relieve y el aire " +
        "del papel que le toque."
    ).toBeLessThanOrEqual(TOPE_CAJAS_A_MANO);
  });

  /**
   * La pantalla vacía tiene UNA implementación, y vive en la casa.
   *
   * Había dos, y la medida de por qué importaba estaba a la vista: las doce
   * pantallas de Capacitaciones tenían su vacío ilustrado y ninguna de CX,
   * superadmin o evaluaciones lo tenía. No por descuido —la pieza buena vivía
   * en `features/capacitaciones/components/EstadoPantalla.tsx`, y escribir
   * `import … from "@/features/capacitaciones/…"` en una pantalla de CX es
   * algo que nadie quiere escribir—. Dos pantallas de evaluaciones lo
   * escribieron igual, que es la otra forma de pagarlo.
   *
   * Y a la vez la casa tenía `IllustratedEmptyState`, bien colocado y usado
   * por nadie. Por eso un producto con 75 ilustraciones producidas las
   * mostraba en un solo módulo: no faltaban dibujos, faltaba que la pieza
   * estuviera donde se pudiera coger.
   *
   * Ahora hay una implementación en `shared/ui/EstadoVacio.tsx`; el nombre de
   * Capacitaciones y el documentado por el sistema de ilustración delegan en
   * ella.
   */
  it("la pantalla vacía tiene UNA implementación", () => {
    const IMPLEMENTACION = "shared/ui/EstadoVacio.tsx";
    const definen = TODOS.filter((ruta) =>
      /export function (?:EstadoVacio|SinDatos|SinResultados)\b/.test(contenido(ruta))
    ).map(comoRuta);

    expect(
      definen.filter((r) => r !== IMPLEMENTACION),
      "Usa `EstadoVacio` de `@/shared/ui/EstadoVacio`. Un vacío por módulo es " +
        "un módulo con ilustraciones y los demás con una línea gris."
    ).toEqual([]);
  });

  /**
   * Ninguna tabla anuncia su vacío con una línea de texto suelta.
   *
   * `TablaDatos` pintaba el vacío como un párrafo gris centrado, y lo hacía en
   * las diecisiete tablas del producto. La casa ya tenía una pantalla vacía
   * con dibujo, titular y acción; lo que no había era forma de que llegara
   * hasta ahí. Hoy el texto se envuelve en la pieza, y la escena se elige por
   * pantalla: `"ninguna"` en superadmin, porque el sistema de ilustración
   * gradúa la intensidad por superficie y ahí es baja.
   */
  it("el vacío de la tabla sale de la pieza, no de un párrafo", () => {
    const tabla = contenido(
      TODOS.find((ruta) => comoRuta(ruta) === "shared/ui/TablaDatos.tsx")!
    );
    expect(
      tabla.includes("<EstadoVacio"),
      "`TablaDatos` debe pintar su vacío con `EstadoVacio`."
    ).toBe(true);
  });

  /**
   * La marca es TURQUESA, y el violeta no vuelve.
   *
   * Durante meses hubo dos lineas de marca a la vez. No era indecision de
   * nadie: el producto nacio con violeta, las 75 ilustraciones se produjeron
   * en verde azulado, y los tokens se cerraron en turquesa sin que el violeta
   * escrito a mano saliera del marcado. Quedaba en tres sitios distintos y de
   * tres clases distintas:
   *
   *   - **Vivo y a la vista:** el boton de accion del aviso (`ToastCard`), en
   *     `violet-700`, en una pieza base que usa todo el producto.
   *   - **Dormido:** la rama `tone="legacy"` de la barra lateral, con su
   *     avatar, su enlace activo y su fondo lila. Los cuatro armazones pasaban
   *     `rel`, asi que nadie la ejecutaba; seguia ahi guardando el color.
   *   - **Solo de nombre:** los `tone="violet"` de Psicosocial, que se pintan
   *     turquesa desde que los tokens apuntan a la casa. Mienten, pero no se
   *     ven.
   *
   * El 2026-11-17 el dueno del producto cerro la decision: **turquesa, y se
   * usan las ilustraciones que ya existen.** Elegir violeta habria obligado a
   * recolorear 75 ilustraciones; elegir turquesa cuesta esto.
   *
   * Los nombres que quedan en Psicosocial se quedan, como todo lo de
   * Psicosocial. Lo que no puede volver es el color.
   */
  /* Vacia, y medida: lo unico que queda del violeta en el perimetro son
     menciones en comentarios y el nombre `tone="violet"` de la firma que
     Psicosocial llama. Ni una clase de color. */
  const VIOLETA_PENDIENTE: string[] = [];

  it("nada pinta violeta fuera de Psicosocial", () => {
    const culpables = DENTRO_DEL_PERIMETRO.filter((ruta) =>
      /\b(?:bg|text|border|ring|from|to|via)-(?:violet|purple|fuchsia|indigo)-\d{2,3}\b/.test(
        contenido(ruta)
      )
    ).map(comoRuta);

    const nuevos = culpables.filter((r) => !VIOLETA_PENDIENTE.includes(r));
    expect(
      nuevos,
      "La marca es turquesa. Usa `bg-primary` / `bg-rel-primary` y su " +
        "`foreground`, que ya es el azul de marca y pasa el contraste."
    ).toEqual([]);
  });

  /**
   * Ningún modal se dibuja a mano, y esta deuda ya está cerrada.
   *
   * **La lista está vacía.** Fuera de las piezas base, todo velo escrito a
   * mano que queda es de Psicosocial, y ahí se queda. La lista vacía es lo que
   * convierte esto en una regla: cualquier ruta que vuelva a aparecer aquí es
   * una pantalla nueva incumpliendo, no deuda heredada.
   *
   * Los dos que había fuera de Psicosocial eran distintos entre sí:
   *
   *   - `layout/Layout.tsx` estaba MUERTO. Nadie lo importaba. Era el armazón
   *     de la plantilla de Vite y sobrevivía con el nombre viejo del producto
   *     («EvalPro 360», el único sitio donde quedaba), un usuario inventado
   *     con su correo escrito a mano, un menú de siete rutas que no era el
   *     menú por rol, y los grises crudos de Tailwind. Se borró.
   *   - `components/feedback/ConfirmDialog.tsx` estaba vivo y era el peor
   *     caso: un modal sin `role="dialog"`, sin `aria-modal`, sin `Escape`,
   *     sin mover el foco y sin cierre por el velo. Cuatro promesas
   *     incumplidas en el control donde alguien cierra una aplicación,
   *     registra un crédito de reproceso o bloquea un instrumento. Ahora es
   *     un adaptador sobre `DialogoCasa`, con la firma intacta para no tocar
   *     a sus dos consumidores, que son de Psicosocial.
   */
  const VELO_A_MANO_PENDIENTE: string[] = [];

  it("ningún modal se dibuja a mano fuera de las piezas base", () => {
    const aMano = DENTRO_DEL_PERIMETRO.filter((ruta) =>
      contenido(ruta).includes("fixed inset-0")
    ).map(comoRuta);

    const nuevos = aMano.filter((r) => !VELO_A_MANO_PENDIENTE.includes(r));
    expect(
      nuevos,
      "Usa `DialogoCasa` o `PanelLateral` de `@/shared/ui`: traen el velo, el " +
        "cierre por `Escape` y por el velo, `role=\"dialog\"` + `aria-modal`, el " +
        "foco dentro de la tarjeta y la capa correcta. Un modal escrito a mano " +
        "olvida la mitad de eso, y no se nota hasta que alguien navega con teclado."
    ).toEqual([]);

    const yaMigrados = VELO_A_MANO_PENDIENTE.filter((r) => !aMano.includes(r));
    expect(yaMigrados, "Ya usan la pieza: bórralos de VELO_A_MANO_PENDIENTE.").toEqual([]);
  });

  /**
   * Un botón que dice `aria-expanded` dice también `aria-controls`.
   *
   * Es el mismo contrato a medias que traían las tres imitaciones de pestañas:
   * anunciar un estado de apertura sin decir QUÉ se abre deja a quien escucha
   * la pantalla con la mitad del mensaje. `SeccionPlegable` y `Autorizaciones`
   * lo cumplen; el grupo de la barra lateral no lo cumplía.
   *
   * El grupo de la barra **se queda escrito a mano, y es correcto que lo esté**:
   * `SeccionPlegable` es un panel de contenido sobre superficie clara, con
   * memoria en `localStorage`, título, descripción y acción propia en la
   * cabecera; aquello es un grupo de enlaces sobre el azul oscuro de la barra
   * cuyo estado por defecto lo decide la ruta activa. Lo que faltaba no era la
   * pieza, era el contrato: se le puso `aria-controls`, y en modo compacto se
   * le quitó el `aria-expanded`, porque ahí el botón no plega nada —despliega
   * la barra entera— y un desplegable que se anuncia cerrado cuando en
   * realidad es otro mando engaña más que callar.
   *
   * Las piezas base quedan fuera por una razón distinta de la de siempre: en
   * `CompetenciaSelect` y `MultiSelectEvaluaciones` el disparador es de Radix,
   * que inyecta `aria-expanded` y `aria-controls` en el DOM. Leer el fuente no
   * dice lo que el navegador tiene.
   */
  it("todo `aria-expanded` del perímetro dice qué controla", () => {
    const mudos = DENTRO_DEL_PERIMETRO.filter((ruta) => {
      const c = contenido(ruta);
      const anuncia = (c.match(/aria-expanded/g) ?? []).length;
      if (anuncia === 0) return false;
      return (c.match(/aria-controls/g) ?? []).length < anuncia;
    }).map(comoRuta);

    expect(
      mudos,
      "Añade `aria-controls` apuntando al id de la región que abre, y no lo " +
        "emitas cuando el botón no abra una región."
    ).toEqual([]);
  });

  /**
   * Las capas que tapan la página tienen nombre.
   *
   * Había cuatro números sueltos decidiendo qué va encima de qué —50, 100, 120
   * y 130— y entre ellos un empate y un error:
   *
   *   - **Empate.** `DialogoCasa` y el aviso de `components/ui/toast` valían
   *     los dos 100, así que cuál quedaba arriba lo decidía el orden del DOM.
   *   - **Error.** La confirmación valía 130, por encima de los avisos: un
   *     mensaje lanzado mientras alguien confirmaba no se veía nunca.
   *
   * Ahora son dos capas con nombre en el tema (`src/index.css`, desde que
   * la v4 lo movio del JavaScript al CSS) —`z-rel-modal` y
   * `z-rel-aviso`—, y el aviso va encima del modal: un mensaje que el modal
   * tapa es un mensaje que no se dio.
   *
   * El guardia vigila solo los valores ARBITRARIOS (`z-[n]`), que son los que
   * codifican «esto tapa aquello» con un número inventado. Las clases de la
   * escala (`z-10`, `z-50`) se usan para cabeceras pegajosas y desplegables
   * dentro de la página y son otra conversación.
   */
  /* De seis a tres el 2026-11-19, sin tocar Psicosocial: al subir a la v4,
     el codemod convirtio sus capas inventadas en la escala --`z-[50]` pasa a
     `z-50`, que es el mismo valor con el nombre que ya existia-- y tres
     dejaron de inventar nada. Las otras tres siguen en 60, 70 y 80. */
  const CAPA_INVENTADA_PENDIENTE = [
    "features/psicosocial/components/sociodemografia/SociodemografiaFields.tsx",
    "pages/psicosocial/AplicacionDetallePage.tsx",
    "pages/psicosocial/EmpresaEmpleadosPage.tsx",
  ];

  it("las capas que tapan la página tienen nombre, y los números sueltos no crecen", () => {
    /* La v3 solo generaba 0/10/20/30/40/50, asi que una capa inventada
       tenia que escribirse `z-[70]` y se reconocia por los corchetes. La
       v4 genera cualquier numero, de modo que `z-70` ya no se distingue de
       la escala a simple vista. El guardia mira las dos formas y conoce la
       escala en vez de los corchetes. */
    const DE_LA_ESCALA = new Set(["0", "10", "20", "30", "40", "50"]);
    const inventadas = TODOS.filter((ruta) =>
      [...contenido(ruta).matchAll(/\bz-(?:\[(\d+)\]|(\d+))\b/g)].some(
        (m) => !DE_LA_ESCALA.has(m[1] ?? m[2])
      )
    ).map(comoRuta);

    const nuevas = inventadas.filter((r) => !CAPA_INVENTADA_PENDIENTE.includes(r));
    expect(
      nuevas,
      "Usa `z-rel-modal` (velos y cajones) o `z-rel-aviso` (mensajes). Un " +
        "número inventado solo se puede comparar leyendo todos los demás."
    ).toEqual([]);

    const yaMigradas = CAPA_INVENTADA_PENDIENTE.filter((r) => !inventadas.includes(r));
    expect(
      yaMigradas,
      "Ya usan la escala: bórralas de CAPA_INVENTADA_PENDIENTE."
    ).toEqual([]);
  });

  /**
   * La casilla tiene UNA definicion.
   *
   * Nueve pantallas la dibujaban a mano, y entre las nueve habia cinco formas
   * distintas de la MISMA casilla: `h-4` o `h-5`; `accent-rel-primary`,
   * `accent-[hsl(var(--rel-primary))]` o **ningun acento** —dos pantallas de
   * CX sacaban la casilla azul por defecto del navegador en medio de un
   * producto turquesa—; con anillo de foco o sin el; con alto minimo para el
   * pulgar o sin el.
   *
   * El tamano se cerro en 16 px de caja y 44 px de fila. Dos de las nueve
   * habian subido la caja a 20 px, y la razon que escribieron era buena: 13 px
   * no se da con el pulgar. Pero el blanco tactil no es la caja, es la FILA,
   * porque la etiqueta esta unida al control. Agrandar la caja arregla el
   * sintoma en un sitio; garantizar los 44 px lo arregla en todos, y deja la
   * caja del tamano que el recorrido del participante ya usaba.
   *
   * `OpcionesMultiples` ya no tiene casilla propia: la consume. Era la ultima
   * segunda definicion que quedaba del mismo control.
   */
  const CASILLA_LOCAL_PENDIENTE = ["pages/psicosocial/EmpresaAplicacionesPage.tsx"];

  it("la casilla tiene UNA definicion, y esa deuda tampoco crece", () => {
    const IMPLEMENTACION = ["shared/ui/Casilla.tsx"];

    const locales = TODOS.filter((ruta) => contenido(ruta).includes('type="checkbox"'))
      .map(comoRuta)
      .filter((r) => !IMPLEMENTACION.includes(r));

    const nuevos = locales.filter((r) => !CASILLA_LOCAL_PENDIENTE.includes(r));
    expect(
      nuevos,
      "Usa `Casilla` de `@/shared/ui/Casilla`: trae el acento, el anillo de " +
        "foco, los 44 px de fila y la descripcion atada con `aria-describedby`."
    ).toEqual([]);

    const yaMigrados = CASILLA_LOCAL_PENDIENTE.filter((r) => !locales.includes(r));
    expect(
      yaMigrados,
      "Ya usan la pieza: borralos de CASILLA_LOCAL_PENDIENTE."
    ).toEqual([]);
  });

  /**
   * El bloque de autorizaciones existe UNA vez.
   *
   * Estaba escrito dos veces, casi identico, en la identificacion y en la
   * invitacion. Casi: una le daba 44 px de alto al boton que despliega el
   * texto legal y la otra no, asi que la misma pantalla de consentimiento se
   * podia pulsar bien en un sitio y mal en el otro. Asi se degrada una copia:
   * nadie la rompe, se arregla una sola.
   *
   * Y no era adorno: es la pantalla donde alguien consiente el tratamiento de
   * sus datos, y de ella depende que la aceptacion quede registrada con su
   * version.
   */
  it("el bloque de autorizaciones existe UNA vez", () => {
    const IMPLEMENTACION = "shared/ui/Autorizaciones.tsx";
    const copias = TODOS.filter((ruta) =>
      contenido(ruta).includes("Leer el texto completo")
    )
      .map(comoRuta)
      .filter((r) => r !== IMPLEMENTACION);
    expect(
      copias,
      "Usa `Autorizaciones` de `@/shared/ui/Autorizaciones`. Una copia de la " +
        "pantalla de consentimiento es una copia que alguien arreglara a medias."
    ).toEqual([]);
  });

  /**
   * Elegir UNA opcion tiene pieza desde hace tiempo. Faltaba la guardia.
   *
   * Aqui hay que corregir una cifra que se dio mal: se dijo que «radio» era,
   * como las pestanas, una pieza que no existia y habia que crear. No es
   * cierto. `OpcionesExcluyentes` ya existia y ya la usaban dos pantallas; lo
   * que pasaba es que otras dos dibujaban la suya a mano con el mismo marcado
   * casi calcado. Lo que faltaba no era la pieza: era esta prueba.
   *
   * Para absorberlas la pieza gano dos cosas, las dos con criterio y no por
   * complacer a quien llamaba: `leyendaOculta`, porque a veces el `<fieldset>`
   * de fuera ya nombra al grupo y verlo dos veces estorba —pero sin leyenda el
   * lector se queda con unos radios sin nombre, asi que seguir declarandola es
   * obligatorio—; y `disposicion`, porque apilar o repartir en columnas
   * depende del largo de la descripcion, no del gusto.
   *
   * ## La excepcion, que no es deuda
   *
   * `CalificacionPublicaPage` dibuja una ESCALA: los numeros del 0 al 10 de un
   * NPS. Eso no es «elegir una de varias opciones que hay que leer», es marcar
   * un punto en una recta, y forzarlo dentro de esta pieza daria once tarjetas
   * con descripcion donde debe haber once casillas en fila. La otra escala del
   * producto esta en Psicosocial y no se migra, asi que una pieza para esto
   * tendria exactamente un usuario, y eso no es una pieza.
   */
  const RADIO_A_MANO_PENDIENTE = [
    "features/psicosocial/web-direct/WebDirectConditionalQuestionScreen.tsx",
    "features/psicosocial/web-direct/WebDirectQuestionScreen.tsx",
  ];

  it("elegir una opcion sale de OpcionesExcluyentes, y esa deuda tampoco crece", () => {
    const IMPLEMENTACION = ["shared/ui/OpcionesExcluyentes.tsx"];
    const ESCALA = ["pages/cx/CalificacionPublicaPage.tsx"];

    const locales = TODOS.filter((ruta) => contenido(ruta).includes('type="radio"'))
      .map(comoRuta)
      .filter((r) => !IMPLEMENTACION.includes(r) && !ESCALA.includes(r));

    const nuevos = locales.filter((r) => !RADIO_A_MANO_PENDIENTE.includes(r));
    expect(
      nuevos,
      "Usa `OpcionesExcluyentes` de `@/shared/ui/OpcionesExcluyentes`: trae el " +
        "`<fieldset>` con nombre, el estado elegido y el foco visible. Si lo " +
        "que dibujas es una ESCALA y no una lista de opciones, dilo en ESCALA."
    ).toEqual([]);

    const yaMigrados = RADIO_A_MANO_PENDIENTE.filter((r) => !locales.includes(r));
    expect(
      yaMigrados,
      "Ya usan la pieza: borralos de RADIO_A_MANO_PENDIENTE."
    ).toEqual([]);
  });

  /**
   * Una pestaña a mano siempre sale a medias.
   *
   * Las tres que había —todas en `SuperAdminRolesPermisosPage`— fallaban en lo
   * mismo: dos declaraban `role="tab"` sin que existiera un solo
   * `role="tabpanel"` en la pantalla, y la tercera se hacía pasar por
   * navegación con `aria-current="page"` sobre algo que no es una página. Las
   * tres se movían solo con el ratón.
   *
   * No es descuido de quien las escribió: `role="tab"` parece una etiqueta y
   * en realidad es un contrato de cuatro cláusulas —panel que existe, foco
   * itinerante, flechas y `aria-controls`—. La única forma de que se cumplan
   * las cuatro es que las escriba una pieza, una vez.
   */
  const PESTANAS_A_MANO_PENDIENTE = ["pages/psicosocial/EmpresaAreasCargosPage.tsx"];

  it("nadie dibuja sus propias pestañas", () => {
    const IMPLEMENTACION = ["shared/ui/Pestanas.tsx"];

    const locales = TODOS.filter((ruta) => /role="tab(?:list)?"/.test(contenido(ruta)))
      .map(comoRuta)
      .filter((r) => !IMPLEMENTACION.includes(r));

    const nuevos = locales.filter((r) => !PESTANAS_A_MANO_PENDIENTE.includes(r));
    expect(
      nuevos,
      "Usa `Pestanas` de `@/shared/ui/Pestanas`. `role=\"tab\"` promete un " +
        "panel, flechas y foco itinerante; escrito a mano nunca llegan los tres."
    ).toEqual([]);

    const yaMigrados = PESTANAS_A_MANO_PENDIENTE.filter((r) => !locales.includes(r));
    expect(
      yaMigrados,
      "Ya usan la pieza: bórralos de PESTANAS_A_MANO_PENDIENTE."
    ).toEqual([]);
  });

  /**
   * Cuántos botones quedan escritos a mano, con el perímetro escrito.
   *
   * Esta prueba existe porque la CIFRA se dio mal dos veces seguidas, y las dos
   * por el mismo motivo: no por contar mal, sino por mover sin querer lo que
   * entraba en la cuenta. Una medida dijo 1.273 grises donde había 97 porque
   * `-translate-y-1/2` contiene «slate-»; otra dijo 34 botones donde había 52
   * porque esa vez el perímetro dejó fuera pantallas que sí contaban.
   *
   * Un número que depende de quién lo mide no sirve para decidir nada. Así que
   * el perímetro deja de ser un criterio y pasa a ser código:
   *
   *   - **Las piezas base no cuentan.** `shared/ui`, `components/ui` y
   *     `components/common` SON el botón, el cajón, la tabla: dibujar un
   *     `<button>` es su trabajo.
   *   - **Psicosocial no cuenta.** No se migra.
   *   - **Todo lo demás cuenta**, incluidas las pantallas de superadmin que
   *     gestionan psicólogos: administran la plataforma, no son el instrumento.
   *
   * El tope solo puede bajar. No obliga a migrar nada; obliga a que la cuenta
   * sea la misma cada vez que se mire.
   */
  // 33 -> 25 al borrar `layout/Layout.tsx` (muerto, dos botones) y al pasar la
  // confirmacion a `DialogoCasa`, que le quita la equis propia.
  // 25 -> 24 -> 15 el 2026-11-18. Los nueve que salieron eran botones de
  // verdad, y dos de ellos median 48 px junto a uno de 56 en la misma fila.
  //
  // Los QUINCE que quedan no son «una accion que se ejecuta», que es lo que
  // la pieza resuelve. Son tres cosas distintas:
  //
  //   - **Una opcion que se elige** (`aria-pressed`, `role="option"`): las
  //     listas de superadmin donde se escoge empresa, modulo, rol o persona.
  //     Vestirlas de boton de accion dice que pasara algo al pulsar, y lo
  //     que pasa es que queda marcada.
  //   - **Navegacion sobre la barra oscura** (`RoleSidebar`): la pieza se
  //     pinta con los tokens de superficie clara.
  //   - **Texto que actua dentro de una frase o de una celda**: el codigo de
  //     verificacion que se copia, el nombre que abre su ficha, la equis que
  //     cierra un aviso. Llevan su propio blanco tactil.
  const TOPE_BOTONES_A_MANO = 15;

  it("los botones a mano no aumentan, y la cuenta no depende de quién mire", () => {
    const cuenta = DENTRO_DEL_PERIMETRO.filter((ruta) =>
      comoRuta(ruta).endsWith(".tsx")
    ).reduce((suma, ruta) => suma + (contenido(ruta).match(/<button/g) ?? []).length, 0);

    expect(
      cuenta,
      `Hay ${cuenta} botones escritos a mano y el tope es ${TOPE_BOTONES_A_MANO}. ` +
        "Usa `Button` de `@/components/ui/button`: trae el anillo de foco, la " +
        "curva de movimiento, el estado presionado y el desactivado, una vez."
    ).toBeLessThanOrEqual(TOPE_BOTONES_A_MANO);
  });

  /**
   * Nada escribe en blanco sobre el turquesa de la marca.
   *
   * No es una preferencia: el turquesa de ABRIL es un color CLARO. Blanco
   * encima da 2,5:1 cuando el mínimo para texto es 4,5:1 — no es «se lee
   * peor», es que no se lee. El azul de marca encima da 6,6:1.
   *
   * Hacía falta un guardia y no un comentario porque el error es invisible al
   * escribirlo: `bg-rel-accent text-white` compila, se ve bonito en la pantalla
   * del que lo escribe y solo falla para quien tiene poca visión o está al sol.
   * Antes del 2026-11-17 el relleno era un turquesa oscuro donde el blanco sí
   * valía, así que el patrón quedó escrito en cinco sitios; al unificar la
   * marca en el turquesa de la casa, esos cinco habrían pasado a 2,5:1 de
   * golpe y sin aviso.
   */
  /**
   * Las cuatro que ya lo hacían, y dónde están.
   *
   * **Las cuatro son de Psicosocial**, y no es casualidad: usan
   * `bg-primary text-white`, que es el boton primario de la casa tal como
   * esta declarado hoy —`--primary-foreground` vale blanco en tema claro—.
   * O sea que el defecto no es de estas cuatro pantallas: es del token, y
   * estas son donde se ve.
   *
   * **Resuelto el 2026-11-17**, a peticion expresa del dueño del producto:
   * `--primary-foreground` pasa a ser el azul de marca, las cuatro pantallas
   * dejan de escribir `text-white` a mano, y la lista queda vacia. Vacia es
   * como tiene que quedarse: cualquier nombre que vuelva a aparecer aqui es
   * una pantalla nueva incumpliendo, no deuda heredada.
   */
  const BLANCO_SOBRE_MARCA_PENDIENTE: string[] = [];

  it("nadie escribe en blanco sobre el turquesa de marca", () => {
    const enBlancoSobreMarca =
      /(?:bg-rel-accent|bg-primary)(?:\/\d+)?\b[^"'`]*\btext-white\b|\btext-white\b[^"'`]*\b(?:bg-rel-accent|bg-primary)(?:\/\d+)?\b/;

    const culpables = TODOS.filter((ruta) => enBlancoSobreMarca.test(contenido(ruta))).map(comoRuta);

    const nuevos = culpables.filter((r) => !BLANCO_SOBRE_MARCA_PENDIENTE.includes(r));
    expect(
      nuevos,
      "Sobre el turquesa de marca el texto va oscuro (`text-rel-dark`). " +
        "Blanco encima da 2,5:1 y el mínimo es 4,5:1. Para TEXTO turquesa " +
        "sobre superficie clara existe `text-rel-accent-ink`."
    ).toEqual([]);

    const yaArregladas = BLANCO_SOBRE_MARCA_PENDIENTE.filter((r) => !culpables.includes(r));
    expect(
      yaArregladas,
      "Ya no escriben en blanco sobre la marca: bórralas de " +
        "BLANCO_SOBRE_MARCA_PENDIENTE."
    ).toEqual([]);
  });

  /**
   * Los iconos dicen si pintan o si hablan.
   *
   * Hay UNA librería de iconos —Lucide, 638 iconos en 144 archivos— y eso ya
   * estaba bien. Lo que no estaba era el papel de cada uno: **313 de 581 no
   * declaraban nada**, y un icono que no declara nada es un icono que el
   * lector de pantalla puede leer en voz alta. En un botón que ya dice
   * «Guardar», el icono de disquete al lado se anuncia otra vez, y la persona
   * oye el control duplicado.
   *
   * La regla es binaria y por eso se puede comprobar: o el icono es decorativo
   * y lleva `aria-hidden`, o ES el contenido del control y lleva `aria-label`.
   * No hay tercer caso.
   *
   * `@radix-ui/react-icons` estaba instalado y no se importaba en ningún
   * archivo: se retiró el 2026-11-17. Que no se note en pantalla no quiere
   * decir que no cueste — una segunda librería de iconos en el `package.json`
   * es una invitación permanente a que alguien la use.
   */
  it("todo icono declara si es decorativo o si es el control", () => {
    const ICONO = /<([A-Z][A-Za-z0-9]*)\b([^<>]*?)\/>/g;
    const culpables: string[] = [];

    for (const ruta of TODOS) {
      const texto = contenido(ruta);
      const imports = texto.match(/import\s*\{([^}]*)\}\s*from\s*"lucide-react"/);
      if (!imports) continue;
      const nombres = new Set(
        imports[1].split(",").map((n) => n.trim().split(" as ").pop()!.trim()).filter(Boolean)
      );
      for (const [, tag, props] of texto.matchAll(ICONO)) {
        if (!nombres.has(tag)) continue;
        if (/aria-hidden|aria-label|role=/.test(props)) continue;
        culpables.push(`${comoRuta(ruta)} → <${tag}>`);
        break;
      }
    }

    expect(
      culpables,
      "Un icono decorativo lleva `aria-hidden=\"true\"`; uno que ES el control " +
        "lleva `aria-label`. Sin ninguno de los dos, el lector de pantalla " +
        "repite lo que el botón ya dice."
    ).toEqual([]);
  });

  /**
   * El icono que llega COMO VARIABLE también declara su papel.
   *
   * La prueba de arriba mira las etiquetas que se importan de `lucide-react`
   * por su nombre. Pero un icono que se pasa como dato —`icono={Award}`, y
   * dentro `<Icono />`— no se importa en el archivo que lo dibuja, y esa prueba
   * no lo veía: eran 13 sitios, entre ellos el menú lateral, la portada de
   * acceso y las pantallas de recursos. Cada uno se anunciaba en voz alta al
   * lado del texto que ya lo dice.
   *
   * Psicosocial no se toca; los suyos quedaron fuera de la cuenta.
   */
  it("el icono que llega como variable también declara si pinta o si habla", () => {
    const culpables: string[] = [];
    const ETIQUETA = /<([A-Z][A-Za-z0-9]*)\b([^<>]*?)\/>/g;

    for (const ruta of TODOS) {
      const r = comoRuta(ruta);
      // Las piezas base se comparten con Psicosocial y no se tocan por esto.
      if (esPsicosocial(r) || esPiezaBase(r)) continue;
      const texto = contenido(ruta);
      // Nombres que reciben un icono: `icono: Icono`, `icon: Icon`, `item.icon`.
      const variables = new Set([
        ...[...texto.matchAll(/\bicono?:\s*([A-Z]\w*)/g)].map((m) => m[1]),
        ...[...texto.matchAll(/\b(?:const|let)\s+([A-Z]\w*)\s*=[^;\n]*(?:icono|Icono|\.icon)/g)].map(
          (m) => m[1]
        ),
      ]);
      for (const [, tag, props] of texto.matchAll(ETIQUETA)) {
        if (!variables.has(tag)) continue;
        if (/aria-hidden|aria-label|role=/.test(props)) continue;
        culpables.push(`${r} → <${tag}>`);
        break;
      }
    }

    expect(
      culpables,
      "Un icono que se dibuja desde una variable lleva `aria-hidden=" + '"' + "true" + '"' + "` si es " +
        "decorativo, o `aria-label` si ES el control. Sin ninguno, el lector de " +
        "pantalla lo anuncia junto al texto que ya dice lo mismo."
    ).toEqual([]);
  });

  /**
   * La carga es un sistema, no un giro por defecto.
   *
   * La peticion fue «esqueletos en todas las pantallas». La biblioteca de
   * patrones de la que sale esa idea dice, en el patron de al lado, que el
   * esqueleto puesto en todo es la señal de una interfaz perezosa. Las dos
   * cosas son ciertas y lo que decide es QUE SE SABE de la espera: si se sabe
   * la forma, esqueleto; si no se sabe y es corta, giro; si se sabe el
   * porcentaje, barra; por debajo de 300 ms, nada.
   *
   * Lo que esta prueba impide es el unico caso sin matices: **un giro tapando
   * la pantalla entera**. Un giro no dice ni que se carga ni cuanto falta, asi
   * que a pantalla completa se lee como una aplicacion congelada. Para eso
   * estan las formas de `@/shared/ui/Esqueleto`.
   *
   * El 2026-11-17 se retiro `components/loading/AppLoadingOverlay.tsx`, que
   * era exactamente eso y ademas no lo importaba ningun archivo: una cuarta
   * implementacion de carga, muerta, esperando a que alguien la encontrara.
   */
  /** Psicosocial, que no se migra. Solo puede menguar. */
  const GIRO_PANTALLA_PENDIENTE = ["pages/psicosocial/AplicacionDetallePage.tsx"];

  it("ningun giro tapa la pantalla entera", () => {
    const culpables = TODOS.filter((ruta) => {
      const texto = contenido(ruta);
      if (!texto.includes("animate-spin")) return false;
      // Mismo elemento o muy cerca: una capa a pantalla completa con un giro.
      return /fixed inset-0[^"'`]*"[\s\S]{0,400}?animate-spin/.test(texto);
    }).map(comoRuta);

    const nuevos = culpables.filter((r) => !GIRO_PANTALLA_PENDIENTE.includes(r));
    expect(
      nuevos,
      "Un giro a pantalla completa se lee como una aplicacion congelada. " +
        "Usa `ZonaCargando` con la forma de lo que viene, de " +
        "`@/shared/ui/Esqueleto`."
    ).toEqual([]);

    const yaLimpios = GIRO_PANTALLA_PENDIENTE.filter((r) => !culpables.includes(r));
    expect(yaLimpios, "Ya no tapan la pantalla: borralos de GIRO_PANTALLA_PENDIENTE.").toEqual([]);
  });

  /**
   * Y nadie mezcla las dos cosas en la misma vista.
   *
   * Un esqueleto dice «esto va a tener esta forma» y un giro dice «no se lo
   * que viene». Juntos se contradicen, y la pantalla parece montada por dos
   * personas que no hablaron.
   */
  const MEZCLA_PENDIENTE = ["pages/ReportesPsico.tsx"];

  it("ninguna vista mezcla esqueleto y giro", () => {
    const mezclan = TODOS.filter((ruta) => {
      const texto = contenido(ruta);
      // `<Esqueleto` y no `Esqueleto`: lo que cuenta es lo que se PINTA. Con
      // la version laxa, un archivo que solo importa `useCargaVisible` del
      // modulo de esqueletos —para aplicar la regla de los 300 ms a su giro—
      // salia marcado como mezcla, y no lo es: es justo lo contrario.
      return /animate-spin/.test(texto) && /<(?:Esqueleto|Skeleton)[\s/>]/.test(texto);
    }).map(comoRuta);

    const nuevos = mezclan.filter((r) => !MEZCLA_PENDIENTE.includes(r));
    expect(
      nuevos,
      "O esqueleto —cuando se sabe la forma— o giro —cuando no y la espera es " +
        "corta—, nunca los dos en la misma vista."
    ).toEqual([]);

    const yaLimpios = MEZCLA_PENDIENTE.filter((r) => !mezclan.includes(r));
    expect(yaLimpios, "Ya no mezclan: borralos de MEZCLA_PENDIENTE.").toEqual([]);
  });

  /**
   * Hay UNA escala de movimiento, y las duraciones salen de ella.
   *
   * Habia dos casi iguales —160/220/300 y 150/220/280— y la de la casa
   * practicamente no se usaba. Peor: 180 sitios escriben `transition` a secas,
   * y Tailwind les daba 150 ms con la curva `ease`, que arranca y frena igual.
   * Eso es literalmente lo que se percibe como «plano». Hoy el valor por
   * defecto de `transition` es la curva y la duracion de la casa, asi que esos
   * 180 sitios se movieron sin tocar ni uno.
   *
   * Lo que esta prueba impide es volver a escribir milisegundos a mano.
   */
  it("nadie escribe duraciones de animacion a mano", () => {
    const A_MANO = /\bduration-\[\d+m?s\]|transition-duration:\s*\d/;
    const culpables = TODOS.filter((ruta) => A_MANO.test(contenido(ruta))).map(comoRuta);

    expect(
      culpables,
      "Usa la escala: `duration-press` (90 ms), `duration-exit` (130), " +
        "`duration-enter` (220), `duration-context` (280). Un numero suelto es " +
        "una quinta duracion que nadie volvera a mirar."
    ).toEqual([]);
  });

  /**
   * Los iconos tienen SIETE tamaños, y no un octavo.
   *
   * La libreria ya era una sola y el papel de cada icono ya estaba declarado.
   * Lo que seguia suelto era la medida: habia **diez** tamaños distintos, y
   * tres de ellos los usaban seis, siete y UN icono respectivamente. Un
   * tamaño que usa un solo icono no es una decision de diseño, es un numero
   * que alguien tecleo una vez.
   *
   * La escala es:
   *
   *   - **3.5** dentro de una pildora o una etiqueta.
   *   - **4** el corriente, junto a texto. Son 297 de los 635.
   *   - **5** en botones y cabeceras de seccion.
   *   - **6** en cabecera de pagina y navegacion.
   *   - **8** el azulejo de una tarjeta.
   *   - **10** y **12** ya no son iconos: son ilustracion de un estado vacio
   *     o de una pantalla de bienvenida.
   *
   * El 2026-11-17 se plegaron `h-3` → `h-3.5`, `h-7` → `h-8` y `h-9` → `h-8`
   * en todo lo que no es Psicosocial. Lo que queda en la lista es Psicosocial,
   * que no se migra.
   */
  /* `WebDirectHelpCenter` entro el 2026-11-19 sin que nadie lo cambiara: su
     icono medía 18 px escritos como valor explicito, y la v4 lo convirtio en
     `h-4.5`, que la escala si nombra. El tamaño siempre estuvo fuera; lo que
     cambio es que ahora se ve. Es de Psicosocial, asi que se congela. */
  const TAMANO_FUERA_DE_ESCALA_PENDIENTE = [
    "components/ui/reportes/MultiSelectEvaluaciones.tsx",
    "features/psicosocial/web-direct/WebDirectHelpCenter.tsx",
    "features/psicosocial/web-direct/WebDirectJourneyScreen.tsx",
    "pages/psicosocial/AplicacionDetallePage.tsx",
    "pages/psicosocial/AplicacionesBTPage.tsx",
    "pages/psicosocial/EmpresasPsicoPage.tsx",
    "pages/psicosocial/PsicoEmpleadoRespuestasPage.tsx",
  ];

  it("los iconos salen de la escala, y no aparece un tamaño nuevo", () => {
    const ESCALA = new Set(["3.5", "4", "5", "6", "8", "10", "12"]);
    const ICONO = /<([A-Z][A-Za-z0-9]*)\b([^<>]*?)\/>/g;
    const culpables: string[] = [];

    for (const ruta of TODOS) {
      const texto = contenido(ruta);
      const imports = texto.match(/import\s*\{([^}]*)\}\s*from\s*"lucide-react"/);
      if (!imports) continue;
      const nombres = new Set(
        imports[1].split(",").map((n) => n.trim().split(" as ").pop()!.trim()).filter(Boolean)
      );
      for (const [, tag, props] of texto.matchAll(ICONO)) {
        if (!nombres.has(tag)) continue;
        const medida = props.match(/\bh-([0-9.]+) w-\1\b/);
        if (medida && !ESCALA.has(medida[1])) {
          culpables.push(comoRuta(ruta));
          break;
        }
      }
    }

    const nuevos = culpables.filter((r) => !TAMANO_FUERA_DE_ESCALA_PENDIENTE.includes(r));
    expect(
      nuevos,
      "La escala es 3.5 · 4 · 5 · 6 · 8, mas 10 y 12 para ilustrar un estado " +
        "vacio. Un tamaño nuevo es un octavo criterio que nadie volvera a mirar."
    ).toEqual([]);

    const yaEnEscala = TAMANO_FUERA_DE_ESCALA_PENDIENTE.filter((r) => !culpables.includes(r));
    expect(
      yaEnEscala,
      "Ya estan en la escala: borralos de TAMANO_FUERA_DE_ESCALA_PENDIENTE."
    ).toEqual([]);
  });

  it("hay UNA familia de ilustración: el registro", () => {
    // Llegó a haber tres a la vez: una vectorial sobre tokens, `Escena` y el
    // registro. Ahora el registro es la única fuente de rutas y `Escena` es solo
    // su puente de compatibilidad; la vectorial se retiró.
    const vectorial = TODOS.filter((ruta) =>
      comoRuta(ruta).startsWith("shared/ui/ilustraciones/")
    );
    expect(vectorial).toEqual([]);
  });

  it("toda ilustración del registro existe como archivo, y al revés", () => {
    // El `import` ya hace fallar el build cuando falta el archivo. Lo que esto
    // añade es el otro sentido: un `.webp` que nadie registra pesa en el
    // repositorio para siempre sin que ninguna pantalla lo pinte.
    const registro = contenido(
      join(RAIZ, "shared", "ui", "illustration", "illustration.registry.ts")
    );
    const declaradas = [...registro.matchAll(/ilustraciones\/([a-z0-9-]+)\.webp/g)].map(
      (m) => m[1]
    );
    const enDisco = readdirSync(join(RAIZ, "assets", "ilustraciones"))
      .filter((f) => f.endsWith(".webp"))
      .map((f) => f.replace(/\.webp$/, ""));

    expect([...new Set(declaradas)].sort()).toEqual(enDisco.sort());
  });

  it("nadie se escribe su propio aviso emergente", () => {
    // El aviso de la casa es `ToastCard` más el `Toaster` compartido. Uno
    // propio se ve distinto, se cierra distinto y —como ya pasó— se olvida de
    // funcionar sin ratón.
    const propios = TODOS.filter((ruta) => {
      const r = comoRuta(ruta);
      if (r === "components/feedback/ToastCard.tsx") return false;
      if (r.startsWith("components/ui/")) return false;
      return /position:\s*fixed[\s\S]*toast/i.test(contenido(ruta));
    }).map(comoRuta);

    expect(propios).toEqual([]);
  });

  /**
   * Una transición no nombra `transform` si la caja se mueve con `translate-*`,
   * `scale-*` o `rotate-*`.
   *
   * En Tailwind 3 esas tres utilidades escribían `transform`. En la 4 escriben
   * sus propias propiedades —`translate`, `scale`, `rotate`—, y una transición
   * que nombra `transform` ya no las cubre: la sombra se anima y la caja SALTA.
   * No falla ninguna prueba ni avisa el compilador; se ve, o no, en un navegador.
   * Lo atrapó medir la tarjeta viva, no leer su código.
   *
   * `transition-transform` a secas sí vale: en la 4 ya incluye las cuatro. El
   * que no vale es el que lo lista a mano entre corchetes.
   */
  it("la transición nombra la propiedad que la utilidad escribe", () => {
    const TRANSICION_DE_TRANSFORM = /transition-\[[^\]]*\btransform\b[^\]]*\]/;
    const MUEVE_CON_UTILIDAD = /(?:^|[ "'`:])-?(?:translate|scale|rotate)-/;
    const culpables: string[] = [];
    for (const ruta of TODOS) {
      const r = comoRuta(ruta);
      if (esPsicosocial(r)) continue;
      const lineas = contenido(ruta).split("\n");
      lineas.forEach((l, n) => {
        if (TRANSICION_DE_TRANSFORM.test(l) && MUEVE_CON_UTILIDAD.test(l)) {
          culpables.push(`${r}:${n + 1}`);
        }
      });
    }
    expect(
      culpables,
      "Usa `transition-[translate,box-shadow]` (o `scale`, `rotate`) con la " +
        "propiedad que la utilidad escribe, o `transition-transform` a secas."
    ).toEqual([]);
  });

  /**
   * Nadie escribe un valor explicito que la escala ya nombra.
   *
   * Este guardia decia lo contrario, y tenia razon mientras duro: en la 3.3
   * `min-h-12` no generaba nada --no fallaba, no avisaba, simplemente no
   * existia-- y un boton que debia medir 48 px para el pulgar media 26. Se
   * descubrio midiendo, no leyendo, y la unica salida era el valor explicito.
   *
   * La v4 genera cualquier numero de la escala, asi que el motivo desaparecio
   * y la regla se da la vuelta: ahora lo que sobra es el valor explicito.
   * `min-h-[3rem]` y `min-h-12` pintan lo mismo, pero el primero no se puede
   * comparar de un vistazo con el de al lado ni sigue a la escala si la
   * escala cambia.
   *
   * Solo mira las medidas que la escala cubre entera. Un `clamp()` o un
   * porcentaje no tienen numero en la escala y no entran aqui.
   */
  it("nadie escribe en rem lo que la escala ya nombra", () => {
    /* `0.3125rem` (5 px) no esta en la escala de espaciado: es el radio mas
       pequeno de la casa y se queda escrito asi. */
    /* Los deslizamientos (`slide-in-from-bottom-[2.5rem]`) quedan fuera: en el
       plugin de animaciones un numero pelado es un PORCENTAJE (`-10` es el
       10 %), no un paso de la escala, asi que la distancia en rem solo se
       puede escribir explicita. De ahi el `(?<!from-|to-)`. */
    const EXPLICITO = /(?<!from-|to-)\b(?:min-h|min-w|h|w|p|px|py|m|mx|my|gap|top|left|right|bottom)-\[([0-9.]+)rem\]/g;
    const culpables: string[] = [];
    for (const ruta of TODOS) {
      const valores = [...contenido(ruta).matchAll(EXPLICITO)]
        .map((m) => Number(m[1]))
        // La escala va de 0.25 en 0.25 (`--spacing` = 0.25rem).
        .filter((v) => Number.isFinite(v) && Math.abs(v * 4 - Math.round(v * 4)) < 1e-9);
      if (valores.length) culpables.push(`${comoRuta(ruta)}: ${[...new Set(valores)].join(", ")}rem`);
    }

    expect(
      culpables,
      "La v4 genera la escala entera, asi que `min-h-[3rem]` sobra: es " +
        "`min-h-12`. El valor explicito solo se justifica cuando la escala no " +
        "llega, como `clamp()` o un porcentaje."
    ).toEqual([]);
  });

  /**
   * El desplegable del perimetro sale de la pieza.
   *
   * Habia DIECIOCHO `<select>` nativos con CINCO apariencias, y ninguna igual
   * a la del campo de texto que tenian al lado. El elemento nativo no era el
   * problema --en movil abre el selector del sistema, que se opera mejor--; el
   * problema era que el tratamiento se cumplia copiando clases. La frase que
   * lo justificaba estaba escrita a mano en `AreasCxPage` y era correcta; lo
   * que fallaba era que cada pantalla la cumplia por su cuenta.
   *
   * `Desplegable` es ese mismo `select` nativo con el aspecto de la casa.
   */
  it("el desplegable del perímetro sale de la pieza", () => {
    /* Esta lista tuvo dos nombres: los del formulario publico de
       participacion, que median 48 px a proposito mientras el campo de la
       casa media 40. Migrarlos solos los habria dejado 8 px mas bajos que los
       campos de texto de al lado, o sea peor, asi que esperaron a que se
       decidiera el alto. El 2026-11-18 se decidio en 44 y los dos salieron de
       aqui. La lista solo puede menguar, y ya esta vacia. */
    const DEL_FORMULARIO_PUBLICO: string[] = [];
    const usaSelect = (ruta: string) => /<select/.test(contenido(ruta));

    const culpables = DENTRO_DEL_PERIMETRO.filter((ruta) => {
      if (DEL_FORMULARIO_PUBLICO.includes(comoRuta(ruta))) return false;
      return usaSelect(ruta);
    }).map(comoRuta);

    expect(
      culpables,
      "Usa `Desplegable` de `@/shared/ui/Desplegable`: es el mismo `select` " +
        "nativo con el aspecto de la casa, el foco de 4 px y el estado " +
        "deshabilitado que un `select` a mano no tiene."
    ).toEqual([]);

    // Y la lista no se queda con nombres que ya cumplen.
    const siguen = DENTRO_DEL_PERIMETRO.filter(
      (ruta) => DEL_FORMULARIO_PUBLICO.includes(comoRuta(ruta)) && usaSelect(ruta)
    ).map(comoRuta);
    expect(siguen.sort()).toEqual([...DEL_FORMULARIO_PUBLICO].sort());
  });

  /**
   * El aspecto del control tiene UNA definicion.
   *
   * `Textarea` llevaba escrito en su comentario que se homologo copiando las
   * clases de `Input` caracter por caracter. Copiar funciona una vez: el
   * desplegable se quedo fuera y la copia se multiplico por cinco. Ahora las
   * tres piezas piden la misma cadena.
   */
  it("el aspecto del control tiene una sola definición", () => {
    /* `components/ui/select.tsx` se incorporo el 2026-11-18. Era la SEXTA
       copia del aspecto y se me habia pasado por estar en las piezas base:
       se homologo a mano con `Input` y por eso conservaba lo que `Input`
       tenia entonces --`shadow-xs`, `rounded-lg` y `text-sm` fijo--. */
    const PIEZAS_DE_CONTROL = [
      "components/ui/input.tsx",
      "components/ui/select.tsx",
      "components/ui/textarea.tsx",
      "shared/ui/Desplegable.tsx",
    ];
    const sinPedirla = PIEZAS_DE_CONTROL.filter(
      (ruta) => !/CLASE_CONTROL/.test(contenido(join(RAIZ, ...ruta.split("/"))))
    );
    expect(
      sinPedirla,
      "El borde, el fondo, el radio, el foco y el deshabilitado del control " +
        "salen de `CLASE_CONTROL` en `shared/ui/controles.ts`. Lo propio de " +
        "cada pieza es su alto."
    ).toEqual([]);

    /* Y el control no tiene relieve: `Input` y `Textarea` llevaban `shadow-xs`
       --la sombra NEGRA de Tailwind al 5 %-- y un desplegable llevaba
       `shadow-rel-card`, una sombra de tarjeta de 24 px bajo un control de 40.
       La senal de un control es su borde, su cambio al pasar el puntero y su
       anillo de foco. */
    /* El `(?:^|[\s"])` es lo que distingue la CLASE `shadow-xs` del nombre de
       la propiedad `box-shadow`, que la cadena nombra con razón dentro de
       `transition-[…]`: el anillo de foco se anima, así que la transición
       tiene que incluirla. Sin eso, el guardia señalaba la propiedad que hace
       falta para que el foco aparezca suave. */
    const clasesDelControl = contenido(join(RAIZ, "shared", "ui", "controles.ts"));
    expect(/(?:^|[\s"])shadow-/.test(clasesDelControl)).toBe(false);
  });

  /**
   * En el perimetro, el radio de una caja es uno de los tres de la casa.
   *
   * `rounded-md` NO es otro nombre del radio de control: es `--radius` menos
   * 2 px, un cuarto valor. Cinco desplegables y una fila de casilla lo usaban,
   * asi que tenian la esquina 2 px mas cerrada que el campo de al lado. Es el
   * mismo defecto que ya arreglo `Textarea`, repetido en otra pieza.
   */
  it("en el perímetro no hay un cuarto radio de caja", () => {
    const culpables = DENTRO_DEL_PERIMETRO.filter((ruta) =>
      /\brounded-md\b/.test(contenido(ruta))
    ).map(comoRuta);

    expect(
      culpables,
      "`rounded-md` son 2 px menos que `rounded-rel-control`, no otro nombre " +
        "del mismo valor. La escala de cajas tiene tres: control, tarjeta y panel."
    ).toEqual([]);
  });

  /**
   * Ningún fuente lleva un carácter de control invisible.
   *
   * No es higiene: es el guardia de un defecto que ya pasó cinco veces y que
   * la última vez **falseó una medida**. Al escribir una expresión regular
   * desde un script, un `\b` se convirtió en el byte 0x08 —retroceso—, así que
   * el patrón que debía buscar `rounded-lg` buscaba un carácter que no existe
   * en ningún fichero. Encontraba cero, y cero culpables se lee igual que
   * «cerrado»: el informe dio ese frente al 100 % con un instrumento que no
   * medía nada. La cifra resultó ser correcta, comprobada aparte, pero eso fue
   * suerte.
   *
   * Un carácter de control no se ve al leer el código ni al mirar la pantalla,
   * y ni TypeScript ni el empaquetador se quejan: dentro de una expresión
   * regular es un carácter válido. Esta prueba es el único sitio donde puede
   * salir a la luz.
   */
  it("ningún fuente lleva caracteres de control invisibles", () => {
    // Tabulador, salto de línea y retorno de carro son los únicos legítimos.
    const PERMITIDOS = new Set([9, 10, 13]);
    const sucios = TODOS.filter((ruta) => {
      const texto = readFileSync(ruta, "utf-8");
      for (let i = 0; i < texto.length; i += 1) {
        const codigo = texto.charCodeAt(i);
        if (codigo < 32 && !PERMITIDOS.has(codigo)) return true;
      }
      return false;
    }).map(comoRuta);

    expect(
      sucios,
      "Hay un carácter de control invisible en el fuente. Casi siempre es una " +
        "barra invertida que se perdió al escribir el fichero desde un script: " +
        "`\\b` acabó siendo el byte 0x08. Reescribe la expresión regular a mano."
    ).toEqual([]);
  });

  /**
   * Ninguna pantalla con lista anuncia su vacío en un párrafo suelto.
   *
   * La pieza existe, está en la casa y distingue las dos cosas que no son lo
   * mismo: «no hay nada todavía» y «tu filtro no encaja». Confundirlas hace
   * creer a alguien que perdió su información, y la lista de usuarios de
   * superadmin lo hacía literalmente: decía «no hay usuarios para esta
   * búsqueda» con la pantalla recien cargada y sin búsqueda escrita.
   *
   * Un párrafo gris tampoco lleva la acción que resuelve el vacío. En el
   * constructor de encuestas el mensaje y el botón que lo arregla estaban en
   * dos bloques separados por una lista vacía.
   */
  it("la pantalla con lista no anuncia su vacío en texto", () => {
    /* Los cuatro que quedan NO son deuda, y cada uno por una razón distinta:

         - `Evaluacion.tsx` no tiene un vacío: «Todavía no. Puedes volver a
           intentarlo» es el resultado de un intento, no una ausencia. Lo caza
           la medida, no la pantalla.
         - `SelectorCuestionarioBanco.tsx` es la pista de UN campo, no la zona
           de contenido de una pantalla. Una caja de puntos para un desplegable
           pesa más que lo que anuncia.
         - `RoleSidebar.tsx` vive sobre la barra oscura, y la pieza se pinta con
           los tokens de superficie clara. Ponerla ahí es texto invisible.
         - `ServicioAreasSheet.tsx` lo dice dentro de una sublista de casillas
           de un panel lateral, debajo de su propio buscador.

       La lista solo puede menguar. */
    const CON_MOTIVO = [
      "features/capacitaciones/components/SelectorCuestionarioBanco.tsx",
      "features/navigation/components/RoleSidebar.tsx",
      "features/participacion/Evaluacion.tsx",
      "pages/cx/ServicioAreasSheet.tsx",
    ];
    const LISTA = /<TablaDatos\b|<ul\b|\.map\(/;
    const ANUNCIO = /No hay |Aun no|Aún no|Todavía no|Sin resultados|Sin datos|Sin registros/;
    const PIEZA = /<EstadoVacio\b|<SinDatos\b|<IllustratedEmptyState\b|<SinResultados\b|vacio=/;

    const loAnunciaAMano = (ruta: string) => {
      const texto = contenido(ruta);
      return LISTA.test(texto) && ANUNCIO.test(texto) && !PIEZA.test(texto);
    };

    const culpables = DENTRO_DEL_PERIMETRO.filter((ruta) => {
      if (CON_MOTIVO.includes(comoRuta(ruta))) return false;
      return loAnunciaAMano(ruta);
    }).map(comoRuta);

    expect(
      culpables,
      "Usa `EstadoVacio` o `SinResultados` de `@/shared/ui/EstadoVacio`. No " +
        "son la misma pantalla: la primera es «no hay nada todavía» y lleva " +
        "la acción que lo resuelve; la segunda es «el filtro no encaja» y " +
        "lleva el botón de quitarlo. Con `escena=\"ninguna\"` las dos dan " +
        "la estructura sin dibujo, que es lo que toca en superadmin."
    ).toEqual([]);

    // Y la lista no se queda con nombres que ya cumplen.
    const siguen = DENTRO_DEL_PERIMETRO.filter(
      (ruta) => CON_MOTIVO.includes(comoRuta(ruta)) && loAnunciaAMano(ruta)
    ).map(comoRuta);
    expect(siguen.sort()).toEqual([...CON_MOTIVO].sort());
  });

  /**
   * El alto del control tiene DOS valores, y los dos tienen nombre.
   *
   * Tenía tres y ninguno tenía nombre: 40 px el campo de la casa en 148
   * sitios, 48 el formulario público de participación y 56 la pantalla de
   * entrada, cada uno escrito a mano donde hiciera falta. El 2026-11-18 el
   * dueño del producto cerró la decisión en **44 px**, el mínimo
   * recomendado para el pulgar, y la puerta de entrada se quedó en 56 como
   * lo que siempre fue: una tarea por pantalla, sin presión de densidad.
   *
   * Lo que esta prueba impide no es un tercer valor —eso es una decisión de
   * producto y se toma a propósito— sino que aparezca **sin que nadie lo
   * decida**, que es como aparecieron los tres anteriores.
   */
  it("el alto del control tiene dos valores con nombre", () => {
    const CONTROLES = contenido(
      TODOS.find((ruta) => comoRuta(ruta) === "shared/ui/controles.ts")!
    );
    const valores = [...CONTROLES.matchAll(/^ {2}([a-z]+): "h-\d+",$/gm)].map(
      (coincidencia) => coincidencia[1]
    );

    expect(
      valores,
      "Añadir un alto de control es una decisión de producto: afecta a la " +
        "densidad de todos los formularios. Si es deliberada, actualiza esta " +
        "prueba; si no lo es, usa `ALTO_CONTROL.normal`."
    ).toEqual(["normal", "entrada"]);

    // Y las piezas lo piden en vez de escribir un numero.
    const PIEZAS_CON_ALTO = [
      "components/ui/input.tsx",
      "components/ui/select.tsx",
      "shared/ui/Desplegable.tsx",
    ];
    const conAltoAMano = PIEZAS_CON_ALTO.filter((ruta) => {
      const texto = contenido(join(RAIZ, ...ruta.split("/")));
      return !/ALTO_CONTROL/.test(texto) || /"[^"]*\bh-(?:8|9|10|11|12|14)\b/.test(texto);
    });
    expect(
      conAltoAMano,
      "El alto de la pieza sale de `ALTO_CONTROL`, no de un `h-10` escrito a mano."
    ).toEqual([]);
  });

  /**
   * El campo de texto del perímetro sale de la pieza.
   *
   * El formulario público de participación —el que rellena alguien que no
   * conoce el producto, casi siempre desde el móvil— tenía sus siete
   * controles escritos a mano, con **anillo de foco de 2 px**: el que la casa
   * descartó por no verse sobre blanco. El motivo escrito para no usar la
   * pieza era que hacían falta `inputMode`, `autoComplete` y `enterKeyHint`,
   * y el motivo era falso: `Input` ES un `<input>` nativo que reenvía todas
   * sus propiedades. En el mismo fichero cinco campos ya usaban la pieza.
   */
  it("el campo de texto del perímetro sale de la pieza", () => {
    /* Una casilla o un radio crudos sí son legítimos: lo que se dibuja ahí no
       es el control de texto sino una marca, y la casa tiene `Casilla` y
       `OpcionesExcluyentes` construidos sobre el elemento nativo. Estos dos
       los usan dentro de una lista de opciones. La lista solo puede menguar. */
    const DE_CASILLA_O_RADIO = [
      "features/capacitaciones/components/ConstructorEvaluacion.tsx",
      "pages/cx/CalificacionPublicaPage.tsx",
    ];
    const usaInputCrudo = (ruta: string) => /<input/.test(contenido(ruta));

    const culpables = DENTRO_DEL_PERIMETRO.filter((ruta) => {
      if (DE_CASILLA_O_RADIO.includes(comoRuta(ruta))) return false;
      return usaInputCrudo(ruta);
    }).map(comoRuta);

    expect(
      culpables,
      "Usa `Input` de `@/components/ui/input`. Es el mismo `<input>` nativo " +
        "con el aspecto de la casa: reenvía `inputMode`, `autoComplete` y " +
        "`enterKeyHint` igual que uno escrito a mano, y a cambio trae el " +
        "anillo de 4 px, el estado deshabilitado y el alto que se decidió."
    ).toEqual([]);

    // Y la lista no se queda con nombres que ya cumplen.
    const siguen = DENTRO_DEL_PERIMETRO.filter(
      (ruta) => DE_CASILLA_O_RADIO.includes(comoRuta(ruta)) && usaInputCrudo(ruta)
    ).map(comoRuta);
    expect(siguen.sort()).toEqual([...DE_CASILLA_O_RADIO].sort());
  });
  /**
   * La duración y la curva salen del sistema, también en las piezas.
   *
   * `transition` a secas ya es de la casa: la configuración cambió el valor
   * por defecto de Tailwind, así que 180 sitios pasaron a la curva correcta
   * sin tocar ninguno. Lo que se escapa de eso es un número suelto
   * (`duration-200`) o una curva de Tailwind (`ease-linear`): el día que el
   * sistema cambie, esos no se enteran.
   *
   * Se vigila en las PIEZAS también, y no solo en el perímetro, porque ahí es
   * donde vive casi todo el movimiento: una pieza con la curva de Tailwind se
   * la pasa a todo el que la use. Así llegaron `ease-in-out` y 300/500 ms al
   * panel lateral, que es la puerta del menú en móvil.
   */
  it("la duración y la curva salen del sistema", () => {
    /* Las tres carpetas de `components/ui` que son de Psicosocial: viven
       entre las piezas por donde se colocaron, no por lo que son. */
    const DE_PSICOSOCIAL_EN_PIEZAS = [
      "components/ui/preguntas/",
      "components/ui/reportes/",
      "components/ui/usuarios/",
    ];
    const A_MANO = /\bduration-\d+\b|\bease-(?:in|out|linear|in-out)\b/g;

    const culpables: string[] = [];
    for (const ruta of TODOS) {
      const r = comoRuta(ruta);
      if (esPsicosocial(r) || DE_PSICOSOCIAL_EN_PIEZAS.some((d) => r.startsWith(d))) continue;
      const sueltas = [...contenido(ruta).matchAll(A_MANO)].map((m) => m[0]);
      if (sueltas.length > 0) culpables.push(`${r}: ${[...new Set(sueltas)].join(", ")}`);
    }

    expect(
      culpables,
      "Usa `duration-press|exit|enter|context|attention` y `ease-rel-out`, o " +
        "escribe `transition` a secas y deja que la casa ponga las dos."
    ).toEqual([]);
  });
});

/**
 * Reutilizar antes de construir, comprobado y no solo escrito.
 *
 * Las instrucciones (`AGENTS.md`, las skills) piden buscar en el kit y, si falta
 * una pieza, crearla en `shared/ui` y sumarla al catálogo en el mismo cambio.
 * Nadie lo comprobaba. Estas guardias sí: una pieza nueva sin catálogo, sin
 * fila en la guía o sin cabecera falla, y una pantalla que se dibuja su propia
 * gráfica también. Las listas son deuda anterior y solo pueden menguar.
 */
describe("el kit se mantiene al día", () => {
  const PIEZAS = TODOS.map(comoRuta).filter(
    (r) => r.startsWith("shared/ui/") && r.endsWith(".tsx"),
  );
  const fuente = (r: string) => readFileSync(join(RAIZ, r), "utf-8");
  const catalogo = TODOS.filter((r) => comoRuta(r).startsWith("pages/dev/"))
    .map((r) => readFileSync(r, "utf-8"))
    .join("\n");
  const guia = readFileSync(join(process.cwd(), "docs/GUIA_UI_KIT.md"), "utf-8");

  const sinCatalogo = (r: string) => !new RegExp(r.replace(/\.tsx$/, "") + "(?![A-Za-z0-9_/])").test(catalogo);
  const sinGuia = (r: string) =>
    !new RegExp(`(?<![A-Za-z0-9_])${r.split("/").pop()!.replace(/\.tsx$/, "")}(?![A-Za-z0-9_])`).test(guia);
  const sinCabecera = (r: string) => !/^\s*(\/\/|\/\*)/.test(fuente(r));

  const DEUDA_CATALOGO: string[] = [
    "shared/ui/Autorizaciones.tsx",
    "shared/ui/BotonVolver.tsx",
    "shared/ui/CabeceraParticipante.tsx",
    "shared/ui/CodigoQr.tsx",
    "shared/ui/Escena.tsx",
    "shared/ui/ListaOrdenable.tsx",
    "shared/ui/Panel.tsx",
    "shared/ui/TransicionDePagina.tsx",
    "shared/ui/illustration/IllustratedEmptyState.tsx",
    "shared/ui/illustration/IllustratedFormSheet.tsx",
    "shared/ui/illustration/IllustratedHero.tsx",
    "shared/ui/illustration/Illustration.tsx",
    "shared/ui/illustration/IllustrationSurface.tsx",
    "shared/ui/tablero/AvatarPersona.tsx",
    "shared/ui/tablero/DialogoTransicion.tsx",
    "shared/ui/tablero/IndicadorPrioridad.tsx",
    "shared/ui/tablero/ListaTareas.tsx",
    "shared/ui/tablero/PanelTarea.tsx",
    "shared/ui/tablero/Tablero.tsx",
    "shared/ui/tablero/TarjetaTarea.tsx",
    "shared/ui/tablero/VistaTareas.tsx",
  ];
  const DEUDA_GUIA: string[] = [
    "shared/ui/Autorizaciones.tsx",
    "shared/ui/Ayuda.tsx",
    "shared/ui/BotonVolver.tsx",
    "shared/ui/CabeceraParticipante.tsx",
    "shared/ui/CodigoQr.tsx",
    "shared/ui/DialogoConfirmacion.tsx",
    "shared/ui/Escena.tsx",
    "shared/ui/FiltroChips.tsx",
    "shared/ui/ListaOrdenable.tsx",
    "shared/ui/TransicionDePagina.tsx",
    "shared/ui/illustration/IllustratedEmptyState.tsx",
    "shared/ui/illustration/IllustratedFormSheet.tsx",
    "shared/ui/illustration/IllustratedHero.tsx",
    "shared/ui/tablero/AvatarPersona.tsx",
    "shared/ui/tablero/IndicadorPrioridad.tsx",
    "shared/ui/tablero/ListaTareas.tsx",
    "shared/ui/tablero/PanelTarea.tsx",
    "shared/ui/tablero/Tablero.tsx",
    "shared/ui/tablero/TarjetaTarea.tsx",
  ];
  const DEUDA_CABECERA: string[] = [
    "shared/ui/BotonAccion.tsx",
    "shared/ui/CabeceraParticipante.tsx",
    "shared/ui/DatePicker.tsx",
    "shared/ui/illustration/IllustratedFormSheet.tsx",
    "shared/ui/illustration/IllustratedHero.tsx",
    "shared/ui/illustration/Illustration.tsx",
    "shared/ui/illustration/IllustrationSurface.tsx",
  ];

  it.each([
    ["está en el catálogo `/ui-kit`", sinCatalogo, DEUDA_CATALOGO],
    ["está en docs/GUIA_UI_KIT.md", sinGuia, DEUDA_GUIA],
    ["empieza explicando qué es y por qué existe", sinCabecera, DEUDA_CABECERA],
  ])("toda pieza de shared/ui %s", (_regla, incumple, deuda) => {
    const hoy = PIEZAS.filter(incumple).sort();
    expect(hoy, "Una pieza nueva se suma al catálogo y a la guía en el mismo cambio").toEqual([...deuda].sort());
  });

  it("las pantallas no dibujan sus propias gráficas", () => {
    const culpables = DENTRO_DEL_PERIMETRO.filter((ruta) =>
      /<svg\b|from ["'](recharts|chart\.js|react-chartjs-2|d3[\w-]*)["']|conic-gradient/.test(contenido(ruta)),
    ).map(comoRuta);
    expect(
      culpables,
      "Las gráficas salen de `@/shared/ui/reporte`. Si falta una forma, se crea allí.",
    ).toEqual([]);
  });
});
