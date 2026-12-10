// Configuración de la empresa que usan los módulos: centros, procesos, áreas, cargos y listas.
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Network } from "lucide-react";

import { AreasTab } from "@/features/sgsst/estructura/AreasTab";
import { CatalogosTab } from "@/features/sgsst/estructura/CatalogosTab";
import { MaestraTab } from "@/features/sgsst/estructura/MaestraTab";
import { CentrosTab } from "@/features/sgsst/estructura/CentrosTab";
import { ProcesosTab } from "@/features/sgsst/estructura/ProcesosTab";
import { ProveedorPermisoEstructura } from "@/features/sgsst/estructura/permiso";
import { obtenerPermisosEstructura } from "@/services/estructuraService";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pestanas } from "@/shared/ui/Pestanas";

const CargosTab = () => <MaestraTab tipo="cargos" />;

const PESTANAS = [
  { id: "centros", nombre: "Centros de trabajo", Contenido: CentrosTab },
  { id: "procesos", nombre: "Procesos", Contenido: ProcesosTab },
  { id: "areas", nombre: "Áreas", Contenido: AreasTab },
  { id: "cargos", nombre: "Cargos", Contenido: CargosTab },
  { id: "listas", nombre: "Listas", Contenido: CatalogosTab },
] as const;

type Id = (typeof PESTANAS)[number]["id"];

export default function EstructuraPage() {
  const [params, setParams] = useSearchParams();
  // Sin respuesta se ofrece todo: el servidor es quien decide.
  const [puedeGestionar, setPuedeGestionar] = useState(true);
  useEffect(() => {
    void obtenerPermisosEstructura().then((p) => setPuedeGestionar(p.gestionar)).catch(() => undefined);
  }, []);
  const activa = PESTANAS.find((p) => p.id === params.get("vista")) ?? PESTANAS[0];

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo="Configuración"
        titulo="Estructura de la empresa"
        descripcion="La base que usan los estándares, los documentos y el plan de trabajo."
        icono={Network}
        illustration="configuracion"
      />
      <Pestanas<Id>
        etiqueta="Qué configurar"
        valor={activa.id}
        alCambiar={(id) => setParams({ vista: id }, { replace: true })}
        pestanas={PESTANAS.map(({ id, nombre }) => ({ id, nombre }))}
      >
        <div className="pt-4">
          <ProveedorPermisoEstructura value={puedeGestionar}>
            <activa.Contenido />
          </ProveedorPermisoEstructura>
        </div>
      </Pestanas>
    </div>
  );
}
