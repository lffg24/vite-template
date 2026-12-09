// e2e/capacitaciones-flow.spec.ts
//
// El recorrido administrativo completo de Capacitaciones, por el navegador:
// catálogo -> curso -> lecciones -> publicar -> asignar -> enlace.
//
// La API se simula con `page.route`, igual que en `psicosocial-flow.spec.ts`.
// Es lo correcto aquí y no una carencia: esta suite comprueba que la INTERFAZ
// hace las llamadas correctas y reacciona a cada respuesta —incluidos el 403,
// el 422 y el 409— y esos estados son costosos de provocar de verdad. Que el
// backend cumpla su lado ya lo cubre
// `backend/tests/integration/test_cap_api_recorrido_local.py`.

import { expect, test, type Page, type Route } from "@playwright/test";

const API_ORIGIN = "http://127.0.0.1:8000";
const CAP = `${API_ORIGIN}/capacitaciones`;

const usuario = {
  id: "u-1",
  nombre: "Coordinadora HSEQ",
  email: "hseq.demo@abril360.com",
  empresa_id: "empresa-1",
  roles: ["ADMIN_EMPRESA"],
  permissions: [
    "hseq.capacitacion.catalogo.editar",
    "hseq.capacitacion.catalogo.publicar",
    "hseq.capacitacion.asignar",
  ],
};

const estadoOperable = {
  contratado: true,
  vigencia_hasta: "2027-12-31",
  bandera_catalogo: true,
  bandera_asignacion: true,
  // El recorrido publico abierto. No gobierna la administracion, pero decide si
  // lo que se reparte va a servir, y las pantallas ya no ofrecen generar un
  // enlace que al abrirse responderia que no esta habilitado.
  bandera_participacion: true,
  operable: true,
};

const CURSO_ID = "11111111-1111-4111-8111-111111111111";
const VERSION_ID = "22222222-2222-4222-8222-222222222222";
const ASIGNACION_ID = "33333333-3333-4333-8333-333333333333";
const ENLACE_ID = "44444444-4444-4444-8444-444444444444";

async function json(route: Route, body: unknown, status = 200) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
}

/** Capacidades EFECTIVAS: lo que el servidor ya resolvió. */
function capacidades(over: Record<string, unknown> = {}) {
  return {
    empresa_id: "empresa-1",
    roles_plataforma: ["SUPER_ADMIN"],
    puede_editar_catalogo: true,
    puede_publicar: true,
    puede_asignar: true,
    tiene_acceso: true,
    permisos_plataforma: usuario.permissions,
    permisos_empresa: [],
    contratado: true,
    vigencia_hasta: "2027-12-31",
    bandera_catalogo: true,
    bandera_catalogo_empresa: true,
    bandera_asignacion: true,
    bandera_participacion: true,
    ...over,
  };
}

async function sesion(page: Page, capacidadesEfectivas = capacidades()) {
  await page.route(`${API_ORIGIN}/auth/me`, (r) => json(r, usuario));
  // La interfaz decide con ESTO, no con los permisos del JWT. `auth/me` sigue
  // simulado porque el guardia de ruta y el shell lo necesitan, pero ninguna
  // pantalla de Capacitaciones lee ya sus permisos.
  await page.route(`${CAP}/contexto`, (r) => json(r, capacidadesEfectivas));
  await page.route(`${CAP}/modulo/estado`, (r) => json(r, estadoOperable));
  const destinos: string[] = [];
  if (capacidadesEfectivas.puede_editar_catalogo || capacidadesEfectivas.puede_publicar) {
    destinos.push("/capacitaciones/cursos");
  }
  if (capacidadesEfectivas.puede_asignar) destinos.push("/capacitaciones/asignaciones");
  await page.route(`${API_ORIGIN}/acceso/navegacion`, (r) => json(r, { destinos }));
}

function cursoBorrador(over: Record<string, unknown> = {}) {
  return {
    id: CURSO_ID,
    titulo: "Inducción en Seguridad y Salud en el Trabajo",
    categoria: "SST",
    categoria_restringida: false,
    estado: "BORRADOR",
    version_actual: 0,
    descripcion: null,
    objetivos: null,
    temario: null,
    intensidad_horaria_min: null,
    responsable_contenido: null,
    vigencia_meses: null,
    ...over,
  };
}

test.describe("Capacitaciones · recorrido administrativo", () => {
  test("las acciones de una asignación caben en móvil sin scroll horizontal", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await sesion(page);
    await page.route(`${CAP}/asignaciones`, (route) =>
      json(route, [
        {
          id: ASIGNACION_ID,
          curso_id: CURSO_ID,
          curso_titulo: "Inducción en Seguridad y Salud en el Trabajo",
          curso_version_id: VERSION_ID,
          numero_version: 1,
          fecha_objetivo: "2026-09-07",
          vigencia_meses: null,
          estado: "ACTIVA",
          modo_identidad: "INVITACION_INDIVIDUAL",
          enlaces_activos: 1,
          creado_en: "2026-09-05T12:00:00Z",
        },
      ])
    );

    await page.goto("/capacitaciones/asignaciones");
    const cerrar = page.getByRole("button", { name: /^cerrar$/i });
    await expect(cerrar).toBeVisible();
    // Aqui vivia un `toBeInViewport()` a secas, y medía otra cosa: si la ULTIMA
    // accion de la primera tarjeta cae por encima de la linea de flotacion. Eso
    // depende de cuanto ocupe la cabecera —crecio al traer la tipografia de
    // `preprod`— y no de si la pantalla cabe a lo ancho, que es lo que esta
    // prueba dice comprobar. Desplazarse hacia abajo en un telefono no es un
    // defecto; salirse de lado, si.
    await cerrar.scrollIntoViewIfNeeded();
    await expect(cerrar).toBeInViewport();

    // Lo que si es invariante: ninguna accion se sale de su tarjeta ni se monta
    // sobre la vecina. Con las acciones en dos columnas —como estaban— a cada
    // celda le quedaban 76 px y «Invitaciones» se desbordaba encima de
    // «Enlaces»: se veia, pero no se podia pulsar lo que decia.
    const cajas = await page.evaluate(() => {
      const tarjeta = document.querySelector("main ul > li");
      if (!tarjeta) return [];
      const limite = tarjeta.getBoundingClientRect();
      return [...tarjeta.querySelectorAll("button")].map((boton) => {
        const caja = boton.getBoundingClientRect();
        return {
          texto: (boton.textContent ?? "").trim(),
          izq: caja.left,
          der: caja.right,
          arriba: caja.top,
          abajo: caja.bottom,
          limiteIzq: limite.left,
          limiteDer: limite.right,
          // El rotulo no se parte (`whitespace-nowrap`): cuando no cabe, se
          // sale del boton en vez de estrecharlo. La caja sigue midiendo lo
          // mismo, asi que el solape hay que buscarlo AQUI, no en los bordes.
          ancho: boton.clientWidth,
          contenido: boton.scrollWidth,
        };
      });
    });
    expect(cajas.length).toBeGreaterThan(0);
    for (const caja of cajas) {
      expect.soft(caja.izq, `«${caja.texto}» se sale por la izquierda`).toBeGreaterThanOrEqual(
        caja.limiteIzq - 1
      );
      expect.soft(caja.der, `«${caja.texto}» se sale por la derecha`).toBeLessThanOrEqual(
        caja.limiteDer + 1
      );
    }
    for (const caja of cajas) {
      expect
        .soft(caja.contenido, `el rotulo de «${caja.texto}» no cabe en su boton`)
        .toBeLessThanOrEqual(caja.ancho + 1);
    }
    for (let i = 0; i < cajas.length; i += 1) {
      for (let j = i + 1; j < cajas.length; j += 1) {
        const a = cajas[i];
        const b = cajas[j];
        const seMontan =
          a.izq < b.der - 1 && b.izq < a.der - 1 && a.arriba < b.abajo - 1 && b.arriba < a.abajo - 1;
        expect.soft(seMontan, `«${a.texto}» y «${b.texto}» se montan`).toBe(false);
      }
    }

    const medidas = await page.evaluate(() => ({
      anchoVisible: document.documentElement.clientWidth,
      anchoTotal: document.documentElement.scrollWidth,
    }));
    expect(medidas.anchoTotal).toBeLessThanOrEqual(medidas.anchoVisible);
  });

  test("del catálogo vacío al enlace generado", async ({ page }) => {
    // Este único recorrido atraviesa seis pantallas y además paga la
    // compilación en frío de Vite. WebKit puede superar los 90 s sin que una
    // operación individual sea lenta; el límite ampliado queda acotado a esta
    // historia completa y no relaja el tiempo global de las demás pruebas.
    test.setTimeout(180_000);
    await sesion(page);

    // El servidor va cambiando de estado a medida que la interfaz opera, para
    // que la prueba recorra el flujo y no una sucesión de pantallas fijas.
    let publicado = false;
    let leccionesCreadas = 0;
    let asignado = false;

    await page.route(`${CAP}/cursos`, async (route) => {
      if (route.request().method() === "POST") {
        return json(route, { curso_id: CURSO_ID }, 201);
      }
      return json(route, [
        {
          id: CURSO_ID,
          titulo: cursoBorrador().titulo,
          categoria: "SST",
          categoria_restringida: false,
          estado: publicado ? "PUBLICADO" : "BORRADOR",
          version_actual: publicado ? 1 : 0,
          intensidad_horaria_min: 90,
          vigencia_meses: 12,
          lecciones: leccionesCreadas,
        },
      ]);
    });

    await page.route(`${CAP}/cursos/${CURSO_ID}`, async (route) => {
      if (route.request().method() === "PATCH") return route.fulfill({ status: 204, body: "" });
      const faltantes = leccionesCreadas === 0 ? ["al menos una lección"] : [];
      return json(route, {
        curso: cursoBorrador({
          estado: publicado ? "PUBLICADO" : "BORRADOR",
          version_actual: publicado ? 1 : 0,
          temario: "Riesgos del puesto",
          intensidad_horaria_min: 90,
          responsable_contenido: "REL Consilium",
          vigencia_meses: 12,
        }),
        lecciones: Array.from({ length: leccionesCreadas }, (_, i) => ({
          id: `l-${i + 1}`,
          orden: i + 1,
          tipo: "NATIVA",
          titulo: `Lección ${i + 1}`,
          bloques: [{ tipo: "texto", contenido: "Contenido" }],
          recurso: null,
          evaluacion: null,
          duracion_estimada_min: 20,
          obligatoria: true,
        })),
        faltantes,
      });
    });

    await page.route(`${CAP}/cursos/${CURSO_ID}/lecciones`, async (route) => {
      leccionesCreadas += 1;
      return json(route, { leccion_id: `l-${leccionesCreadas}`, orden: leccionesCreadas }, 201);
    });

    await page.route(`${CAP}/cursos/${CURSO_ID}/publicar`, async (route) => {
      publicado = true;
      return json(route, { version_id: VERSION_ID, numero: 1 }, 201);
    });

    await page.route(`${CAP}/versiones-asignables`, (route) =>
      json(route, [
        {
          curso_version_id: VERSION_ID,
          numero_version: 1,
          publicado_en: "2026-09-05T12:00:00Z",
          curso_id: CURSO_ID,
          curso_titulo: cursoBorrador().titulo,
          categoria: "SST",
          categoria_restringida: false,
          intensidad_horaria_min: 90,
          vigencia_meses: 12,
          ya_asignada: asignado,
        },
      ])
    );

    await page.route(`${CAP}/asignaciones`, async (route) => {
      if (route.request().method() === "POST") {
        asignado = true;
        return json(
          route,
          {
            asignacion_id: ASIGNACION_ID,
            curso_id: CURSO_ID,
            curso_version_id: VERSION_ID,
            numero_version: 1,
            vigencia_meses: 12,
          },
          201
        );
      }
      return json(
        route,
        asignado
          ? [
              {
                id: ASIGNACION_ID,
                curso_id: CURSO_ID,
                curso_titulo: cursoBorrador().titulo,
                curso_version_id: VERSION_ID,
                numero_version: 1,
                fecha_objetivo: null,
                vigencia_meses: 12,
                estado: "ACTIVA",
                // Explicito: si el simulacro lo omite, la prueba pasa sobre
                // `undefined` y deja de comprobar el contrato real.
                modo_identidad: "INVITACION_INDIVIDUAL",
                enlaces_activos: 0,
                creado_en: "2026-09-05T12:00:00Z",
              },
            ]
          : []
      );
    });

    await page.route(`${CAP}/asignaciones/${ASIGNACION_ID}/enlaces`, async (route) => {
      if (route.request().method() === "POST") {
        return json(
          route,
          {
            enlace_id: ENLACE_ID,
            token: "token-de-prueba-no-real",
            expira_en: "2026-10-05T12:00:00Z",
            cupo_max: 25,
            curso: cursoBorrador().titulo,
          },
          201
        );
      }
      return json(route, []);
    });

    // --- 1 · catálogo: el borrador está y lleva a «Continuar» -----------------
    await page.goto("/capacitaciones/cursos");
    await expect(page.getByRole("heading", { name: "Catálogo de cursos" })).toBeVisible();
    await page.getByRole("button", { name: /continuar/i }).first().click();

    // --- 2 · A-05 sabe qué falta sin haber intentado publicar -----------------
    await expect(page.getByText("al menos una lección")).toBeVisible();
    await expect(page.getByRole("button", { name: /publicar versión 1/i })).toBeDisabled();

    // --- 3 · A-04 · agregar una lección ---------------------------------------
    await page.getByRole("button", { name: /^agregar lección$/i }).click();
    // Las consultas van dentro del panel: «Título» existe tambien en el
    // formulario del curso que queda debajo, y una consulta global las mezcla.
    const panelLeccion = page.getByRole("dialog");
    await panelLeccion.getByLabel(/^título/i).fill("Riesgos del puesto");
    await panelLeccion.getByLabel(/^contenido$/i).fill("Los riesgos mecánicos son…");
    await panelLeccion.getByRole("button", { name: /^agregar lección$/i }).click();

    // --- 4 · A-05 · el checklist se vacía y el botón se habilita --------------
    await expect(page.getByText(/cumple todo lo que exige el validador/i)).toBeVisible();
    const publicar = page.getByRole("button", { name: /publicar versión 1/i });
    await expect(publicar).toBeEnabled();
    await publicar.click();

    // La confirmación dice qué se está congelando ANTES de congelarlo.
    await expect(page.getByText(/queda congelada e inmutable/i)).toBeVisible();
    await page.getByRole("button", { name: /congelar la versión/i }).click();

    // --- 5 · A-11 · asignar la versión recién publicada ------------------------
    await page.goto("/capacitaciones/asignaciones");
    await expect(page.getByText(/todavía no se ha asignado/i)).toBeVisible();
    await page.getByRole("button", { name: /asignar el primero/i }).click();
    const panelAsignar = page.getByRole("dialog");
    await panelAsignar.getByLabel(/curso y versión/i).click();
    await page.getByRole("option", { name: /v1/ }).click();
    await panelAsignar.getByRole("button", { name: /^asignar curso$/i }).click();

    // --- 6 · A-12 · generar el enlace ------------------------------------------
    await expect(page.getByText(/sin acceso/i).first()).toBeVisible();
    // Nombre EXACTO y dentro de la tabla, por dos motivos que se acumularon:
    // el menú tiene su propia entrada «Enlaces de grupo», y desde que la tabla
    // ordena, su encabezado «Enlaces activos» es tambien un boton — y va antes
    // en el DOM, asi que un `/enlaces/i` suelto ordenaba la columna en vez de
    // abrir la asignacion.
    await page
      .getByRole("table")
      .getByRole("button", { name: /más acciones para/i })
      .click();
    await page.getByRole("button", { name: /^enlaces de grupo$/i }).click();
    await expect(page.getByText(/nadie puede entrar todavía/i)).toBeVisible();
    await page.getByRole("button", { name: /generar el primero/i }).click();
    await page.getByRole("dialog").getByRole("button", { name: /^generar enlace$/i }).click();

    // El token aparece UNA vez, con el aviso de que no se recupera.
    //
    // Ya NO hay un segundo aviso de «todavía no lo repartas»: se retiró cuando
    // `/c/:token` empezó a existir. Se comprueba que no volvió, porque decirle a
    // alguien que no reparta un enlace que funciona hace tanto daño como
    // dejarle repartir uno que no.
    const dialogoEnlace = page.getByRole("dialog", { name: "Ya puedes repartirlo" });
    await expect(dialogoEnlace).toContainText(/no se puede volver a ver/i);
    const medirVelo = () => dialogoEnlace.evaluate((el) => {
      const rect = el.parentElement!.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, vw: window.innerWidth, vh: window.innerHeight };
    });
    const veloEnlace = await medirVelo();
    expect(veloEnlace).toEqual({ x: 0, y: 0, width: veloEnlace.vw, height: veloEnlace.vh, vw: veloEnlace.vw, vh: veloEnlace.vh });
    await page.setViewportSize({ width: 390, height: 844 });
    const veloMovil = await medirVelo();
    expect(veloMovil).toEqual({ x: 0, y: 0, width: 390, height: 844, vw: 390, vh: 844 });
    await expect(page.getByRole("alert")).toHaveCount(0);
    expect(
      ((await dialogoEnlace.textContent()) ?? "").match(
        /no se puede volver a ver/gi
      )?.length
    ).toBe(1);
    await expect(page.getByLabel(/enlace para compartir/i)).toHaveValue(
      /token-de-prueba-no-real/
    );
    const cerrarEnlace = page.getByRole("button", { name: /ya lo copié/i });
    await cerrarEnlace.focus();
    await expect(cerrarEnlace).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByLabel(/enlace para compartir/i)).toHaveCount(0);
  });

  test("un 403 lleva al estado del módulo, que separa las tres condiciones", async ({ page }) => {
    // El 403 cubre contrato, bandera y permiso. La pantalla que los distingue
    // es A-08: repetir «sin permiso» dejaría el diagnóstico por eliminación.
    await sesion(page, capacidades({
      puede_editar_catalogo: true,
      puede_publicar: false,
      tiene_acceso: true,
    }));
    await page.route(`${CAP}/cursos`, (route) =>
      json(route, { detail: "La funcionalidad está deshabilitada." }, 403)
    );
    await page.route(`${CAP}/modulo/estado`, (route) =>
      json(route, {
        contratado: true,
        vigencia_hasta: "2027-12-31",
        // La empresa tiene un ajuste propio APAGADO, y la global ENCENDIDA.
        // El catálogo lo decide la global: si A-08 pintara la de empresa diría
        // «no cumple» mientras el catálogo funciona.
        bandera_catalogo: false,
        bandera_catalogo_global: true,
        bandera_asignacion: null,
        operable: false,
      })
    );

    await page.goto("/capacitaciones/cursos");

    // La navegación efectiva ofrece las capacidades que el contexto resolvió.
    // El 403 posterior puede aparecer si la configuración cambia entre esa
    // lectura y la consulta, y debe conducir al diagnóstico actualizado.
    await expect(
      page.getByRole("navigation").getByRole("link", { name: "Catálogo" })
    ).toBeVisible();
    await expect(
      page.getByRole("navigation").getByRole("link", { name: "Asignaciones" })
    ).toBeVisible();

    await page.getByRole("link", { name: /ver estado del módulo/i }).click();

    await expect(page.getByText("El módulo no está operativo")).toBeVisible();
    await expect(page.getByText("1 · Contrato del módulo").locator("..")).toContainText(
      "Cumple"
    );
    await expect(page.getByText("2 · Habilitación del catálogo").locator("..")).toContainText(
      "Cumple"
    );
    // Y la nota explica que el ajuste de la empresa existe pero no aplica.
    await expect(page.getByText(/ajuste propio de la bandera/i)).toContainText(
      /no aplica/i
    );
    // «Sin declarar» y «apagada» bloquean igual pero se arreglan distinto: una
    // es configuración que falta, la otra una decisión que alguien tomó.
    await expect(
      page.getByText("3 · Habilitación de asignaciones").locator("..")
    ).toContainText("Sin declarar");
  });

  test("sin permiso de publicar, el módulo se abre pero A-05 lo explica", async ({ page }) => {
    // Puede redactar, no publicar. Es una capacidad efectiva, no un permiso
    // suelto: el servidor ya resolvió contrato y bandera.
    await sesion(page, capacidades({ puede_publicar: false }));
    await page.route(`${CAP}/cursos/${CURSO_ID}`, (route) =>
      json(route, {
        curso: cursoBorrador({
          temario: "t",
          intensidad_horaria_min: 90,
          responsable_contenido: "REL",
        }),
        lecciones: [
          {
            id: "l-1",
            orden: 1,
            tipo: "NATIVA",
            titulo: "Lección 1",
            bloques: [{ tipo: "texto", contenido: "c" }],
            recurso: null,
            evaluacion: null,
            duracion_estimada_min: 20,
            obligatoria: true,
          },
        ],
        faltantes: [],
      })
    );

    await page.goto(`/capacitaciones/cursos/${CURSO_ID}`);

    // El curso está completo y aun así no se puede publicar: son dos bloqueos
    // distintos y la pantalla dice cuál es.
    await expect(page.getByText(/cumple todo lo que exige el validador/i)).toBeVisible();
    await expect(page.getByText(/permite redactar, pero no publicar/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /publicar versión 1/i })).toBeDisabled();
  });

  test("sin ninguna capacidad, el módulo lo dice sin revelar el contrato", async ({
    page,
  }) => {
    // Antes esto lo resolvía el guardia de ruta comparando permisos del JWT,
    // que no conoce las asignaciones con alcance: expulsaba a usuarios que el
    // backend sí autoriza. Ahora decide el contexto, y la pantalla no dice por
    // qué —la causa puede ser el contrato de la empresa, que no lee cualquiera.
    await sesion(
      page,
      capacidades({
        puede_editar_catalogo: false,
        puede_publicar: false,
        puede_asignar: false,
        tiene_acceso: false,
        roles_plataforma: [],
        permisos_plataforma: [],
        contratado: null,
        vigencia_hasta: null,
      })
    );

    await page.goto("/capacitaciones/cursos");
    await expect(page.getByRole("alert")).toContainText(/no tienes acceso/i);
    await expect(page.getByText(/contratado|vigencia/i)).toHaveCount(0);
  });

  test("es operable con el teclado y el foco se ve", async ({ page }) => {
    await sesion(page);
    await page.route(`${CAP}/cursos`, (route) => json(route, []));

    await page.goto("/capacitaciones/cursos");
    await expect(page.getByText(/todavía no hay cursos/i)).toBeVisible();

    // El salto es el primer control del DOM y acepta foco de teclado. No se usa
    // `keyboard.press("Tab")` como origen: WebKit puede conservar el foco en el
    // chrome del navegador, fuera del documento, y volvería no determinista una
    // propiedad que sí pertenece a la página.
    const salto = page.getByRole("link", { name: /saltar al contenido/i });
    const primerControl = page.locator("a[href], button:not([disabled]), input, select, textarea").first();
    await expect(primerControl).toHaveText(/saltar al contenido/i);
    await salto.focus();
    await expect(salto).toBeFocused();
  });

  test("con el acceso publico cerrado NO ofrece generar el enlace", async ({ page }) => {
    // El defecto no era que se pudiera generar: era el ORDEN. Se creaba el
    // curso, se asignaba, se generaba el enlace, se imprimia la hoja, se
    // repartia... y el rechazo aparecia al abrirlo, delante de la persona a la
    // que se le acababa de dar. Y como el token se muestra una sola vez, habria
    // que volver a generarlo despues.
    await sesion(page, capacidades({ bandera_participacion: false }));
    await page.route(`${CAP}/asignaciones`, (route) =>
      json(route, [
        {
          id: ASIGNACION_ID,
          curso_id: CURSO_ID,
          curso_titulo: "Induccion en Seguridad y Salud en el Trabajo",
          curso_version_id: VERSION_ID,
          numero_version: 1,
          fecha_objetivo: null,
          vigencia_meses: null,
          estado: "ACTIVA",
          modo_identidad: "AUTODECLARADA",
          enlaces_activos: 0,
          creado_en: "2026-09-05T12:00:00Z",
        },
      ])
    );
    await page.route(`${CAP}/asignaciones/${ASIGNACION_ID}/enlaces`, (route) =>
      json(route, [])
    );

    await page.goto(`/capacitaciones/asignaciones/${ASIGNACION_ID}/enlaces`);

    await expect(
      page.getByText(/el acceso público está cerrado para esta empresa/i)
    ).toBeVisible();
    // Y no se ofrece: un aviso que se puede ignorar se ignora, y aqui no hay
    // nada que ganar intentandolo.
    await expect(
      page.getByRole("button", { name: /generar enlace/i })
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /generar el primero/i })
    ).toHaveCount(0);
  });
});
