// src/shared/ui/SelectorEmpresa.tsx
//
// El selector de empresa activa: la pieza visible de «paso de mi perfil a esta
// empresa». Es PRESENTACIONAL: recibe lo que debe mostrar y avisa qué se eligió.
// No conoce la API ni la sesión; eso lo hace `SelectorContexto`.
//
// Por qué existe como pieza del kit y no dentro del menú lateral: lo van a usar
// SG-SST, Capacitaciones, CX y PESV, y cada uno lo habría vuelto a dibujar.
//
// Decisiones:
//
// - **La empresa activa siempre se ve.** Contraído el menú, queda el avatar con
//   las iniciales y el nombre en `title`/`aria-label`: quien trabaja en una
//   empresa no debe tener que adivinar en cuál está.
// - **Escritorio: popover. Móvil: hoja inferior.** Mismo contenido; en móvil el
//   pulgar alcanza la hoja y no el borde superior de la pantalla.
// - **Filas de 44 px.** Es el control táctil del kit.
// - **Búsqueda solo cuando hace falta** (`conBusqueda`): con tres empresas un
//   campo de búsqueda es ruido; con cien es indispensable.
// - **Ctrl/⌘ + K** abre la lista desde cualquier punto del módulo.
// - El módulo contratado se escribe como texto. El estado nunca va solo en color.
//
// Accesibilidad: el disparador es un botón con `aria-haspopup="dialog"` y
// `aria-expanded`; la lista usa cmdk (rol `listbox`, navegación con flechas).
// Los iconos son decorativos.

import { useEffect, useState } from "react";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

import { LogoEmpresa, elegirLogo, type LogosEmpresa } from "./LogoEmpresa";

export interface OpcionEmpresa {
  id: string;
  nombre: string;
  esPropia: boolean;
  modulos: string[];
  /** Direcciones completas de los logos, si la empresa los tiene. */
  logos?: LogosEmpresa;
}

const NOMBRE_MODULO: Record<string, string> = {
  CAPACITACIONES: "Capacitaciones",
  SG_SST: "SG-SST",
  SST: "SG-SST",
  PESV: "PESV",
  CX: "CX",
  PSICOSOCIAL: "Riesgo psicosocial",
};

function modulo(codigo: string): string {
  return NOMBRE_MODULO[codigo] ?? codigo.charAt(0) + codigo.slice(1).toLowerCase().replace(/_/g, " ");
}

function iniciales(nombre: string): string {
  const letras = nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  return letras || "EM";
}

export interface SelectorEmpresaProps {
  activa: { id: string; nombre: string; logos?: LogosEmpresa };
  opciones: OpcionEmpresa[];
  /** Ids de empresas usadas hace poco; se muestran primero cuando no se busca. */
  recientes?: string[];
  alElegir: (id: string) => void;
  cambiando?: boolean;
  /** Menú lateral contraído: solo el avatar. */
  compacto?: boolean;
  /** Muestra el campo de búsqueda (más de 7 empresas, o el servidor tiene más). */
  conBusqueda?: boolean;
  busqueda?: string;
  alBuscar?: (texto: string) => void;
  buscando?: boolean;
}

export function SelectorEmpresa({
  activa,
  opciones,
  recientes = [],
  alElegir,
  cambiando = false,
  compacto = false,
  conBusqueda = false,
  busqueda = "",
  alBuscar,
  buscando = false,
}: SelectorEmpresaProps) {
  const [abierto, setAbierto] = useState(false);
  const movil = useIsMobile();

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAbierto((v) => !v);
      }
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, []);

  const elegir = (id: string) => {
    setAbierto(false);
    if (id !== activa.id) alElegir(id);
  };

  const recientesPresentes = busqueda
    ? []
    : recientes.map((id) => opciones.find((o) => o.id === id)).filter((o): o is OpcionEmpresa => !!o && o.id !== activa.id);
  const idsRecientes = new Set(recientesPresentes.map((o) => o.id));
  const resto = opciones.filter((o) => !idsRecientes.has(o.id));

  const lista = (
    <Command shouldFilter={false} className="bg-transparent">
      {conBusqueda && (
        <CommandInput
          value={busqueda}
          onValueChange={alBuscar}
          placeholder="Buscar empresa"
          aria-label="Buscar empresa"
        />
      )}
      <CommandList className="max-h-[min(60vh,22rem)]">
        {buscando && (
          <p role="status" className="flex items-center gap-2 px-3 py-3 text-sm text-rel-muted">
            <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            Buscando…
          </p>
        )}
        <CommandEmpty>No hay empresas que coincidan.</CommandEmpty>
        {recientesPresentes.length > 0 && (
          <CommandGroup heading="Recientes">
            {recientesPresentes.map((o) => (
              <FilaEmpresa key={`r-${o.id}`} opcion={o} activa={false} alElegir={elegir} />
            ))}
          </CommandGroup>
        )}
        <CommandGroup heading={recientesPresentes.length > 0 ? "Todas" : "Empresas"}>
          {resto.map((o) => (
            <FilaEmpresa key={o.id} opcion={o} activa={o.id === activa.id} alElegir={elegir} />
          ))}
        </CommandGroup>
      </CommandList>
    </Command>
  );

  const disparador = (
    <Button
      type="button"
      variant="ghost"
      aria-haspopup="dialog"
      aria-expanded={abierto}
      aria-label={compacto ? `Empresa activa: ${activa.nombre}. Cambiar de empresa` : undefined}
      title={compacto ? activa.nombre : undefined}
      disabled={cambiando}
      className={cn(
        "h-auto min-h-11 w-full whitespace-normal rounded-rel-control border-white/10 bg-white/5 text-left font-normal text-white",
        "hover:bg-white/10 hover:text-white",
        compacto ? "justify-center p-1" : "justify-start gap-3 px-3 py-2"
      )}
    >
      {!cambiando && elegirLogo(activa.logos, "principal", "oscuro") ? (
        <LogoEmpresa nombre={activa.nombre} logos={activa.logos} fondo="oscuro" tamano="sm" cuadro decorativo />
      ) : (
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-rel-control bg-rel-sky font-bold text-rel-dark" aria-hidden="true">
          {cambiando ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : iniciales(activa.nombre)}
        </span>
      )}
      {!compacto && (
        <>
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-white/70">Empresa activa</span>
            <span className="block truncate text-sm font-semibold">{activa.nombre}</span>
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 text-white/70" aria-hidden="true" />
        </>
      )}
    </Button>
  );

  if (movil) {
    return (
      <>
        <div onClick={() => setAbierto(true)}>{disparador}</div>
        <Drawer open={abierto} onOpenChange={setAbierto}>
          <DrawerContent className="bg-rel-surface">
            <DrawerHeader>
              <DrawerTitle className="font-rel-heading text-rel-dark">Cambiar de empresa</DrawerTitle>
              <DrawerDescription className="text-rel-muted">
                Las opciones del menú cambian según la empresa que elijas.
              </DrawerDescription>
            </DrawerHeader>
            <div className="px-2 pb-6">{lista}</div>
          </DrawerContent>
        </Drawer>
      </>
    );
  }

  return (
    <Popover open={abierto} onOpenChange={setAbierto}>
      <PopoverTrigger asChild>{disparador}</PopoverTrigger>
      <PopoverContent align="start" className="w-80 border-rel-border bg-rel-surface p-1 text-rel-dark" aria-label="Cambiar de empresa">
        {lista}
      </PopoverContent>
    </Popover>
  );
}

function FilaEmpresa({
  opcion,
  activa,
  alElegir,
}: {
  opcion: OpcionEmpresa;
  activa: boolean;
  alElegir: (id: string) => void;
}) {
  const detalle = opcion.esPropia
    ? "Mi empresa"
    : opcion.modulos.length > 0
      ? opcion.modulos.map(modulo).join(" · ")
      : "Sin módulos contratados";
  return (
    <CommandItem
      value={opcion.id}
      onSelect={() => alElegir(opcion.id)}
      className="min-h-11 gap-3 rounded-rel-control px-2"
    >
      <LogoEmpresa nombre={opcion.nombre} logos={opcion.logos} tamano="sm" cuadro decorativo />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{opcion.nombre}</span>
        <span className="block truncate text-xs text-rel-muted">{detalle}</span>
      </span>
      {activa && (
        <>
          <Check className="h-4 w-4 shrink-0 text-rel-primary" aria-hidden="true" />
          <span className="sr-only">Empresa activa</span>
        </>
      )}
    </CommandItem>
  );
}
