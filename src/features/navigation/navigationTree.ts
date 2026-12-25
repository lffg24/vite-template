import {
  ListChecks,
  AlarmClock,
  ChartLine,
  Wrench,
  BarChart3, BookOpen, BriefcaseBusiness, Building2, CalendarCheck, CircleHelp, ClipboardCheck, ClipboardList, CreditCard, FileBadge, FileText, Gauge, GraduationCap, Grid3x3, House, Image, KeyRound, Layers3, LayoutDashboard, Link2, Map, Send, ShieldAlert, ShieldCheck, Siren, ToggleRight, Users, UsersRound, type LucideIcon, HeartPulse,
} from "lucide-react";

export type NavigationItem = { label: string; icon: LucideIcon; to: string };
export type NavigationGroup = {
  label: string;
  icon: LucideIcon;
  children: NavigationItem[];
  /** Destino preferido al entrar. Agregar un módulo nuevo no exige tocar el login. */
  landing: string;
};
export type NavigationEntry = NavigationItem | NavigationGroup;

const groups: NavigationGroup[] = [
  { label: "Administración", icon: ShieldCheck, landing: "/superadmin/dashboard", children: [
    { label: "Inicio", to: "/superadmin/dashboard", icon: Gauge },
    { label: "Empresas", to: "/superadmin/empresas", icon: Building2 },
    { label: "Psicólogos", to: "/superadmin/psicologos", icon: UsersRound },
    { label: "Créditos", to: "/superadmin/creditos", icon: CreditCard },
    { label: "Habilitar módulos", to: "/superadmin/habilitacion", icon: ToggleRight },
    { label: "Usuarios", to: "/superadmin/usuarios", icon: Users },
    { label: "Roles y permisos", to: "/superadmin/roles-permisos", icon: KeyRound },
    { label: "Auditoría", to: "/superadmin/auditoria", icon: ClipboardList },
  ] },
  { label: "Riesgo psicosocial", icon: Layers3, landing: "/psicosocial/dashboard", children: [
    { label: "Inicio", to: "/psicosocial/dashboard", icon: Gauge },
    { label: "Empresas", to: "/psicosocial/empresas", icon: Building2 },
    { label: "Aplicaciones BT", to: "/psicosocial/aplicaciones-bt", icon: Layers3 },
    { label: "Resultados", to: "/psicosocial/resultados", icon: BarChart3 },
    { label: "Informes", to: "/psicosocial/reportes-oficiales", icon: FileText },
    { label: "Centro de ayuda", to: "/psicosocial/centro-ayuda", icon: CircleHelp },
    { label: "Mi perfil", to: "/psicosocial/perfil", icon: Users },
  ] },
  { label: "Capacitación", icon: BookOpen, landing: "/capacitaciones/inicio", children: [
    { label: "Inicio", to: "/capacitaciones/inicio", icon: Gauge },
    { label: "Catálogo", to: "/capacitaciones/cursos", icon: BookOpen },
    { label: "Asignaciones", to: "/capacitaciones/asignaciones", icon: Users },
    { label: "Participantes", to: "/capacitaciones/participantes", icon: UsersRound },
    { label: "Invitaciones", to: "/capacitaciones/invitaciones", icon: Send },
    { label: "Enlaces de grupo", to: "/capacitaciones/enlaces", icon: Link2 },
    { label: "Constancias", to: "/capacitaciones/constancias", icon: FileBadge },
    { label: "Matriz", to: "/capacitaciones/matriz", icon: Grid3x3 },
    { label: "Reportes", to: "/capacitaciones/reportes", icon: BarChart3 },
    { label: "Estado del módulo", to: "/capacitaciones/estado", icon: ShieldCheck },
  ] },
  { label: "Evaluaciones", icon: ClipboardCheck, landing: "/evaluaciones", children: [
    { label: "Banco de evaluaciones", to: "/evaluaciones", icon: ClipboardCheck },
  ] },
  { label: "Satisfacción del cliente", icon: ClipboardList, landing: "/cx/encuestas", children: [
    { label: "Encuestas", to: "/cx/encuestas", icon: ClipboardList },
    { label: "Campañas y QR", to: "/cx/campanas", icon: Link2 },
    { label: "Resultados", to: "/cx/resultados", icon: BarChart3 },
    { label: "Sedes y servicios", to: "/cx/configuracion/contextos", icon: Building2 },
    { label: "Puntos de contacto", to: "/cx/configuracion/puntos", icon: Link2 },
    { label: "Factores", to: "/cx/configuracion/factores", icon: BarChart3 },
    { label: "Áreas", to: "/cx/configuracion/areas", icon: UsersRound },
  ] },
  { label: "Seguridad y salud", icon: ShieldCheck, landing: "/sgsst/inicio", children: [
    { label: "Inicio", to: "/sgsst/inicio", icon: House },
    { label: "Tablero", to: "/sgsst/tablero", icon: LayoutDashboard },
    { label: "Mapa del sistema", to: "/sgsst/mapa", icon: Map },
    { label: "Peligros y controles", to: "/sgsst/peligros", icon: ShieldAlert },
    { label: "Documentos", to: "/sgsst/documentos", icon: FileText },
    { label: "Programas", to: "/sgsst/programas", icon: CalendarCheck },
    { label: "Exámenes médicos", to: "/sgsst/examenes", icon: HeartPulse },
    { label: "Formación por cargo", to: "/sgsst/formacion", icon: GraduationCap },
    { label: "Casos", to: "/sgsst/casos", icon: Siren },
    { label: "Inspecciones", to: "/sgsst/inspecciones", icon: ListChecks },
    { label: "Vencimientos", to: "/sgsst/vencimientos", icon: AlarmClock },
    { label: "Acciones de mejora", to: "/sgsst/acciones", icon: Wrench },
    { label: "Indicadores", to: "/sgsst/indicadores", icon: ChartLine },
    { label: "Estructura", to: "/sgsst/configuracion/estructura", icon: Building2 },
  ] },
  { label: "Gestión de proyectos", icon: ClipboardList, landing: "/gestion/proyectos", children: [
    { label: "Proyectos", to: "/gestion/proyectos", icon: ClipboardList },
  ] },
  { label: "Gestión personal", icon: ClipboardList, landing: "/gestion/personal", children: [
    { label: "Mis espacios", to: "/gestion/personal", icon: ClipboardList },
  ] },
  { label: "Empresa", icon: Building2, landing: "/empresa/datos", children: [
    { label: "Datos", to: "/empresa/datos", icon: FileText },
    { label: "Marca", to: "/empresa/marca", icon: Image },
  ] },
  { label: "Licitaciones", icon: BriefcaseBusiness, landing: "/licitaciones", children: [
    { label: "Oportunidades", to: "/licitaciones", icon: BriefcaseBusiness },
  ] },
];

export function projectNavigation(destinations: string[]): NavigationEntry[] {
  const allowed = new Set(destinations);
  return groups.flatMap((group): NavigationEntry[] => {
    const children = group.children.filter((child) => allowed.has(child.to));
    if (children.length === 0) return [];
    if (children.length === 1) return [children[0]];
    return [{ ...group, children }];
  });
}

/**
 * Resuelve el aterrizaje desde la navegación efectiva calculada por el servidor.
 *
 * El orden de `groups` expresa la prioridad de producto. El login no conoce
 * roles, permisos ni módulos concretos: cuando llegue SST o PESV bastará con
 * registrar su grupo y su `landing` aquí.
 */
export function resolveLandingRoute(destinations: string[]): string {
  const allowed = new Set(destinations);
  for (const group of groups) {
    if (allowed.has(group.landing)) return group.landing;
    const firstAllowed = group.children.find((child) => allowed.has(child.to));
    if (firstAllowed) return firstAllowed.to;
  }
  return "/sin-acceso";
}
