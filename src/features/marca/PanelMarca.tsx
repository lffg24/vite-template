// src/features/marca/PanelMarca.tsx
//
// El cuerpo de la gestión de logos: los tres espacios y la vista de cómo queda en
// el menú. Se usa en dos sitios con la misma forma y distinto origen: la pantalla
// de marca de la propia empresa y el panel de administración de la plataforma.
// El origen decide a qué empresa y con qué permiso se habla; esto no lo sabe.

import { useState } from "react";

import { useConsulta } from "@/hooks/useConsulta";
import { Aviso } from "@/shared/ui/Aviso";
import { LogoEmpresa } from "@/shared/ui/LogoEmpresa";
import { Panel } from "@/shared/ui/Panel";

import { RanuraLogo } from "./RanuraLogo";
import {
  revisarArchivo,
  urlAbsolutaLogo,
  type Marca,
  type OrigenMarca,
  type VarianteLogo,
} from "./marcaService";

const RANURAS: { variante: VarianteLogo; titulo: string; descripcion: string; sobreOscuro?: boolean }[] = [
  {
    variante: "PRINCIPAL",
    titulo: "Logo principal",
    descripcion: "Tu logo, con la forma que tenga. Es el que se usa por defecto en todas partes.",
  },
  {
    variante: "HORIZONTAL",
    titulo: "Logo horizontal (opcional)",
    descripcion: "Una versión ancha, si la tienes, para constancias e informes. Sin ella se usa el principal.",
  },
  {
    variante: "SOBRE_OSCURO",
    titulo: "Logo para fondo oscuro (opcional)",
    descripcion: "Con tinta clara, si la tienes. Sin él, el principal se muestra sobre una ficha blanca.",
    sobreOscuro: true,
  },
];

export function PanelMarca({ origen, nombre }: { origen: OrigenMarca; nombre: string }) {
  const consulta = useConsulta<Marca>(() => origen.obtener(), [origen]);
  const [ocupada, setOcupada] = useState<VarianteLogo | null>(null);
  const [errores, setErrores] = useState<Partial<Record<VarianteLogo, string>>>({});

  const fallo = (variante: VarianteLogo, mensaje: string | null) =>
    setErrores((previos) => ({ ...previos, [variante]: mensaje ?? undefined }));

  const ejecutar = async (variante: VarianteLogo, accion: () => Promise<Marca>) => {
    setOcupada(variante);
    fallo(variante, null);
    try {
      consulta.fijar(await accion());
    } catch (e) {
      fallo(variante, e instanceof Error ? e.message : "No pudimos completar la acción.");
    } finally {
      setOcupada(null);
    }
  };

  const elegir = (variante: VarianteLogo, archivo: File) => {
    const problema = consulta.datos ? revisarArchivo(archivo, consulta.datos.max_bytes) : null;
    if (problema) return fallo(variante, problema);
    void ejecutar(variante, () => origen.cambiar(variante, archivo));
  };

  const marca = consulta.datos;
  const logos = marca
    ? {
        principal: marca.logos.PRINCIPAL ? urlAbsolutaLogo(marca.logos.PRINCIPAL.url) : null,
        horizontal: marca.logos.HORIZONTAL ? urlAbsolutaLogo(marca.logos.HORIZONTAL.url) : null,
        sobreOscuro: marca.logos.SOBRE_OSCURO ? urlAbsolutaLogo(marca.logos.SOBRE_OSCURO.url) : null,
      }
    : null;

  return (
    <div className="flex flex-col gap-6">
      {consulta.fase === "cargando" && (
        <p role="status" className="text-sm text-rel-muted">Cargando la marca…</p>
      )}
      {consulta.fase === "error" && (
        <Aviso tono="peligro" titulo="No pudimos cargar la marca">
          {consulta.error?.message}
        </Aviso>
      )}

      {marca && (
        <>
          {!marca.puede_gestionar && (
            <Aviso tono="info">Puedes ver la marca de la empresa. Cambiarla es tarea de quien la administra.</Aviso>
          )}
          <Panel titulo="Logos" descripcion="Con cargar uno basta. Solo PNG, de hasta 1 MB; se recortan los márgenes transparentes y se ajusta el tamaño.">
            <div className="grid gap-8 md:grid-cols-3">
              {RANURAS.map((r) => (
                <RanuraLogo
                  key={r.variante}
                  titulo={r.titulo}
                  descripcion={r.descripcion}
                  logo={marca.logos[r.variante]}
                  sobreOscuro={r.sobreOscuro}
                  puedeGestionar={marca.puede_gestionar}
                  ocupada={ocupada === r.variante}
                  error={errores[r.variante] ?? null}
                  alElegir={(archivo) => elegir(r.variante, archivo)}
                  alQuitar={() => void ejecutar(r.variante, () => origen.retirar(r.variante))}
                />
              ))}
            </div>
          </Panel>

          <Panel titulo="Así se ve" descripcion="El menú es oscuro: aquí compruebas cómo queda el logo sobre ese fondo.">
            <div className="flex flex-wrap items-center gap-6 rounded-rel-control bg-rel-dark p-4">
              <LogoEmpresa nombre={nombre} logos={logos} fondo="oscuro" tamano="lg" />
              <LogoEmpresa nombre={nombre} logos={logos} forma="horizontal" fondo="oscuro" tamano="lg" />
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
