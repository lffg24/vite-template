// src/pages/empresa/MarcaEmpresaPage.tsx
//
// Rol: administrador de la empresa. Trabajo: «poner el logo de mi empresa una
// vez y que aparezca donde corresponde». La gestión en sí vive en `PanelMarca`,
// compartida con el panel de administración de la plataforma.

import { Image as IconoImagen } from "lucide-react";

import { useContexto } from "@/features/contexto/ProveedorContexto";
import { PanelMarca } from "@/features/marca/PanelMarca";
import { marcaDeLaEmpresaActiva } from "@/features/marca/marcaService";
import { PageHeader } from "@/shared/ui/PageHeader";

export default function MarcaEmpresaPage() {
  const { lista } = useContexto();
  const nombre = lista?.activo.nombre ?? "tu empresa";
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <PageHeader
        antetitulo="Empresa"
        titulo="Marca de la empresa"
        descripcion={`Los logos de ${nombre}. Se usan en el menú, las constancias y las páginas que ven tus participantes.`}
        icono={IconoImagen}
      />
      <PanelMarca origen={marcaDeLaEmpresaActiva} nombre={nombre} />
    </div>
  );
}
