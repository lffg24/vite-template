import { Outlet } from "react-router-dom";
import { useState } from "react";
import RoleSidebar from "@/features/navigation/components/RoleSidebar";
import { useEffectiveNavigation } from "@/features/navigation/useEffectiveNavigation";
import { useAuth } from "@/context/AuthContext";
import { Ambiente } from "@/shared/ui/ambiente";
import { ProveedorContexto, useContexto } from "@/features/contexto/ProveedorContexto";
import { SelectorContexto } from "@/features/contexto/SelectorContexto";
import { EmpresaActivaEtiqueta } from "@/features/contexto/EmpresaActivaEtiqueta";
import { AvisoContexto } from "@/features/contexto/AvisoContexto";
import { PorEmpresaActiva } from "@/features/contexto/PorEmpresaActiva";
import { CargaModulo } from "@/shared/ui/CargaModulo";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { Aviso } from "@/shared/ui/Aviso";

export default function LicitacionesLayout() {
  const [revision, setRevision] = useState(0);
  return <ProveedorContexto key={revision}><Shell reintentarContexto={() => setRevision(valor => valor + 1)} /></ProveedorContexto>;
}

function Shell({ reintentarContexto }: { reintentarContexto: () => void }) {
  const menu = useEffectiveNavigation();
  const contexto = useContexto();
  const { user } = useAuth();
  const initials = (user?.nombre || "Usuario")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return (
    <div className="flex min-h-screen flex-col bg-rel-canvas sm:flex-row">
      <RoleSidebar
        items={menu.items}
        loading={menu.loading}
        error={menu.error}
        onRetry={menu.retry}
        storageKey="abril360.licitaciones.sidebar.collapsed"
        brandTitle="ABRIL360"
        brandSubtitle="Inteligencia de licitaciones"
        avatarText={initials}
        userTitle={user?.nombre || "Usuario"}
        userSubtitle="Gestión comercial"
        navLabel="Navegación de licitaciones"
        renderContexto={(compacto) => <SelectorContexto compacto={compacto} />}
        barraMovil={<EmpresaActivaEtiqueta />}
        footerTitle="Evidencia y trazabilidad · ABRIL360"
        footerLink=""
        footerLinkLabel=""
      />
      <main className="relative isolate min-w-0 flex-1 p-3 sm:p-6">
        {/* ABRIL Ambient: fondo decorativo del módulo, detrás de todo y recortado a esta zona. */}
        <Ambiente composicion="puntos" intensidad="sutil" />
        <AvisoContexto />
        {contexto.fase === "error" ? (
          <ErrorDeCarga mensaje="No pudimos comprobar la empresa activa." reintentar={reintentarContexto} />
        ) : contexto.fase === "cargando" || contexto.cambiando || menu.loading ? (
          <CargaModulo />
        ) : menu.error ? (
          <ErrorDeCarga mensaje={menu.error} reintentar={menu.retry} />
        ) : contexto.aviso ? null : menu.destinations.includes("/licitaciones") ? (
          <PorEmpresaActiva><Outlet /></PorEmpresaActiva>
        ) : (
          <Aviso tono="atencion" titulo="Licitaciones no está disponible en esta empresa">
            Selecciona una empresa con el módulo y los permisos de consulta habilitados.
          </Aviso>
        )}
      </main>
    </div>
  );
}
