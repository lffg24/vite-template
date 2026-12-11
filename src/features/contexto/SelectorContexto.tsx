// src/features/contexto/SelectorContexto.tsx
//
// Une el selector visual con el proveedor. Dos reglas del producto viven aquí:
//
// 1. **Si no hay otra empresa a la que pasar, no se pinta nada.** Ni un selector
//    deshabilitado ni «Mi empresa» sola: la persona sin asignaciones no tiene
//    por qué enterarse de que la función existe.
// 2. **Un formulario con cambios sin guardar frena el cambio** y pide
//    confirmación: cambiar de empresa remonta el módulo y lo escrito se perdería.

import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { DialogoCasa } from "@/shared/ui/DialogoCasa";
import { SelectorEmpresa, type OpcionEmpresa } from "@/shared/ui/SelectorEmpresa";
import { hayCambiosSinGuardar } from "./contextoEventos";
import { urlAbsolutaLogo } from "@/features/marca/marcaService";
import { listarContextos, type EmpresaContexto } from "./contextoService";
import { useContexto } from "./ProveedorContexto";

const UMBRAL_BUSQUEDA = 7;

function aOpcion(i: EmpresaContexto): OpcionEmpresa {
  return {
    id: i.empresa_id,
    nombre: i.nombre,
    esPropia: i.es_propia,
    modulos: i.modulos,
    logos: i.logos
      ? {
          principal: i.logos.principal ? urlAbsolutaLogo(i.logos.principal) : null,
          sobreOscuro: i.logos.sobre_oscuro ? urlAbsolutaLogo(i.logos.sobre_oscuro) : null,
        }
      : undefined,
  };
}

export function SelectorContexto({ compacto = false }: { compacto?: boolean }) {
  const { lista, cambiar, cambiando, recientes } = useContexto();
  const [busqueda, setBusqueda] = useState("");
  const [remotos, setRemotos] = useState<OpcionEmpresa[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [pendiente, setPendiente] = useState<string | null>(null);
  const [falloCambio, setFalloCambio] = useState(false);
  const controlador = useRef<AbortController | null>(null);

  const opciones = useMemo<OpcionEmpresa[]>(
    () =>
      (lista?.items ?? []).map(aOpcion),
    [lista]
  );
  const hayMas = lista?.hay_mas ?? false;

  // Con pocas empresas se filtra en el cliente. Con más de las que trae la lista
  // inicial, la búsqueda va al servidor (prefijo, indexada), con retardo para no
  // pedir en cada tecla.
  useEffect(() => {
    if (!hayMas || busqueda.trim().length < 2) {
      setRemotos(null);
      setBuscando(false);
      return;
    }
    setBuscando(true);
    const espera = setTimeout(() => {
      controlador.current?.abort();
      const c = new AbortController();
      controlador.current = c;
      listarContextos(busqueda.trim(), c.signal)
        .then((datos) => {
          if (c.signal.aborted) return;
          setRemotos(datos.items.map(aOpcion));
        })
        .catch(() => undefined)
        .finally(() => {
          if (!c.signal.aborted) setBuscando(false);
        });
    }, 250);
    return () => {
      clearTimeout(espera);
      controlador.current?.abort();
    };
  }, [busqueda, hayMas]);

  if (!lista || !lista.puede_cambiar) return null;

  const visibles =
    remotos ??
    (busqueda
      ? opciones.filter((o) => o.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()))
      : opciones);

  const ejecutar = async (id: string) => {
    setFalloCambio(false);
    const ok = await cambiar(id);
    if (!ok) setFalloCambio(true);
  };

  const alElegir = (id: string) => {
    if (hayCambiosSinGuardar()) setPendiente(id);
    else void ejecutar(id);
  };

  return (
    <>
      <SelectorEmpresa
        activa={{
          id: lista.activo.empresa_id,
          nombre: lista.activo.nombre,
          logos: opciones.find((o) => o.id === lista.activo.empresa_id)?.logos,
        }}
        opciones={visibles}
        recientes={recientes}
        alElegir={alElegir}
        cambiando={cambiando}
        compacto={compacto}
        conBusqueda={opciones.length > UMBRAL_BUSQUEDA || hayMas}
        busqueda={busqueda}
        alBuscar={setBusqueda}
        buscando={buscando}
      />
      {falloCambio && (
        <p role="alert" className="mt-2 text-xs text-rel-warning">
          No pudimos cambiar de empresa. Inténtalo de nuevo.
        </p>
      )}
      <DialogoCasa
        abierto={pendiente !== null}
        alCerrar={() => setPendiente(null)}
        titulo="Tienes cambios sin guardar"
        descripcion="Si cambias de empresa ahora, lo que escribiste en esta pantalla se perderá."
        tono="aviso"
        acciones={
          <>
            <Button type="button" variant="relOutline" onClick={() => setPendiente(null)}>
              Seguir aquí
            </Button>
            <Button
              type="button"
              variant="rel"
              onClick={() => {
                const id = pendiente;
                setPendiente(null);
                if (id) void ejecutar(id);
              }}
            >
              Cambiar y descartar
            </Button>
          </>
        }
      />
    </>
  );
}
