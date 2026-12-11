// Marca resuelta por la credencial pública, sin consultar la empresa del administrador.
import { urlAbsolutaLogo } from "./marcaService";
import type { LogosEmpresa } from "@/shared/ui/LogoEmpresa";

export type MarcaPublica = { nombre: string; logos: {
  principal?: string | null; horizontal?: string | null; sobre_oscuro?: string | null;
} };

export function logosPublicos(marca: MarcaPublica): LogosEmpresa {
  const url = (valor?: string | null) => valor ? urlAbsolutaLogo(valor) : null;
  return { principal: url(marca.logos.principal), horizontal: url(marca.logos.horizontal), sobreOscuro: url(marca.logos.sobre_oscuro) };
}

export function marcaDeConsulta(consulta: { fase: string; datos?: { marca_empresa?: MarcaPublica | null } | null }) {
  return consulta.fase === "listo" ? consulta.datos?.marca_empresa : null;
}
