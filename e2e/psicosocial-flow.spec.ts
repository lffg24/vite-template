import { expect, test, type Page, type Route } from "@playwright/test";

const API_ORIGIN = "http://127.0.0.1:8000";

const psicoUser = {
  id: "psico-1",
  nombre: "Psicologa Demo",
  email: "psicologa.demo@abril360.com",
  empresa_id: "tenant-root",
  roles: ["PSICOLOGO_EVALUADOR"],
  permissions: ["psico.dashboard.view", "psico.aplicaciones.view", "psico.resultados.global.view"],
};

const assignedCompanies = {
  ok: true,
  total: 1,
  onboarding_required: false,
  empresas: [
    {
      empresa_id: "empresa-1",
      id: "empresa-1",
      nombre: "Empresa Andina SAS",
      nit: "900123456",
      estado: "Activa",
      rol_en_empresa: "PSICOLOGO_EVALUADOR",
      puede_ver_individuales: true,
      puede_cargar_respuestas: true,
      puede_crear_aplicaciones: true,
    },
  ],
};

const dashboardCompanies = {
  ok: true,
  items: [
    {
      id: "empresa-1",
      nombre: "Empresa Andina SAS",
      nit: "900123456",
      empleados: 42,
      aplicaciones: 3,
      evaluaciones_calculadas: 5,
    },
  ],
};

const creditSummary = {
  ok: true,
  cuenta_id: 3001,
  saldo_actual: 237,
  creditos_asignados: 250,
  creditos_consumidos: 13,
  registros_consumidos: 13,
  estado: "ACTIVA",
};

const applicationDetail = {
  ok: true,
  empresa: {
    id: "empresa-1",
    nombre: "Empresa Andina SAS",
    nit: "900123456",
  },
  aplicacion: {
    id: 77,
    nombre: "Bateria Planta Norte",
    estado: "EN_CAPTURA",
    fecha_aplicacion: "2026-06-10",
    participantes: 12,
  },
  instrumentos: [
    { evaluacion_id: 1001, instrument_code: "PSICO_INTRA_A", nombre: "Forma A", total_preguntas: 123 },
    { evaluacion_id: 1002, instrument_code: "PSICO_EXTRA", nombre: "Extralaboral", total_preguntas: 31 },
  ],
  resumen: {
    empleados_total: 42,
    participantes_registrados: 12,
    participantes_completos: 8,
    pendientes: 30,
    instrumentos_total: 2,
    creditos_consumidos: 7,
    creditos_estimados: 9,
    ficha_sociodemografica_requerida: true,
  },
  empleados: [
    {
      id: 501,
      cedula: "10101010",
      nombre: "Laura Gomez",
      cargo: "Analista SST",
      area: "Operaciones",
      email: "laura@example.com",
      registrado: true,
      completo: true,
      instrumentos_registrados: ["PSICO_INTRA_A", "PSICO_EXTRA"],
      instrumentos_pendientes: [],
      total_instrumentos: 2,
      completados: 2,
      avance_porcentaje: 100,
    },
  ],
};

const applicationDetailWithoutCompleteParticipants = {
  ...applicationDetail,
  resumen: {
    ...applicationDetail.resumen,
    participantes_completos: 0,
  },
};

const finalizedApplicationDetail = {
  ...applicationDetail,
  aplicacion: {
    ...applicationDetail.aplicacion,
    estado: "FINALIZADA",
  },
};

const reopenedApplicationDetail = {
  ...applicationDetail,
  aplicacion: {
    ...applicationDetail.aplicacion,
    estado: "REABIERTA",
  },
};

async function fulfillJson(route: Route, body: unknown, status = 200) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
}

async function mockPsicologoSession(page: Page, options: { initiallyAuthenticated?: boolean } = {}) {
  let loginCompleted = Boolean(options.initiallyAuthenticated);

  await page.route(`${API_ORIGIN}/auth/me`, (route) =>
    loginCompleted ? fulfillJson(route, psicoUser) : fulfillJson(route, { detail: "No autenticado" }, 401),
  );
  await page.route(`${API_ORIGIN}/auth/login`, async (route) => {
    expect(route.request().method()).toBe("POST");
    expect(route.request().postData() || "").toContain("username=psicologa.demo%40abril360.com");
    loginCompleted = true;
    await fulfillJson(route, psicoUser);
  });
  await page.route(`${API_ORIGIN}/acceso/navegacion`, (route) =>
    fulfillJson(route, {
      destinos: [
        "/psicosocial/dashboard",
        "/psicosocial/empresas",
        "/psicosocial/aplicaciones-bt",
        "/psicosocial/resultados",
      ],
    }),
  );
  await page.route(`${API_ORIGIN}/psicosocial/access/empresas`, (route) =>
    fulfillJson(route, assignedCompanies),
  );
}

test.describe("Flujos psicosociales críticos", () => {
  test("psicologa inicia sesion y ve el dashboard con datos del backend", async ({ page }) => {
    await mockPsicologoSession(page);
    await page.route(`${API_ORIGIN}/psicosocial/admin/empresas?todas=true`, (route) =>
      fulfillJson(route, dashboardCompanies),
    );
    await page.route(`${API_ORIGIN}/psicosocial/admin/creditos/resumen`, (route) =>
      fulfillJson(route, creditSummary),
    );

    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Correo electrónico").fill("psicologa.demo@abril360.com");
    await page.getByPlaceholder("Ingresa tu contraseña").fill("Correcta-123");
    await page.getByRole("button", { name: /iniciar sesión/i }).click();

    await expect(page).toHaveURL(/\/psicosocial\/dashboard$/);
    await expect(page.getByRole("heading", { name: "Dashboard psicosocial" })).toBeVisible();
    await expect(page.getByRole("row", { name: /Empresa Andina SAS.*42.*3.*5/ })).toBeVisible();
    const creditCard = page.locator("article").filter({ hasText: "Créditos para aplicaciones" });
    await expect(creditCard).toContainText("Saldos cargados desde el ledger formal de créditos.");
    await expect(creditCard).toContainText("237");
    await expect(creditCard).toContainText("Asignados");
    await expect(creditCard).toContainText("250");
    await expect(creditCard).toContainText("Consumidos");
    await expect(creditCard).toContainText("13");
    await expect(creditCard).toContainText("Registros consumidos");
    await expect(creditCard).not.toContainText("95");
  });

  test("detalle de aplicacion respeta empresa activa, participantes y creditos del contrato", async ({ page }) => {
    await mockPsicologoSession(page, { initiallyAuthenticated: true });

    let tenantHeader: string | undefined;
    await page.route(`${API_ORIGIN}/psicosocial/admin/empresas/empresa-1/aplicaciones/77`, (route) => {
      tenantHeader = route.request().headers()["x-empresa-id"];
      return fulfillJson(route, applicationDetail);
    });

    await page.goto("/psicosocial/empresas/empresa-1/aplicaciones/77", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("heading", { name: "Bateria Planta Norte" })).toBeVisible();
    await expect(page.getByText("Empresa Andina SAS · Estado En captura")).toBeVisible();
    await expect(page.getByText("Laura Gomez")).toBeVisible();
    await expect(page.locator("article").filter({ hasText: "Créditos consumidos" }).getByText("7")).toBeVisible();
    await expect(page.getByText("Estimados: 9")).toHaveCount(0);
    expect(tenantHeader).toBe("empresa-1");
  });

  test("guardar asignación cierra el panel y el lápiz lleva a edición", async ({ page }) => {
    await mockPsicologoSession(page, { initiallyAuthenticated: true });
    const empresa = applicationDetail.empresa.id;
    const aplicacion = applicationDetail.aplicacion.id;
    const empleado = applicationDetail.empleados[0];
    const [nombres, apellidos] = empleado.nombre.split(" ");
    const fechaNacimiento = `${new Date().getFullYear() - 30}-05-12`;
    const asignacion = { forma_asignada: "A", fecha_nacimiento: fechaNacimiento, habilitado: true };
    await page.route(`${API_ORIGIN}/psicosocial/admin/empresas/${empresa}/aplicaciones/${aplicacion}`, (route) =>
      fulfillJson(route, { ...applicationDetail, empleados: [{ ...empleado, web_direct_assignment: asignacion }] }),
    );
    await page.route(`${API_ORIGIN}/psicosocial/access/aplicaciones/${aplicacion}/web-direct/participants`, async (route) => {
      expect(route.request().postDataJSON()).toMatchObject({
        empleado_id: empleado.id, forma_asignada: asignacion.forma_asignada, fecha_nacimiento: fechaNacimiento,
      });
      await fulfillJson(route, { ok: true, aplicacion_id: aplicacion, empleado_id: empleado.id, ...asignacion });
    });
    await page.route(`${API_ORIGIN}/psicosocial/empleados/${empleado.id}/perfil`, (route) =>
      fulfillJson(route, {
        empleado_id: empleado.id, empresa_id: empresa, cedula: empleado.cedula, nombre_completo: empleado.nombre,
        nombres, apellidos, fecha_nacimiento: fechaNacimiento, correo: empleado.email,
      }),
    );
    for (const catalogo of ["areas", "cargos"]) {
      await page.route(`${API_ORIGIN}/psicosocial/admin/empresas/${empresa}/${catalogo}`, (route) => fulfillJson(route, { ok: true, items: [] }));
    }
    await page.goto(`/psicosocial/empresas/${empresa}/aplicaciones/${aplicacion}`);
    await page.getByRole("button", { name: `Ver datos de ${empleado.nombre}` }).click();
    await page.getByRole("button", { name: "Guardar asignación" }).click();
    await expect(page.getByRole("complementary", { name: `Datos de ${empleado.nombre}` })).toHaveCount(0);
    await expect(page.getByText("Formulario actualizado", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: `Ver datos de ${empleado.nombre}` }).click();
    await page.getByRole("button", { name: "Editar datos del colaborador" }).click();
    await expect(page).toHaveURL(`/psicosocial/empleados/${empleado.id}?editar=1`);
    await expect(page.getByRole("button", { name: "Guardar cambios" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Nombres *" })).toHaveValue(nombres);
  });

  test("detalle de aplicacion ajusta la tabla al ancho disponible con el menu abierto", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await mockPsicologoSession(page, { initiallyAuthenticated: true });
    await page.route(`${API_ORIGIN}/psicosocial/admin/empresas/empresa-1/aplicaciones/77`, (route) =>
      fulfillJson(route, finalizedApplicationDetail),
    );

    await page.goto("/psicosocial/empresas/empresa-1/aplicaciones/77", { waitUntil: "domcontentloaded" });

    const participantTable = page.getByRole("table").filter({ hasText: "Laura Gomez" });
    await expect(participantTable).toBeVisible();
    const tableContainer = participantTable.locator("..");
    expect(
      await tableContainer.evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
    ).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true);

    const backButton = page.getByRole("button", { name: "Volver a aplicaciones" });
    const backButtonBox = await backButton.boundingBox();
    expect(backButtonBox?.y ?? 999).toBeLessThan(48);

    await page.setViewportSize({ width: 1024, height: 900 });
    expect(
      await tableContainer.evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
    ).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true);
  });

  test("sesion vencida en una ruta protegida redirige al login con next seguro", async ({ page }) => {
    await mockPsicologoSession(page, { initiallyAuthenticated: true });
    await page.route(`${API_ORIGIN}/psicosocial/admin/empresas/empresa-1/aplicaciones/77`, (route) =>
      fulfillJson(route, { detail: "Sesion expirada" }, 401),
    );

    const detalleRechazado = page.waitForResponse(
      (response) =>
        response.url() ===
          `${API_ORIGIN}/psicosocial/admin/empresas/empresa-1/aplicaciones/77` &&
        response.status() === 401,
    );
    await page.goto("/psicosocial/empresas/empresa-1/aplicaciones/77", { waitUntil: "domcontentloaded" });
    await detalleRechazado;

    await expect(page).toHaveURL(/\/login\?next=%2Fpsicosocial%2Fempresas%2Fempresa-1%2Faplicaciones%2F77/, {
      timeout: 10_000,
    });
  });

  test("cierra y calcula una aplicacion con participantes completos", async ({ page }) => {
    // `test.slow()`, como en las demas suites. Vite compila en frio en la
    // primera navegacion de la corrida, y sin esto `page.goto` agota los 30 s
    // por defecto. Era la UNICA causa de que esta prueba estuviera en rojo:
    // arnes, no producto.
    //
    // Cuesta dar con ello porque el sintoma —«page.goto: Test timeout»— no
    // apunta a la compilacion, y porque solo aparece cuando esta prueba es la
    // primera en navegar. Las demas suites ya lo marcaban; esta se quedo sin
    // marcar.
    test.slow();
    await mockPsicologoSession(page, { initiallyAuthenticated: true });

    let closed = false;
    let closeRequestUrl = "";
    await page.route(`${API_ORIGIN}/psicosocial/admin/empresas/empresa-1/aplicaciones/77`, (route) =>
      fulfillJson(route, closed ? finalizedApplicationDetail : applicationDetail),
    );
    // La pantalla certificada envia explicitamente 3. La prueba debe observar
    // ese contrato real, no el valor por defecto interno de otro llamador.
    await page.route(`${API_ORIGIN}/psicosocial/admin/empresas/empresa-1/aplicaciones/77/cerrar?min_participantes=1`, async (route) => {
      closeRequestUrl = route.request().url();
      closed = true;
      await fulfillJson(route, {
        ok: true,
        aplicacion_id: 77,
        estado: "FINALIZADA",
        participantes: 8,
        evaluacion_ids: [1001, 1002],
      });
    });

    await page.goto("/psicosocial/empresas/empresa-1/aplicaciones/77", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /cerrar y calcular/i }).click();
    await expect(page.getByRole("heading", { name: "Cerrar y calcular la aplicación" })).toBeVisible();
    await page.getByRole("button", { name: "Cerrar aplicación" }).click();

    await expect(page.getByText("Aplicación cerrada")).toBeVisible();
    await expect(page.getByText("Empresa Andina SAS · Estado Finalizada")).toBeVisible();
    await expect(page.getByRole("button", { name: /reabrir aplicación/i })).toBeVisible();
    expect(closeRequestUrl).toContain("min_participantes=1");
  });

  // El servicio conserva un valor por defecto distinto para otros llamadores.
  // Esta convergencia no modifica esa decision ni el comportamiento de la
  // pantalla certificada; solo evita que el doble de red contradiga a la UI.

  test("no intenta cerrar cuando no hay participantes completos", async ({ page }) => {
    await mockPsicologoSession(page, { initiallyAuthenticated: true });

    let closeCalled = false;
    await page.route(`${API_ORIGIN}/psicosocial/admin/empresas/empresa-1/aplicaciones/77`, (route) =>
      fulfillJson(route, applicationDetailWithoutCompleteParticipants),
    );
    await page.route(`${API_ORIGIN}/psicosocial/admin/empresas/empresa-1/aplicaciones/77/cerrar?min_participantes=1`, async (route) => {
      closeCalled = true;
      await fulfillJson(route, { ok: false, error: "MINIMO_PARTICIPANTES" }, 422);
    });

    await page.goto("/psicosocial/empresas/empresa-1/aplicaciones/77", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /cerrar y calcular/i }).click();

    await expect(page.getByText("No se puede cerrar todavía")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Cerrar y calcular la aplicación" })).toHaveCount(0);
    expect(closeCalled).toBe(false);
  });

  test("reabre aplicacion finalizada registrando reproceso con credito", async ({ page }) => {
    await mockPsicologoSession(page, { initiallyAuthenticated: true });

    let reopened = false;
    let reopenPayload: unknown = null;
    await page.route(`${API_ORIGIN}/psicosocial/admin/empresas/empresa-1/aplicaciones/77`, (route) =>
      fulfillJson(route, reopened ? reopenedApplicationDetail : finalizedApplicationDetail),
    );
    await page.route(`${API_ORIGIN}/psicosocial/admin/empresas/empresa-1/aplicaciones/77/reabrir`, async (route) => {
      reopenPayload = route.request().postDataJSON();
      reopened = true;
      await fulfillJson(route, {
        ok: true,
        aplicacion_id: 77,
        estado_anterior: "FINALIZADA",
        estado: "REABIERTA",
        credito_reproceso_consumido: true,
      });
    });

    await page.goto("/psicosocial/empresas/empresa-1/aplicaciones/77", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /reabrir aplicación/i }).click();
    await expect(page.getByRole("heading", { name: "Reabrir aplicación para reproceso" })).toBeVisible();
    await page.getByRole("button", { name: "Reabrir y registrar reproceso" }).click();

    await expect(page.getByText("Aplicación reabierta")).toBeVisible();
    await expect(page.getByText("Empresa Andina SAS · Estado Reabierta")).toBeVisible();
    await expect(page.getByRole("button", { name: /cerrar y calcular/i })).toBeVisible();
    expect(reopenPayload).toEqual({
      motivo: "Corrección de respuestas y reprocesamiento",
      consumir_credito: true,
    });
  });
});
