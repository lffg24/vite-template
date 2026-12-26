import { CargaModulo } from "@/shared/ui/CargaModulo";
// src/App.tsx
import { lazy, Suspense } from "react";
import {
  createBrowserRouter,
  createRoutesFromElements,
  Outlet,
  RouterProvider,
  Route,
  Navigate,
} from "react-router-dom";

import { Toaster } from "@/components/ui/toaster";

import ProtectedRoute from "@/routes/ProtectedRoute";
import { LEGACY_APP_ROUTES } from "@/lib/accessRoutes";
import { EffectiveAccessRedirect } from "@/features/navigation/EffectiveAccessRedirect";
import { ErrorDeRuta } from "@/features/navigation/ErrorDeRuta";

const Login = lazy(() => import("@/pages/Login"));
const SolicitarRecuperacionClave = lazy(() => import("@/pages/SolicitarRecuperacionClave"));
const RestablecerClave = lazy(() => import("@/pages/RestablecerClave"));
const Logout = lazy(() => import("@/pages/Logout"));
const SinAcceso = lazy(() => import("@/pages/SinAcceso"));
const ResponderEvaluacion = lazy(() => import("@/pages/ResponderEvaluacion"));
const RecursosAbril360Page = lazy(() => import("@/pages/RecursosAbril360Page"));
const WebDirectPublicPage = lazy(() => import("@/pages/psicosocial/WebDirectPublicPage"));
const CalificacionPublicaPage = lazy(() => import("@/pages/cx/CalificacionPublicaPage"));
const CxLayout = lazy(() => import("@/layout/CxLayout"));
const EmpresaLayout = lazy(() => import("@/layout/EmpresaLayout"));
const MarcaEmpresaPage = lazy(() => import("@/pages/empresa/MarcaEmpresaPage"));
const DatosEmpresaPage = lazy(() => import("@/pages/empresa/DatosEmpresaPage"));
const ContextosCxPage = lazy(() => import("@/pages/cx/ContextosCxPage"));
const PuntosCxPage = lazy(() => import("@/pages/cx/PuntosCxPage"));
const FactoresCxPage = lazy(() => import("@/pages/cx/FactoresCxPage"));
const AreasCxPage = lazy(() => import("@/pages/cx/AreasCxPage"));
const SgsstLayout = lazy(() => import("@/layout/SgsstLayout"));
const EstructuraPage = lazy(() => import("@/pages/sgsst/EstructuraPage"));
const MapaCumplimientoPage = lazy(() => import("@/features/cumplimiento/MapaCumplimientoPage"));
const MatrizPage = lazy(() => import("@/features/matriz/MatrizPage"));
const ListadoDocumentosPage = lazy(() => import("@/features/documentos/DocumentosPage"));
const DocumentoPage = lazy(() => import("@/features/documentos/DocumentoPage"));
const CopiaImpresaPage = lazy(() => import("@/features/documentos/CopiaImpresaPage"));
const VerificarCopiaPage = lazy(() => import("@/pages/participacion/VerificarCopiaPage"));
const CodificacionPage = lazy(() => import("@/features/documentos/CodificacionPage"));
const ProgramasPage = lazy(() => import("@/features/programas/ProgramasPage"));
const ProgramaPage = lazy(() => import("@/features/programas/ProgramaPage"));
const InicioSgsstReal = lazy(() => import("@/features/inicio/InicioSgsstPage"));
const FormacionPage = lazy(() => import("@/features/formacion/FormacionPage"));
const CasosPage = lazy(() => import("@/features/casos/CasosPage"));
const InspeccionesPage = lazy(() => import("@/features/inspecciones/InspeccionesPage"));
const VencimientosPage = lazy(() => import("@/features/vencimientos/VencimientosPage"));
const AccionesPage = lazy(() => import("@/features/acciones/AccionesPage"));
const IndicadoresPage = lazy(() => import("@/features/indicadores/IndicadoresPage"));
const TableroPage = lazy(() => import("@/features/tableros/TableroPage"));
const ExamenesPage = lazy(() => import("@/features/examenes/ExamenesPage"));
const EncuestasCxPage = lazy(() => import("@/pages/cx/EncuestasCxPage"));
const ConstructorEncuestaCxPage = lazy(() => import("@/pages/cx/ConstructorEncuestaCxPage"));
const CampanasCxPage = lazy(() => import("@/pages/cx/CampanasCxPage"));
const ResultadosCxPage = lazy(() => import("@/pages/cx/ResultadosCxPage"));

const PsicologoLayout = lazy(() => import("@/layout/PsicologoLayout"));
const PsicologoDashboardPage = lazy(() => import("@/pages/psicosocial/PsicologoDashboardPage"));
const PsicologoPerfilPage = lazy(() => import("@/pages/psicosocial/PsicologoPerfilPage"));
const AplicacionesBTPage = lazy(() => import("@/pages/psicosocial/AplicacionesBTPage"));
const PsicoEvaluacionesPage = lazy(() => import("@/pages/psicosocial/PsicoEvaluacionesPage"));
const EmpresasPsicoPage = lazy(() => import("@/pages/psicosocial/EmpresasPsicoPage"));
const EmpresaPerfilPage = lazy(() => import("@/pages/psicosocial/EmpresaPerfilPage"));
const EmpresaEmpleadosPage = lazy(() => import("@/pages/psicosocial/EmpresaEmpleadosPage"));
const EmpresaAreasCargosPage = lazy(() => import("@/pages/psicosocial/EmpresaAreasCargosPage"));
const EmpresaAplicacionesPage = lazy(() => import("@/pages/psicosocial/EmpresaAplicacionesPage"));
const AplicacionDetallePage = lazy(() => import("@/pages/psicosocial/AplicacionDetallePage"));
const AplicacionResultadosPage = lazy(() => import("@/pages/psicosocial/AplicacionResultadosPage"));
const PsicoEmpleadoPerfilPage = lazy(() => import("@/pages/psicosocial/PsicoEmpleadoPerfilPage"));
const PsicoEmpleadoRespuestasPage = lazy(() => import("@/pages/psicosocial/PsicoEmpleadoRespuestasPage"));
const PsicoEmpleadoResultadosPage = lazy(() => import("@/pages/psicosocial/PsicoEmpleadoResultadosPage"));
const PsicoEmpleadoInformesPage = lazy(() => import("@/pages/psicosocial/PsicoEmpleadoInformesPage"));
const ReportesPsico = lazy(() => import("@/pages/ReportesPsico"));
const ReportesOficialesPsicoPage = lazy(() => import("@/pages/ReportesOficialesPsicoPage"));

const AterrizajePage = lazy(() => import("@/pages/participacion/AterrizajePage"));
const CursoPage = lazy(() => import("@/pages/participacion/CursoPage"));
const LeccionPage = lazy(() => import("@/pages/participacion/LeccionPage"));
const FinalizarPage = lazy(() => import("@/pages/participacion/FinalizarPage"));
const VerificarPage = lazy(() => import("@/pages/participacion/VerificarPage"));
const InvitacionPage = lazy(() => import("@/pages/participacion/InvitacionPage"));

const CapacitacionesLayout = lazy(() => import("@/layout/CapacitacionesLayout"));
const IndiceCapacitaciones = lazy(() =>
  import("@/features/capacitaciones/ContextoCapacitaciones").then((m) => ({
    default: m.IndiceCapacitaciones,
  }))
);
const CapacitacionesInicioPage = lazy(() => import("@/pages/capacitaciones/CapacitacionesInicioPage"));
const CapacitacionesAvancePage = lazy(() => import("@/pages/capacitaciones/CapacitacionesAvancePage"));
const CapacitacionesCursosPage = lazy(() => import("@/pages/capacitaciones/CapacitacionesCursosPage"));
const CapacitacionesCursoDetallePage = lazy(() => import("@/pages/capacitaciones/CapacitacionesCursoDetallePage"));
const CapacitacionesAsignacionesPage = lazy(() => import("@/pages/capacitaciones/CapacitacionesAsignacionesPage"));
const CapacitacionesEnlacesPage = lazy(() => import("@/pages/capacitaciones/CapacitacionesEnlacesPage"));
const CapacitacionesEstadoPage = lazy(() => import("@/pages/capacitaciones/CapacitacionesEstadoPage"));
const CapacitacionesConstanciasPage = lazy(() => import("@/pages/capacitaciones/CapacitacionesConstanciasPage"));
const CapacitacionesMatrizPage = lazy(() => import("@/pages/capacitaciones/CapacitacionesMatrizPage"));
const CapacitacionesReportesPage = lazy(() => import("@/pages/capacitaciones/CapacitacionesReportesPage"));
const CapacitacionesParticipantesPage = lazy(() => import("@/pages/capacitaciones/CapacitacionesParticipantesPage"));
const CapacitacionesInvitacionesPage = lazy(() => import("@/pages/capacitaciones/CapacitacionesInvitacionesPage"));
const EvaluacionesPage = lazy(() => import("@/pages/evaluaciones/EvaluacionesPage"));
const EvaluacionDetallePage = lazy(
  () => import("@/pages/evaluaciones/EvaluacionDetallePage")
);
const SeleccionDeAsignacion = lazy(
  () => import("@/features/capacitaciones/components/SeleccionDeAsignacion")
);

const SuperAdminLayout = lazy(() => import("@/layout/SuperAdminLayout"));
// Catálogo del UI kit: herramienta interna. Solo en desarrollo o con VITE_UI_KIT=1.
const CatalogoUiKitPage = lazy(() => import("@/pages/dev/CatalogoUiKitPage"));
// Maquetas de SG-SST para aprobar antes de conectar. Solo en desarrollo.
const MaquetaSgsstLayout = lazy(() => import("@/pages/maquetas/sgsst/MaquetaSgsstLayout"));
const MapaPhvaPage = lazy(() => import("@/pages/maquetas/sgsst/MapaPhvaPage"));
const PeligrosPage = lazy(() => import("@/pages/maquetas/sgsst/PeligrosPage"));
const InicioSgsstPage = lazy(() => import("@/pages/maquetas/sgsst/InicioSgsstPage"));
const EstandaresSgsstPage = lazy(() => import("@/pages/maquetas/sgsst/EstandaresSgsstPage"));
const PlanTrabajoSgsstPage = lazy(() => import("@/pages/maquetas/sgsst/PlanTrabajoSgsstPage"));
const InspeccionesMaquetaPage = lazy(() => import("@/pages/maquetas/sgsst/InspeccionesPage"));
const VencimientosMaquetaPage = lazy(() => import("@/pages/maquetas/sgsst/VencimientosPage"));
const AccionesMaquetaPage = lazy(() => import("@/pages/maquetas/sgsst/AccionesPage"));
const IndicadoresMaquetaPage = lazy(() => import("@/pages/maquetas/sgsst/IndicadoresPage"));
const DocumentosPage = lazy(() => import("@/pages/maquetas/documentos/DocumentosPage"));
const ConstructorPage = lazy(() => import("@/pages/maquetas/documentos/ConstructorPage"));
const ConfiguracionDocumentalPage = lazy(() => import("@/pages/maquetas/documentos/ConfiguracionDocumentalPage"));
const SuperAdminDashboardPage = lazy(() => import("@/pages/superadmin/SuperAdminDashboardPage"));
const SuperAdminEmpresasPage = lazy(() => import("@/pages/superadmin/SuperAdminEmpresasPage"));
const SuperAdminPsicologosPage = lazy(() => import("@/pages/superadmin/SuperAdminPsicologosPage"));
const SuperAdminCreditosPage = lazy(() => import("@/pages/superadmin/SuperAdminCreditosPage"));
const SuperAdminHabilitacionPage = lazy(() => import("@/pages/superadmin/SuperAdminHabilitacionPage"));
const SuperAdminRolesPermisosPage = lazy(() => import("@/pages/superadmin/SuperAdminRolesPermisosPage"));
const SuperAdminUsuariosPage = lazy(() => import("@/pages/superadmin/SuperAdminUsuariosPage"));
const ActivarCuenta = lazy(() => import("@/pages/ActivarCuenta"));
const SuperAdminAuditoriaPage = lazy(() => import("@/pages/superadmin/SuperAdminAuditoriaPage"));
const SuperAdminPlaceholderPage = lazy(() => import("@/pages/superadmin/SuperAdminPlaceholderPage"));
const LicitacionesLayout = lazy(() => import("@/layout/LicitacionesLayout"));
const LicitacionesPage = lazy(() => import("@/pages/licitaciones/LicitacionesPage"));
const GestionLayout = lazy(() => import("@/layout/GestionLayout"));
const GestionProyectosPage = lazy(() => import("@/pages/gestion/GestionProyectosPage"));
const GestionPersonalPage = lazy(() => import("@/pages/gestion/GestionPersonalPage"));
const GestionProyectoPage = lazy(() => import("@/pages/gestion/GestionProyectoPage"));

function RouteFallback() {
  return <CargaModulo />;
}

/**
 * La raíz de todas las rutas: la espera de los módulos y los avisos.
 *
 * Por qué hay un enrutador de datos y no `<BrowserRouter>`: la API de
 * transiciones de vista (`<Link viewTransition>`) solo la implementa el
 * enrutador de datos, y solo para rutas que son SUYAS. Un `<Routes>`
 * descendiente de una ruta comodín no sirve: `useNavigate` cae al camino
 * declarativo y descarta la opción sin avisar (medido: la propiedad llegaba al
 * enlace y la navegación salía sin ella). Por eso el árbol se declara aquí con
 * JSX, que `createRoutesFromElements` convierte en rutas de datos.
 */
function Raiz() {
  return (
    <>
      <Suspense fallback={<RouteFallback />}>
        <Outlet />
      </Suspense>
      <Toaster />
    </>
  );
}

const enrutador = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<Raiz />} errorElement={<ErrorDeRuta />}>
          {/* Públicas */}
          {import.meta.env.DEV || import.meta.env.VITE_UI_KIT === "1" ? (
            <Route path="/ui-kit" element={<CatalogoUiKitPage />} />
          ) : null}
          {import.meta.env.DEV ? (
            <Route path="/maquetas/sgsst" element={<MaquetaSgsstLayout />}>
              <Route index element={<Navigate to="mapa" replace />} />
              <Route path="mapa" element={<MapaPhvaPage />} />
              <Route path="peligros" element={<PeligrosPage />} />
              <Route path="inicio" element={<InicioSgsstPage />} />
              <Route path="estandares" element={<EstandaresSgsstPage />} />
              <Route path="plan" element={<PlanTrabajoSgsstPage />} />
              <Route path="inspecciones" element={<InspeccionesMaquetaPage />} />
              <Route path="vencimientos" element={<VencimientosMaquetaPage />} />
              <Route path="acciones" element={<AccionesMaquetaPage />} />
              <Route path="indicadores" element={<IndicadoresMaquetaPage />} />
              <Route path="documentos" element={<DocumentosPage />} />
              <Route path="documentos/configuracion" element={<ConfiguracionDocumentalPage />} />
              <Route path="documentos/:codigo" element={<ConstructorPage />} />
            </Route>
          ) : null}
          <Route path="/login" element={<Login />} />
          <Route path="/activar-cuenta" element={<ActivarCuenta />} />
          <Route path="/recuperar-clave" element={<SolicitarRecuperacionClave />} />
          <Route path="/restablecer-clave" element={<RestablecerClave />} />
          <Route path="/logout" element={<Logout />} />
          <Route path="/recursos/manual-uso" element={<RecursosAbril360Page page="manual-uso" />} />
          <Route path="/recursos/ficha-tecnica" element={<RecursosAbril360Page page="ficha-tecnica" />} />
          <Route path="/recursos/seguridad-cumplimiento" element={<RecursosAbril360Page page="seguridad-cumplimiento" />} />
          <Route path="/recursos/certificacion" element={<RecursosAbril360Page page="certificacion" />} />
          <Route path="/public/psychosocial/:publicToken" element={<WebDirectPublicPage />} />
          <Route path="/cx/:token" element={<CalificacionPublicaPage />} />

          {/* Recorrido público del participante. Fuera de `ProtectedRoute` a
              propósito: su único público es gente sin cuenta, y exigirles sesión
              lo dejaría inservible. La autorización va por el enlace y por la
              cookie del participante, que el backend comprueba.

              `/c/sesion` va ANTES que `/c/:token`: si no, «sesion» se leería
              como un token y la reanudación respondería «enlace no disponible».*/}
          <Route path="/c/sesion" element={<CursoPage />} />
          <Route path="/c/sesion/leccion/:leccionId" element={<LeccionPage />} />
          <Route path="/c/sesion/finalizar" element={<FinalizarPage />} />
          {/* D-10. Con codigo en la ruta (lo que imprimira el QR cuando exista)
              y sin el, para teclearlo. Las dos ANTES que `/c/:token` por la
              misma razon que `/c/sesion`. */}
          {/* D-01b. La invitacion personal. Dos segmentos, asi que no compite
              con `/c/:token`. */}
          <Route path="/c/i/:token" element={<InvitacionPage />} />
          {/* Destino del QR de una copia impresa de un documento. Sin sesión. */}
          <Route path="/d/verificar/:codigo" element={<VerificarCopiaPage />} />
          <Route path="/c/verificar" element={<VerificarPage />} />
          <Route path="/c/verificar/:codigo" element={<VerificarPage />} />
          <Route path="/c/:token" element={<AterrizajePage />} />

          {/* Rutas piloto dadas de baja: se redirigen al módulo permitido del usuario. */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<EffectiveAccessRedirect />} />
            <Route path="/sin-acceso" element={<SinAcceso />} />
            {LEGACY_APP_ROUTES.map((path) => (
              <Route key={path} path={`${path}/*`} element={<EffectiveAccessRedirect />} />
            ))}
          </Route>


          {/* Privadas con layout SuperAdmin ABRIL360 */}
          <Route element={<ProtectedRoute requireRole={["SUPER_ADMIN", "SUPERADMIN"]} />}>
            <Route path="/superadmin" element={<SuperAdminLayout />}>
              <Route index element={<Navigate to="/superadmin/dashboard" replace />} />
              <Route path="dashboard" element={<SuperAdminDashboardPage />} />
              <Route path="empresas" element={<SuperAdminEmpresasPage />} />
              <Route path="psicologos" element={<SuperAdminPsicologosPage />} />
              <Route path="creditos" element={<SuperAdminCreditosPage />} />
              <Route path="habilitacion" element={<SuperAdminHabilitacionPage />} />
              <Route path="roles-permisos" element={<SuperAdminRolesPermisosPage />} />
              <Route path="usuarios" element={<SuperAdminUsuariosPage />} />
              <Route path="auditoria" element={<SuperAdminAuditoriaPage />} />
              <Route path="planes" element={<SuperAdminPlaceholderPage title="Planes y suscripciones" />} />
              <Route path="configuracion" element={<SuperAdminPlaceholderPage title="Configuración global" />} />
            </Route>
          </Route>

          {/* Integración aislada: la UI vive en Abril360, los datos y reglas de
              licitaciones viven en su microservicio. La guarda requiere un
              permiso explícito; SUPER_ADMIN por sí solo no abre la ruta. */}
          <Route
            element={
              <ProtectedRoute
                requirePermission={[
                  "licitaciones.opportunities.view",
                  "licitaciones.admin",
                ]}
              />
            }
          >
            <Route path="/licitaciones" element={<LicitacionesLayout />}>
              <Route index element={<LicitacionesPage />} />
            </Route>
          </Route>

          {/* La API verifica contrato, bandera, permisos y membresía de
              proyecto; esta ruta solo exige sesión para respetar el RBAC
              con alcance que el JWT global no representa. */}
          <Route element={<ProtectedRoute />}>
            <Route path="/gestion" element={<GestionLayout />}>
              <Route index element={<Navigate to="/gestion/proyectos" replace />} />
              <Route path="proyectos" element={<GestionProyectosPage />} />
              <Route path="personal" element={<GestionPersonalPage />} />
              <Route path="personal/espacios/:espacioId/proyectos/:proyectoId" element={<GestionProyectoPage />} />
              <Route path="espacios/:espacioId/proyectos/:proyectoId" element={<GestionProyectoPage />} />
            </Route>
          </Route>

          {/* Privadas con layout de Capacitaciones.
              La guarda solo exige SESIÓN, no permisos, y es deliberado:
              `requirePermission` compara contra la lista plana del JWT, que sale
              del RBAC global y no conoce las asignaciones con alcance de
              empresa. Un usuario autorizado por el backend habría rebotado aquí
              antes de llegar a llamar la API — la misma divergencia que este
              lote elimina, escondida en el enrutador.
              Quien puede entrar lo decide `GET /capacitaciones/contexto`, y el
              layout muestra una pantalla que lo explica cuando la respuesta es
              que no. */}
          <Route element={<ProtectedRoute />}>
            <Route path="/cx/encuestas" element={<CxLayout />}>
              <Route index element={<EncuestasCxPage />} />
              <Route path=":id/editar" element={<ConstructorEncuestaCxPage />} />
            </Route>
            <Route path="/cx/campanas" element={<CxLayout />}>
              <Route index element={<CampanasCxPage />} />
            </Route>
            <Route path="/cx/resultados" element={<CxLayout />}>
              <Route index element={<ResultadosCxPage />} />
            </Route>
            <Route path="/sgsst" element={<SgsstLayout />}>
              <Route path="mapa" element={<MapaCumplimientoPage base="/sgsst/mapa" rutas={{ Documentos: "/sgsst/documentos", Indicadores: "/sgsst/indicadores", "Acciones y mejora": "/sgsst/acciones" }} />} />
              <Route path="peligros" element={<MatrizPage base="/sgsst/peligros" antetitulo="Seguridad y salud" rutaCentros="/sgsst/configuracion/estructura?vista=centros" accionesEn="/sgsst/acciones" />} />
              <Route path="configuracion/estructura" element={<EstructuraPage />} />
              <Route path="documentos" element={<ListadoDocumentosPage base="/sgsst/documentos" sistemaSugerido="SST" />} />
              <Route path="programas" element={<ProgramasPage base="/sgsst/programas" />} />
              <Route path="programas/:programaId" element={<ProgramaPage base="/sgsst/programas" />} />
              <Route path="inicio" element={<InicioSgsstReal />} />
              <Route path="examenes" element={<ExamenesPage />} />
              <Route path="formacion" element={<FormacionPage />} />
              <Route path="casos" element={<CasosPage />} />
              <Route path="inspecciones" element={<InspeccionesPage />} />
              <Route path="vencimientos" element={<VencimientosPage />} />
              <Route path="acciones" element={<AccionesPage />} />
              <Route path="indicadores" element={<IndicadoresPage />} />
              <Route path="tablero" element={<TableroPage clave="resumen" antetitulo="Seguridad y salud" descripcion="Las cifras del sistema de un vistazo. Cada una sale del módulo donde se trabaja y la puedes abrir para ver el detalle." />} />
              <Route path="documentos/codificacion" element={<CodificacionPage base="/sgsst/documentos" />} />
              <Route path="documentos/:documentoId" element={<DocumentoPage base="/sgsst/documentos" />} />
              <Route path="documentos/:documentoId/imprimir" element={<CopiaImpresaPage base="/sgsst/documentos" />} />
            </Route>
            <Route path="/empresa" element={<EmpresaLayout />}>
              <Route path="datos" element={<DatosEmpresaPage />} />
              <Route path="marca" element={<MarcaEmpresaPage />} />
            </Route>
            <Route path="/cx/configuracion" element={<CxLayout />}>
              <Route path="contextos" element={<ContextosCxPage />} />
              <Route path="puntos" element={<PuntosCxPage />} />
              <Route path="factores" element={<FactoresCxPage />} />
              <Route path="areas" element={<AreasCxPage />} />
            </Route>
            <Route path="/capacitaciones" element={<CapacitacionesLayout />}>
              {/* El indice lo decide el contexto de capacidades, no una ruta
                  fija: mandar siempre al catalogo aterrizaba en un 403 a quien
                  solo puede asignar. */}
              <Route index element={<IndiceCapacitaciones />} />
              <Route path="inicio" element={<CapacitacionesInicioPage />} />
              <Route path="cursos" element={<CapacitacionesCursosPage />} />
              <Route path="cursos/:cursoId" element={<CapacitacionesCursoDetallePage />} />
              <Route path="asignaciones" element={<CapacitacionesAsignacionesPage />} />
              <Route
                path="asignaciones/:asignacionId/enlaces"
                element={<CapacitacionesEnlacesPage />}
              />
              <Route
                path="asignaciones/:asignacionId/avance"
                element={<CapacitacionesAvancePage />}
              />
              <Route path="participantes" element={<CapacitacionesParticipantesPage />} />
              <Route
                path="asignaciones/:asignacionId/invitaciones"
                element={<CapacitacionesInvitacionesPage />}
              />
              {/* Las dos entradas del menú a lo que antes solo se alcanzaba
                  desde una fila de la tabla de Asignaciones. La ruta profunda
                  sigue siendo la que se comparte; estas eligen a qué asignación
                  y redirigen allí. */}
              <Route
                path="invitaciones"
                element={<SeleccionDeAsignacion destino="invitaciones" />}
              />
              <Route path="enlaces" element={<SeleccionDeAsignacion destino="enlaces" />} />
              <Route path="constancias" element={<CapacitacionesConstanciasPage />} />
              <Route path="matriz" element={<CapacitacionesMatrizPage />} />
              <Route path="reportes" element={<CapacitacionesReportesPage />} />
              <Route path="estado" element={<CapacitacionesEstadoPage />} />
            </Route>

            {/* El banco de evaluaciones vive FUERA de `/capacitaciones`, y es
                deliberado: es catálogo de plataforma y lo van a consumir varios
                módulos. Colgarlo del layout de Capacitaciones lo dejaría
                pareciendo suyo, y mañana una 360 tendría que entrar por ahí. */}
            <Route path="/evaluaciones" element={<CapacitacionesLayout />}>
              <Route index element={<EvaluacionesPage />} />
              <Route path=":cuestionarioId" element={<EvaluacionDetallePage />} />
            </Route>
          </Route>
          {/* Privadas con layout nuevo de psicólogo */}
          <Route
            element={
              <ProtectedRoute
                requirePermission={[
                  "psico.dashboard.view",
                  "psico.aplicaciones.view",
                  "psico.resultados.global.view",
                ]}
              />
            }
          >
            <Route path="/psicosocial" element={<PsicologoLayout />}>
              <Route
                index
                element={<Navigate to="/psicosocial/dashboard" replace />}
              />

              <Route path="dashboard" element={<PsicologoDashboardPage />} />
              <Route path="perfil" element={<PsicologoPerfilPage />} />
              <Route path="aplicaciones-bt" element={<AplicacionesBTPage />} />
              <Route path="aplicaciones" element={<Navigate to="/psicosocial/aplicaciones-bt" replace />} />
              <Route path="baterias" element={<Navigate to="/psicosocial/aplicaciones-bt" replace />} />
              <Route path="evaluaciones" element={<PsicoEvaluacionesPage />} />

              <Route path="empresas" element={<EmpresasPsicoPage />} />
              <Route path="empresas/:empresaId" element={<EmpresaPerfilPage />} />
              <Route
                path="empresas/:empresaId/areas-cargos"
                element={<EmpresaAreasCargosPage />}
              />
              <Route
                path="empresas/:empresaId/empleados"
                element={<EmpresaEmpleadosPage />}
              />
              <Route
                path="empresas/:empresaId/aplicaciones"
                element={<EmpresaAplicacionesPage />}
              />
              <Route
                path="empresas/:empresaId/aplicaciones/:aplicacionId"
                element={<AplicacionDetallePage />}
              />
              <Route
                path="empresas/:empresaId/aplicaciones/:aplicacionId/resultados"
                element={<AplicacionResultadosPage />}
              />

              <Route
                path="empleados/:empleadoId"
                element={<PsicoEmpleadoPerfilPage />}
              />
              <Route
                path="empleados/:empleadoId/aplicaciones/:aplicacionId/respuestas"
                element={<PsicoEmpleadoRespuestasPage />}
              />
              <Route
                path="empleados/:empleadoId/aplicaciones/:aplicacionId/resultados"
                element={<PsicoEmpleadoResultadosPage />}
              />
              <Route
                path="empleados/:empleadoId/aplicaciones/:aplicacionId/informes"
                element={<PsicoEmpleadoInformesPage />}
              />

              <Route path="resultados" element={<ReportesPsico />} />
              <Route path="reportes" element={<ReportesPsico />} />
              <Route path="reportes-oficiales" element={<ReportesOficialesPsicoPage />} />
              <Route path="informes" element={<ReportesOficialesPsicoPage />} />
              <Route path="centro-ayuda" element={<RecursosAbril360Page page="manual-uso" />} />
            </Route>
          </Route>

          {/* Ruta sin sidebar, pero protegida */}
          <Route element={<ProtectedRoute />}>
            <Route
              path="/evaluacion/:id/responder"
              element={<ResponderEvaluacion />}
            />
            <Route
              path="/responder-evaluacion/:evaluacionId"
              element={<ResponderEvaluacion />}
            />
            <Route
              path="/evaluaciones/:evaluacionId/responder"
              element={<ResponderEvaluacion />}
            />
            <Route
              path="/responder/:evaluacionId"
              element={<ResponderEvaluacion />}
            />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
    </Route>
  )
);

function App() {
  return <RouterProvider router={enrutador} />;
}

export default App;
