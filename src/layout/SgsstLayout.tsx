import { Outlet } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import RoleSidebar from "@/features/navigation/components/RoleSidebar";
import { useEffectiveNavigation } from "@/features/navigation/useEffectiveNavigation";
import { AvisoContexto } from "@/features/contexto/AvisoContexto";
import { EmpresaActivaEtiqueta } from "@/features/contexto/EmpresaActivaEtiqueta";
import { PorEmpresaActiva } from "@/features/contexto/PorEmpresaActiva";
import { ProveedorContexto } from "@/features/contexto/ProveedorContexto";
import { SelectorContexto } from "@/features/contexto/SelectorContexto";
import { TransicionDePagina } from "@/shared/ui/TransicionDePagina";
import { Ambiente } from "@/shared/ui/ambiente";

export default function SgsstLayout() {
  return (
    <ProveedorContexto>
      <Shell />
    </ProveedorContexto>
  );
}

function Shell() {
  const { user } = useAuth();
  const menu = useEffectiveNavigation();
  const nombre = user?.nombre?.trim() || user?.email || "Usuario ABRIL360";
  const iniciales = nombre.split(/\s+/).slice(0, 2).map((parte) => parte[0]).join("").toUpperCase();

  return (
    <div className="rel-scope flex min-h-screen flex-col bg-rel-canvas font-rel-body text-rel-dark sm:flex-row">
      <a href="#contenido-sgsst" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-rel-control focus:bg-rel-accent focus:px-4 focus:py-2 focus:font-semibold focus:text-rel-accent-foreground">
        Saltar al contenido
      </a>
      <RoleSidebar
        items={menu.items} loading={menu.loading} error={menu.error} onRetry={menu.retry}
        storageKey="abril360.sgsst.sidebar.collapsed"
        brandTitle="ABRIL360" brandSubtitle="Seguridad y salud en el trabajo"
        avatarText={iniciales || "SST"} userTitle={nombre}
        userSubtitle="Gestión del SG-SST" navLabel="Navegación de Seguridad y salud en el trabajo"
        renderContexto={(compacto) => <SelectorContexto compacto={compacto} />}
        barraMovil={<EmpresaActivaEtiqueta />}
      />
      <main id="contenido-sgsst" className="relative isolate min-w-0 flex-1 p-4 sm:p-6">
        {/* ABRIL Ambient: fondo decorativo del módulo, detrás de todo y recortado a esta zona. */}
        <Ambiente composicion="puntos" intensidad="sutil" />
        <AvisoContexto />
        <PorEmpresaActiva>
          <TransicionDePagina>
            <Outlet />
          </TransicionDePagina>
        </PorEmpresaActiva>
      </main>
    </div>
  );
}
