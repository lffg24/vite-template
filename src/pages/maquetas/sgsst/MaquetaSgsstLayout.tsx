// Marco de las maquetas de SG-SST: el mismo menú lateral del producto y la
// búsqueda rápida (Ctrl/⌘ + K). Solo existe en desarrollo.
import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { ChartLine, Wrench, AlarmClock, CalendarRange, ClipboardCheck, ListChecks, FileText, Gauge, Map, Search, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import RoleSidebar from "@/features/navigation/components/RoleSidebar";
import type { NavigationEntry } from "@/features/navigation/navigationTree";
import { Pill } from "@/shared/ui/Pill";
import { Ambiente } from "@/shared/ui/ambiente";
import { ESTANDARES } from "./estandares";
import { rutaEstandar } from "./modelo";

const MENU: NavigationEntry[] = [
  { label: "Mapa del sistema", to: "/maquetas/sgsst/mapa", icon: Map },
  { label: "Peligros y controles", to: "/maquetas/sgsst/peligros", icon: ShieldAlert },
  { label: "Inicio", to: "/maquetas/sgsst/inicio", icon: Gauge },
  { label: "Estándares", to: "/maquetas/sgsst/estandares", icon: ClipboardCheck },
  { label: "Plan de trabajo", to: "/maquetas/sgsst/plan", icon: CalendarRange },
  { label: "Documentos", to: "/maquetas/sgsst/documentos", icon: FileText },
  { label: "Inspecciones", to: "/maquetas/sgsst/inspecciones", icon: ListChecks },
  { label: "Acciones", to: "/maquetas/sgsst/acciones", icon: Wrench },
  { label: "Indicadores", to: "/maquetas/sgsst/indicadores", icon: ChartLine },
  { label: "Vencimientos", to: "/maquetas/sgsst/vencimientos", icon: AlarmClock },
];

export default function MaquetaSgsstLayout() {
  const [buscando, setBuscando] = useState(false);
  const navegar = useNavigate();

  useEffect(() => {
    const atajo = (evento: KeyboardEvent) => {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "k") {
        evento.preventDefault();
        setBuscando((v) => !v);
      }
    };
    window.addEventListener("keydown", atajo);
    return () => window.removeEventListener("keydown", atajo);
  }, []);

  const ir = (ruta: string) => {
    setBuscando(false);
    navegar(ruta);
  };

  return (
    <div className="flex min-h-screen flex-col bg-rel-canvas sm:flex-row">
      <RoleSidebar
        items={MENU}
        storageKey="abril360.maqueta-sgsst.sidebar.collapsed"
        brandTitle="ABRIL360"
        brandSubtitle="Seguridad y salud en el trabajo"
        avatarText="PS"
        userTitle="Profesional SG-SST"
        userSubtitle="Usuario de ejemplo"
        navLabel="Navegación de SG-SST"
        footerTitle="Maqueta · datos de ejemplo"
        footerLink=""
        footerLinkLabel=""
      />
      <main className="relative isolate min-w-0 flex-1 p-3 sm:p-6">
        <Ambiente composicion="puntos" intensidad="sutil" />
        <div className="mx-auto max-w-7xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Pill tono="atencion">Maqueta · datos de ejemplo, nada se guarda</Pill>
            <Button type="button" variant="relOutline" onClick={() => setBuscando(true)}>
              <Search aria-hidden="true" />
              Buscar estándar o pantalla
              <kbd className="hidden rounded-rel-control border border-rel-border px-1.5 text-xs text-rel-muted sm:inline">Ctrl K</kbd>
            </Button>
          </div>
          <Outlet />
        </div>
      </main>

      <CommandDialog open={buscando} onOpenChange={setBuscando}>
        <CommandInput placeholder="Escribe un numeral, un tema o una pantalla" />
        <CommandList>
          <CommandEmpty>Nada coincide.</CommandEmpty>
          <CommandGroup heading="Pantallas">
            {MENU.map((entrada) =>
              "to" in entrada ? (
                <CommandItem key={entrada.to} onSelect={() => ir(entrada.to)}>{entrada.label}</CommandItem>
              ) : null,
            )}
          </CommandGroup>
          <CommandGroup heading="Estándares">
            {ESTANDARES.map((e) => (
              <CommandItem key={e.numeral} onSelect={() => ir(rutaEstandar(e.numeral))}>
                {e.numeral} · {e.nombre}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  );
}
