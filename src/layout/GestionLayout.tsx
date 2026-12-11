import { Outlet } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import RoleSidebar from "@/features/navigation/components/RoleSidebar";
import { useEffectiveNavigation } from "@/features/navigation/useEffectiveNavigation";
import { TransicionDePagina } from "@/shared/ui/TransicionDePagina";
import { Ambiente } from "@/shared/ui/ambiente";

export default function GestionLayout() {
  const { user } = useAuth();
  const menu = useEffectiveNavigation();
  const nombre = user?.nombre?.trim() || user?.email || "Usuario ABRIL360";
  const iniciales = nombre.split(/\s+/).slice(0, 2).map((parte) => parte[0]).join("").toUpperCase();

  return (
    <div className="rel-scope flex min-h-screen flex-col bg-rel-canvas font-rel-body text-rel-dark sm:flex-row">
      <a href="#contenido-gestion" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-rel-control focus:bg-rel-accent focus:px-4 focus:py-2 focus:font-semibold focus:text-rel-accent-foreground">
        Saltar al contenido
      </a>
      <RoleSidebar
        items={menu.items}
        loading={menu.loading}
        error={menu.error}
        onRetry={menu.retry}
        storageKey="abril360.gestion.sidebar.collapsed"
        brandTitle="ABRIL360"
        brandSubtitle="Gestión de proyectos"
        avatarText={iniciales || "GT"}
        userTitle={nombre}
        userSubtitle="Proyectos y tareas"
        navLabel="Navegación de Gestión de proyectos"
        footerTitle="Evidencia y seguimiento · ABRIL360"
        footerLink=""
        footerLinkLabel=""
      />
      <main id="contenido-gestion" className="relative isolate min-w-0 flex-1 p-4 sm:p-6">
        {/* ABRIL Ambient: fondo decorativo del módulo, detrás de todo y recortado a esta zona. */}
        <Ambiente composicion="puntos" intensidad="sutil" />
        <TransicionDePagina><Outlet /></TransicionDePagina>
      </main>
    </div>
  );
}
