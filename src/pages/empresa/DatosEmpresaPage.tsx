// src/pages/empresa/DatosEmpresaPage.tsx
//
// Los datos base de la empresa activa, de SOLO LECTURA. Quien necesita cambiarlos
// hoy lo pide a soporte de REL: editar NIT y razón social —que salen en documentos
// legales— tendrá su propio permiso cuando se construya la edición.

import { Building2 } from "lucide-react";

import { useContexto } from "@/features/contexto/ProveedorContexto";
import { obtenerPerfil, type PerfilEmpresa } from "@/features/marca/marcaService";
import { useConsulta } from "@/hooks/useConsulta";
import { Aviso } from "@/shared/ui/Aviso";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Panel } from "@/shared/ui/Panel";

const CAMPOS: { clave: keyof PerfilEmpresa; etiqueta: string }[] = [
  { clave: "razon_social", etiqueta: "Razón social" },
  { clave: "nit", etiqueta: "NIT" },
  { clave: "representante_legal", etiqueta: "Representante legal" },
  { clave: "direccion", etiqueta: "Dirección" },
  { clave: "ciudad", etiqueta: "Ciudad" },
  { clave: "pais", etiqueta: "País" },
  { clave: "telefono", etiqueta: "Teléfono" },
  { clave: "correo_contacto", etiqueta: "Correo de contacto" },
  { clave: "sitio_web", etiqueta: "Sitio web" },
];

export default function DatosEmpresaPage() {
  const { empresaId } = useContexto();
  const consulta = useConsulta<PerfilEmpresa>(() => obtenerPerfil(), [empresaId]);
  const perfil = consulta.datos;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <PageHeader
        antetitulo="Empresa"
        titulo={perfil?.nombre ?? "Datos de la empresa"}
        descripcion="La información base con la que ABRIL360 identifica a tu empresa."
        icono={Building2}
      />
      {consulta.fase === "cargando" && <p role="status" className="text-sm text-rel-muted">Cargando los datos…</p>}
      {consulta.fase === "error" && (
        <Aviso tono="peligro" titulo="No pudimos cargar los datos">
          {consulta.error?.message}
        </Aviso>
      )}
      {perfil && (
        <>
          <Aviso tono="info">
            Estos datos son de solo lectura. Si alguno está mal, pide el cambio a soporte de REL.
          </Aviso>
          <Panel titulo="Datos base">
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {CAMPOS.map(({ clave, etiqueta }) => (
                <div key={clave}>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-rel-muted">{etiqueta}</dt>
                  <dd className="mt-1 text-sm text-rel-dark">{perfil[clave] || "Sin dato"}</dd>
                </div>
              ))}
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-rel-muted">Actividad económica</dt>
                <dd className="mt-1 text-sm text-rel-dark">{perfil.actividad_economica || "Sin dato"}</dd>
              </div>
            </dl>
          </Panel>
        </>
      )}
    </div>
  );
}
