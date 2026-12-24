import { expect, test, type Page } from "@playwright/test";
import { issueDePrueba } from "../src/features/gestion/pruebas";

const empresaId = "11111111-1111-4111-8111-111111111111";
const espacioId = "22222222-2222-4222-8222-222222222222";
const proyectoId = "33333333-3333-4333-8333-333333333333";

const espacio = {
  id: espacioId, nombre: "Equipo REL", estado: "ACTIVO",
  creado_en: "2026-12-01T12:00:00Z", actualizado_en: "2026-12-01T12:00:00Z",
};
const proyecto = {
  id: proyectoId, espacio_id: espacioId, clave: "REL", nombre: "Release 3.7",
  descripcion: "Trabajo de la versión", estado: "ACTIVO",
  creado_en: "2026-12-01T12:00:00Z", actualizado_en: "2026-12-01T12:00:00Z",
};
const definicion = {
  profundidad_maxima: 4,
  tipos: [
    { codigo: "SGSST", nombre: "SG-SST", es_subtarea: false, archivado: false, orden: 0 },
    { codigo: "SUBTAREA", nombre: "Subtarea", es_subtarea: true, archivado: false, orden: 1 },
  ],
  jerarquia: [{ padre: "SGSST", hijo: "SUBTAREA" }],
  campos: [{
    codigo: "impacto", tipo: "seleccion", etiqueta: "Impacto", opciones: ["Bajo", "Alto"],
    archivado: false, orden: 0, asignaciones: [{ tipo: "SGSST", requerido: true, orden: 0 }],
  }],
  flujos: [{
    tipo: "SGSST",
    estados: [
      { codigo: "POR_HACER", nombre: "Por hacer", categoria: "POR_HACER", inicial: true, archivado: false, orden: 0 },
      { codigo: "EN_CURSO", nombre: "En curso", categoria: "EN_CURSO", inicial: false, archivado: false, orden: 1 },
      { codigo: "HECHO", nombre: "Hecho", categoria: "HECHO", inicial: false, archivado: false, orden: 2 },
    ],
    transiciones: [
      { desde: "POR_HACER", hacia: "EN_CURSO", condiciones: {} },
      { desde: "EN_CURSO", hacia: "HECHO", condiciones: {} },
    ],
  }, {
    tipo: "SUBTAREA",
    estados: [{ codigo: "POR_HACER", nombre: "Por hacer", categoria: "POR_HACER", inicial: true, archivado: false, orden: 0 }],
    transiciones: [],
  }],
};

function issue(id: string, numero: number, titulo: string, campos: Record<string, unknown> = {}) {
  return issueDePrueba({
    id, clave: `REL-${numero}`, numero, tipo_codigo: "SGSST", tipo_nombre: "SG-SST",
    estado_codigo: "POR_HACER", estado_nombre: "Por hacer", estado_categoria: "POR_HACER",
    padre_issue_id: null, titulo, descripcion: "Descripción de prueba", prioridad: "MEDIA",
    asignado_a: null, campos, orden: String(numero).padStart(4, "0"), version: 1,
    estado_registro: "ACTIVO", creado_por: 1,
    creado_en: "2026-12-01T12:00:00Z", actualizado_en: "2026-12-01T12:00:00Z",
  });
}

async function simularApi(page: Page) {
  const issues = [issue("issue-1", 1, "Revisar matriz de riesgos")];
  let configuracionActual = { version: 1, definicion: structuredClone(definicion) };
  const miembros: Array<{ usuario_id: number; rol: string; nombre: string; creado_en: string }> = [
    { usuario_id: 1, rol: "ADMIN_PROYECTO", nombre: "QA Gestión", creado_en: "2026-12-01T12:00:00Z" },
  ];
  const comentarios: Array<{ id: string; autor_id: number; nombre: string; contenido: string; version: number; creado_en: string; actualizado_en: string }> = [];
  let siguienteIssue = 2;
  await page.route("http://127.0.0.1:8000/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    let status = 200;
    let body: unknown = {};

    if (url.pathname === "/auth/me") {
      body = { id: 1, nombre: "QA Gestión", empresa_id: empresaId, roles: [], permissions: [] };
    } else if (url.pathname === "/acceso/navegacion") {
      body = { version: 1, empresa_id: empresaId, destinos: ["/gestion/proyectos"] };
    } else if (url.pathname === "/gestion/espacios" && request.method() === "GET") {
      body = { items: [espacio], siguiente: null };
    } else if (url.pathname === `/gestion/espacios/${espacioId}/proyectos` && request.method() === "GET") {
      body = { items: [proyecto], siguiente: null };
    } else if (url.pathname === `/gestion/espacios/${espacioId}/proyectos/${proyectoId}` && request.method() === "GET") {
      body = proyecto;
    } else if (url.pathname === `/gestion/espacios/${espacioId}/proyectos/${proyectoId}/miembros` && request.method() === "GET") {
      body = { items: miembros, siguiente: null };
    } else if (url.pathname === `/gestion/espacios/${espacioId}/proyectos/${proyectoId}/miembros/candidatos` && request.method() === "GET") {
      const consulta = url.searchParams.get("q")?.toLocaleLowerCase() ?? "";
      body = { items: "laura pruebas".includes(consulta) ? [{ usuario_id: 2, nombre: "Laura Pruebas", email: "laura@example.test" }] : [], siguiente: null };
    } else if (url.pathname === `/gestion/espacios/${espacioId}/proyectos/${proyectoId}/miembros` && request.method() === "PUT") {
      const payload = request.postDataJSON() as { usuario_id: number; rol: string };
      if (payload.usuario_id === 999) {
        status = 422;
        body = { detail: "El miembro debe pertenecer a la empresa del espacio." };
      } else {
        const miembro = { usuario_id: payload.usuario_id, rol: payload.rol, nombre: payload.usuario_id === 1 ? "QA Gestión" : "Laura Pruebas", creado_en: new Date().toISOString() };
        const indice = miembros.findIndex((item) => item.usuario_id === miembro.usuario_id);
        if (indice < 0) miembros.push(miembro); else miembros[indice] = miembro;
        body = miembro;
      }
    } else if (url.pathname.startsWith(`/gestion/espacios/${espacioId}/proyectos/${proyectoId}/miembros/`) && request.method() === "DELETE") {
      const id = Number(url.pathname.split("/").at(-1));
      const indice = miembros.findIndex((item) => item.usuario_id === id);
      if (indice < 0) { status = 404; body = { detail: "Miembro no encontrado." }; }
      else { miembros.splice(indice, 1); body = {}; }
    } else if (url.pathname === `/gestion/espacios/${espacioId}/configuracion` && request.method() === "GET") {
      body = configuracionActual;
    } else if (url.pathname === `/gestion/espacios/${espacioId}/configuracion` && request.method() === "PUT") {
      const payload = request.postDataJSON() as { version_esperada: number; definicion: typeof definicion };
      if (payload.version_esperada !== configuracionActual.version) {
        status = 409;
        body = { detail: "La configuración cambió. Recarga antes de guardar." };
      } else {
        configuracionActual = { version: configuracionActual.version + 1, definicion: payload.definicion };
        body = configuracionActual;
      }
    } else if (url.pathname.endsWith("/historial") && request.method() === "GET") {
      body = { items: [{ id: "evento-1", tipo: "CREADO", actor_id: 1, nombre: "QA Gestión", anterior: null, nuevo: { titulo: "Issue" }, creado_en: "2026-12-01T12:00:00Z" }], siguiente: null };
    } else if (url.pathname.endsWith("/comentarios") && request.method() === "GET") {
      body = { items: comentarios, siguiente: null };
    } else if (url.pathname.endsWith("/comentarios") && request.method() === "POST") {
      const payload = request.postDataJSON() as { contenido: string };
      const ahora = new Date().toISOString();
      const comentario = { id: `comentario-${comentarios.length + 1}`, autor_id: 1, nombre: "QA Gestión", contenido: payload.contenido, version: 1, creado_en: ahora, actualizado_en: ahora };
      comentarios.push(comentario);
      status = 201;
      body = comentario;
    } else if (url.pathname === `/gestion/espacios/${espacioId}/proyectos/${proyectoId}/issues` && request.method() === "GET") {
      body = { items: issues, siguiente: null };
    } else if (url.pathname === `/gestion/espacios/${espacioId}/proyectos/${proyectoId}/issues` && request.method() === "POST") {
      const payload = request.postDataJSON() as { titulo: string; campos: Record<string, unknown> };
      const numero = siguienteIssue++;
      const creado = issue(`issue-${numero}`, numero, payload.titulo, payload.campos);
      issues.push(creado);
      status = 201;
      body = creado;
    } else if (url.pathname.startsWith(`/gestion/espacios/${espacioId}/proyectos/${proyectoId}/issues/`) && request.method() === "PATCH") {
      const cambios = request.postDataJSON() as Partial<ReturnType<typeof issue>> & { version_esperada: number };
      const issueId = url.pathname.split("/").at(-1);
      const indice = issues.findIndex((item) => item.id === issueId);
      if (indice < 0) {
        status = 404;
        body = { detail: "Issue no encontrado" };
      } else if (cambios.version_esperada !== issues[indice].version) {
        status = 409;
        body = { detail: "La versión del issue cambió." };
      } else {
        const { version_esperada: _, ...enviados } = cambios;
        const actualizado = { ...issues[indice], ...enviados, campos: { ...issues[indice].campos, ...enviados.campos }, version: issues[indice].version + 1 };
        issues[indice] = actualizado;
        body = actualizado;
      }
    } else {
      status = 404;
      body = { detail: `Ruta de prueba no simulada: ${request.method()} ${url.pathname}` };
    }
    await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  });
}

test("Gestión abre un proyecto y crea un issue en móvil y escritorio", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "La revisión visual se ejecuta una vez en Chromium.");
  test.setTimeout(60_000);
  await simularApi(page);

  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/gestion/proyectos");
    await expect(page.getByRole("heading", { name: "Proyectos y tareas" })).toBeVisible();
    await expect(page.getByText("Release 3.7")).toBeVisible();
    await page.getByRole("button", { name: "Configurar espacio" }).click();
    await expect(page.getByRole("heading", { name: "Configuración del espacio" })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.getByLabel("Profundidad máxima").selectOption("3");
    await page.getByLabel("Código del tipo").fill(`AUDITORIA_${width}`);
    await page.getByLabel("Nombre del tipo").fill(`Auditoría ${width}`);
    await page.getByRole("button", { name: "Agregar tipo" }).click();
    await page.getByRole("button", { name: "Guardar configuración" }).click();
    await expect(page.getByText("Versión de configuración").locator("..")).toContainText(width === 1440 ? "2" : "3");
    await page.getByRole("button", { name: "Cerrar" }).first().click();
    await page.getByRole("link", { name: /Release 3.7/ }).click();
    await expect(page.getByRole("heading", { name: "Release 3.7" })).toBeVisible();
    await expect(page.getByText("Revisar matriz de riesgos")).toBeVisible();

    await page.getByRole("button", { name: "Equipo" }).click();
    await expect(page.getByRole("heading", { name: "Equipo del proyecto" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Miembros asignados" }).getByText("QA Gestión")).toBeVisible();
    await page.getByLabel("Buscar persona por nombre o correo").fill("Laura");
    await page.getByRole("radio", { name: /Laura Pruebas/ }).click();
    await page.getByRole("button", { name: "Agregar" }).click();
    await expect(page.getByText("Laura Pruebas")).toBeVisible();
    await page.getByLabel("Cambiar rol de Laura Pruebas").selectOption("OBSERVADOR");
    await page.getByRole("button", { name: "Guardar rol" }).first().click();
    await page.getByRole("button", { name: "Retirar a Laura Pruebas" }).click();
    await page.getByRole("button", { name: "Retirar miembro" }).click();
    await expect(page.getByText("Laura Pruebas")).toHaveCount(0);
    await page.getByRole("button", { name: "Cerrar" }).first().click();

    await page.getByRole("button", { name: "Nuevo issue" }).click();
    await page.getByLabel("Resumen").fill(`Seguimiento ${width}`);
    await page.getByLabel("Impacto *").selectOption("Alto");
    await page.getByRole("button", { name: "Crear issue" }).click();
    await expect(page.getByText(`Seguimiento ${width}`)).toBeVisible();
    await page.getByRole("button", { name: `Seguimiento ${width}`, exact: true }).click();
    await expect(page.getByRole("heading", { name: "Actividad", exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "Historial" }).click();
    await expect(page.getByText("creó el issue.")).toBeVisible();
    await page.getByRole("tab", { name: "Comentarios" }).click();
    await page.getByLabel("Agregar comentario").fill(`Nota de QA ${width}`);
    await page.getByRole("button", { name: "Comentar" }).click();
    await expect(page.getByText(`Nota de QA ${width}`, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: `Seguimiento ${width} — editar Resumen`, exact: true }).click();
    await page.getByLabel("Resumen").fill(`Seguimiento actualizado ${width}`);
    const peticion = page.waitForRequest(request => request.method() === "PATCH" && request.url().includes("/issues/"));
    await page.getByLabel("Resumen").press("Enter");
    const enviado = (await peticion).postDataJSON();
    expect(enviado).toEqual({ titulo: `Seguimiento actualizado ${width}`, version_esperada: expect.any(Number) });
    await expect(page.getByRole("heading", { name: `Seguimiento actualizado ${width}` })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Impacto", exact: true })).toHaveText("Alto");
    const otroImpacto = definicion.campos[0].opciones.find(opcion => opcion !== "Alto")!;
    const peticionParcial = page.waitForRequest(request => request.method() === "PATCH" && request.url().includes("/issues/"));
    await page.getByRole("combobox", { name: "Impacto", exact: true }).click();
    await page.getByRole("option", { name: otroImpacto, exact: true }).click();
    expect((await peticionParcial).postDataJSON()).toEqual({
      campos: { impacto: otroImpacto }, version_esperada: enviado.version_esperada + 1,
    });
    await expect(page.getByRole("combobox", { name: "Impacto", exact: true })).toHaveText(otroImpacto);
    await expect(page.getByRole("heading", { name: `Seguimiento actualizado ${width}` })).toBeVisible();
    // Una recarga vuelve a leer el servidor simulado: conservar solo el estado
    // local del componente no puede satisfacer esta aserción.
    await page.reload();
    await page.getByRole("button", { name: `Seguimiento actualizado ${width}`, exact: true }).click();
    await expect(page.getByRole("heading", { name: `Seguimiento actualizado ${width}` })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Impacto", exact: true })).toHaveText(otroImpacto);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
