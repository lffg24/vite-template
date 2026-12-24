import { expect, test, type Page } from "@playwright/test";
import { issueDePrueba } from "../src/features/gestion/pruebas";

const espacioId = "22222222-2222-4222-8222-222222222222";
const proyectoId = "33333333-3333-4333-8333-333333333333";

async function simularApiPersonal(page: Page) {
  const espacios: Array<Record<string, unknown>> = [];
  const proyectos: Array<Record<string, unknown>> = [];
  const issues: Array<Record<string, any>> = [];
  const comentarios: Array<Record<string, unknown>> = [];
  const historial: Array<Record<string, unknown>> = [];
  const rutasUsadas: string[] = [];
  let numeroIssue = 0;
  const espacio = {
    id: espacioId, nombre: "Mi espacio", estado: "ACTIVO",
    creado_en: "2026-12-01T12:00:00Z", actualizado_en: "2026-12-01T12:00:00Z",
  };
  const proyecto = {
    id: proyectoId, espacio_id: espacioId, clave: "PER", nombre: "Trabajo personal",
    descripcion: null, estado: "ACTIVO", creado_en: "2026-12-01T12:00:00Z",
    actualizado_en: "2026-12-01T12:00:00Z",
  };
  const configuracion = {
    version: 1,
    definicion: {
      profundidad_maxima: 4,
      tipos: [
        { codigo: "TAREA", nombre: "Tarea", es_subtarea: false, archivado: false, orden: 0 },
        { codigo: "SUBTAREA", nombre: "Subtarea", es_subtarea: true, archivado: false, orden: 1 },
      ],
      jerarquia: [{ padre: "TAREA", hijo: "SUBTAREA" }], campos: [],
      flujos: [{
        tipo: "TAREA",
        estados: [
          { codigo: "POR_HACER", nombre: "Por hacer", categoria: "POR_HACER", inicial: true, archivado: false, orden: 0 },
          { codigo: "EN_CURSO", nombre: "En curso", categoria: "EN_CURSO", inicial: false, archivado: false, orden: 1 },
        ],
        transiciones: [{ desde: "POR_HACER", hacia: "EN_CURSO", condiciones: {} }],
      }],
    },
  };

  await page.route("http://127.0.0.1:8000/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const { pathname } = url;
    if (pathname.startsWith("/gestion/personal/")) rutasUsadas.push(`${request.method()} ${pathname}`);
    let status = 200;
    let body: unknown = {};

    if (pathname === "/auth/me") {
      body = { id: 7, nombre: "QA personal", empresa_id: null, roles: [], permissions: ["gestion.personal.access"] };
    } else if (pathname === "/acceso/navegacion") {
      body = { version: 1, empresa_id: null, destinos: ["/gestion/personal"] };
    } else if (pathname === "/gestion/personal/espacios" && request.method() === "GET") {
      body = { items: espacios, siguiente: null };
    } else if (pathname === "/gestion/personal/espacios" && request.method() === "POST") {
      espacios.push(espacio); status = 201; body = espacio;
    } else if (pathname === `/gestion/personal/espacios/${espacioId}/proyectos` && request.method() === "GET") {
      body = { items: proyectos, siguiente: null };
    } else if (pathname === `/gestion/personal/espacios/${espacioId}/proyectos` && request.method() === "POST") {
      proyectos.push(proyecto); status = 201; body = proyecto;
    } else if (pathname === `/gestion/personal/espacios/${espacioId}/proyectos/${proyectoId}` && request.method() === "GET") {
      body = proyecto;
    } else if (pathname === `/gestion/personal/espacios/${espacioId}/configuracion` && request.method() === "GET") {
      body = configuracion;
    } else if (pathname === `/gestion/personal/espacios/${espacioId}/proyectos/${proyectoId}/issues` && request.method() === "GET") {
      body = { items: issues, siguiente: null };
    } else if (pathname === `/gestion/personal/espacios/${espacioId}/proyectos/${proyectoId}/issues` && request.method() === "POST") {
      const payload = request.postDataJSON() as { titulo: string; tipo_codigo: string; prioridad: string; padre_issue_id?: string };
      if (payload.padre_issue_id) rutasUsadas.push(`SUBTAREA padre=${payload.padre_issue_id}`);
      numeroIssue += 1;
      const creada = {
        ...issueDePrueba(),
        id: `issue-${numeroIssue}`, espacio_id: espacioId, proyecto_id: proyectoId, clave: `PER-${numeroIssue}`, numero: numeroIssue,
        tipo_codigo: payload.tipo_codigo, tipo_nombre: payload.tipo_codigo === "SUBTAREA" ? "Subtarea" : "Tarea", estado_codigo: "POR_HACER", estado_nombre: "Por hacer",
        estado_categoria: "POR_HACER", padre_issue_id: payload.padre_issue_id ?? null, titulo: payload.titulo, descripcion: null,
        prioridad: payload.prioridad, asignado_a: null, campos: {}, orden: "U", version: 1,
        estado_registro: "ACTIVO", creado_por: 7, creado_en: "2026-12-01T12:00:00Z",
        actualizado_en: "2026-12-01T12:00:00Z",
      };
      issues.push(creada); status = 201; body = creada;
      historial.push({ id: `evento-creado-${numeroIssue}`, tipo: "CREADO", actor_id: 7, nombre: "QA personal", anterior: null, nuevo: { titulo: payload.titulo }, creado_en: "2026-12-01T12:00:00Z" });
    } else if (pathname.endsWith("/issues/issue-1") && request.method() === "PATCH") {
      const payload = request.postDataJSON() as { titulo?: string; version_esperada: number };
      if (payload.version_esperada !== issues[0].version) {
        await route.fulfill({ status: 409, json: { detail: "La versión del issue cambió." } });
        return;
      }
      const { version_esperada: _, ...enviados } = payload;
      Object.assign(issues[0], enviados);
      issues[0].version += 1;
      body = issues[0];
      historial.push({ id: "evento-edicion", tipo: "EDITADO", actor_id: 7, nombre: "QA personal", anterior: { titulo: "Preparar seguimiento personal" }, nuevo: { titulo: payload.titulo }, creado_en: "2026-12-01T12:00:30Z" });
    } else if (pathname.endsWith("/transiciones") && request.method() === "POST") {
      const payload = request.postDataJSON() as { estado_destino: string };
      issues[0].estado_codigo = payload.estado_destino;
      issues[0].estado_nombre = "En curso";
      issues[0].estado_categoria = "EN_CURSO";
      issues[0].version += 1;
      body = issues[0];
      historial.push({ id: "evento-2", tipo: "TRANSICION", actor_id: 7, nombre: "QA personal", anterior: { estado: "POR_HACER" }, nuevo: { estado: "EN_CURSO" }, creado_en: "2026-12-01T12:01:00Z" });
    } else if (pathname.endsWith("/comentarios") && request.method() === "GET") {
      body = { items: comentarios, siguiente: null };
    } else if (pathname.endsWith("/historial") && request.method() === "GET") {
      body = { items: historial, siguiente: null };
    } else if (pathname.endsWith("/comentarios") && request.method() === "POST") {
      const payload = request.postDataJSON() as { contenido: string };
      const comentario = { id: "comentario-1", autor_id: 7, nombre: "QA personal", contenido: payload.contenido, version: 1, creado_en: "2026-12-01T12:02:00Z", actualizado_en: "2026-12-01T12:02:00Z" };
      comentarios.push(comentario); status = 201; body = comentario;
      historial.push({ id: "evento-3", tipo: "COMENTARIO_CREADO", actor_id: 7, nombre: "QA personal", anterior: null, nuevo: { comentario_id: comentario.id }, creado_en: "2026-12-01T12:02:00Z" });
    } else {
      status = 404;
      body = { detail: `Ruta de prueba no simulada: ${request.method()} ${pathname}` };
    }
    await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  });

  return rutasUsadas;
}

test("Gestión personal crea espacio, abre proyecto, crea issue, transiciona y comenta sin empresa", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "La revisión visual se ejecuta una vez en Chromium.");
  test.setTimeout(60_000);
  const rutasUsadas = await simularApiPersonal(page);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/gestion/personal", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Mi espacio de trabajo" })).toBeVisible();
  await page.getByRole("button", { name: "Nuevo espacio" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill("Mi espacio");
  await page.getByRole("button", { name: "Crear espacio" }).click();
  await expect(page.getByRole("button", { name: "Nuevo proyecto" })).toBeEnabled();
  await page.getByRole("button", { name: "Nuevo proyecto" }).click();
  await page.getByLabel("Clave corta").fill("PER");
  await page.getByLabel("Nombre", { exact: true }).last().fill("Trabajo personal");
  await page.getByRole("button", { name: "Crear proyecto" }).click();
  await page.getByRole("link", { name: "Abrir proyecto Trabajo personal" }).click();
  await expect(page.getByRole("heading", { name: "Trabajo personal" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Equipo" })).toHaveCount(0);

  await page.getByRole("button", { name: "Nuevo issue" }).click();
  await page.getByLabel("Resumen").fill("Preparar seguimiento personal");
  await page.getByRole("button", { name: "Crear issue" }).click();
  await page.getByRole("button", { name: "Preparar seguimiento personal", exact: true }).click();
  await page.getByLabel("Estado", { exact: true }).selectOption("EN_CURSO");
  await expect(page.getByText("En curso").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Actividad", exact: true })).toBeVisible();
  await page.getByLabel("Agregar comentario").fill("Avance personal registrado");
  await page.getByRole("button", { name: "Comentar" }).click();
  await expect(page.getByText("Avance personal registrado", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cerrar" }).click();

  await page.getByRole("button", { name: "Preparar seguimiento personal", exact: true }).click();
  await page.getByRole("button", { name: "Preparar seguimiento personal — editar Resumen", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await page.getByLabel("Resumen").fill("Seguimiento personal actualizado");
  const edicion = page.waitForRequest(request => request.method() === "PATCH" && request.url().endsWith("/issues/issue-1"));
  await page.getByLabel("Resumen").press("Enter");
  expect((await edicion).postDataJSON()).toEqual({ titulo: "Seguimiento personal actualizado", version_esperada: expect.any(Number) });
  await expect(page.getByRole("heading", { name: "Seguimiento personal actualizado", exact: true })).toBeVisible();
  await page.reload();

  await page.getByRole("button", { name: "Seguimiento personal actualizado", exact: true }).click();
  await page.getByRole("button", { name: "Opciones de subtareas" }).click();
  await page.getByRole("button", { name: "Crear con todos los campos" }).click();
  await expect(page.getByRole("heading", { name: "Nueva subtarea", exact: true })).toBeVisible();
  await expect(page.getByLabel("Tipo de issue")).toHaveValue("SUBTAREA");
  await expect(page.getByLabel("Issue padre")).toHaveValue("issue-1");
  await page.getByLabel("Resumen").fill("Confirmar fecha de seguimiento");
  await page.getByRole("button", { name: "Crear subtarea", exact: true }).click();
  const fichaPadre = page.getByRole("dialog", { name: "Seguimiento personal actualizado", exact: true });
  await expect(fichaPadre.getByText("Confirmar fecha de seguimiento", { exact: true })).toBeVisible();
  expect(rutasUsadas).toContain("SUBTAREA padre=issue-1");
  await fichaPadre.getByText("Confirmar fecha de seguimiento", { exact: true }).click();
  await expect(page.getByRole("heading", { name: "Confirmar fecha de seguimiento" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect(rutasUsadas.some((ruta) => ruta.includes("/gestion/espacios/"))).toBe(false);
  expect(rutasUsadas).toContain(`POST /gestion/personal/espacios/${espacioId}/proyectos/${proyectoId}/issues/issue-1/transiciones`);
  expect(rutasUsadas).toContain(`PATCH /gestion/personal/espacios/${espacioId}/proyectos/${proyectoId}/issues/issue-1`);
});
