// src/shared/ui/SeccionPlegable.tsx
//
// Un panel de la casa que se puede cerrar, con memoria.
//
// Para qué: en una pantalla larga de redacción —un curso con sus datos
// normativos, sus lecciones y su checklist— lo que ya está terminado sigue
// ocupando la mitad del alto y empujando hacia abajo lo que falta. Poder
// cerrarlo convierte una pantalla que se recorre en una que se revisa.
//
// Por qué NO es `<details>`: la cabecera lleva su propia acción («Agregar
// lección»), y un botón dentro de un `<summary>` abre y cierra la sección
// además de hacer lo suyo. Se arregla con `stopPropagation`, que es exactamente
// la clase de parche que deja un control comportándose distinto según dónde se
// pulse. Con `aria-expanded` + `aria-controls` el patrón es el estándar de
// acordeón y la acción vive fuera del disparador.
//
// La memoria es por sección y por navegador (`localStorage`). No viaja al
// servidor: qué tiene uno plegado es comodidad de su pantalla, no un dato del
// producto.

import { createContext, useContext, useEffect, useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

const GrupoPlegable = createContext<{ activa: string | null; cambiar: (id: string | null) => void } | null>(null);

/** Agrupa secciones con apertura exclusiva; los valores del formulario siguen montados. */
export function GrupoSeccionesPlegables({ children, inicial = null, valor, alCambiar }: {
  children: ReactNode; inicial?: string | null; valor?: string | null; alCambiar?: (id: string | null) => void;
}) {
  const [interna, setInterna] = useState(inicial);
  return <GrupoPlegable.Provider value={{ activa: valor === undefined ? interna : valor, cambiar: id => { setInterna(id); alCambiar?.(id); } }}>{children}</GrupoPlegable.Provider>;
}

function leerMemoria(clave: string | undefined, defecto: boolean): boolean {
  if (!clave) return defecto;
  try {
    const guardado = window.localStorage.getItem(clave);
    return guardado === null ? defecto : guardado === "1";
  } catch {
    // Ventana privada, almacenamiento bloqueado, captura de miniatura: leer
    // puede LANZAR, no solo devolver vacío. Sin este catch la pantalla entera
    // se cae por recordar si un panel estaba plegado.
    return defecto;
  }
}

export function SeccionPlegable({
  titulo,
  descripcion,
  estado,
  accion,
  children,
  abiertaPorDefecto = true,
  claveMemoria,
  className,
  abierta: abiertaControlada,
  alAlternar,
  idGrupo,
}: {
  titulo: string;
  /** Línea de apoyo bajo el título. Se ve también plegada. */
  descripcion?: ReactNode;
  /** Señal de avance: una insignia, un «3 de 4». Se ve SIEMPRE, plegada o no. */
  estado?: ReactNode;
  /** Acción propia de la sección. Nunca dentro del disparador. */
  accion?: ReactNode;
  children: ReactNode;
  abiertaPorDefecto?: boolean;
  /** Clave de `localStorage`. Sin ella, la sección no recuerda nada. */
  claveMemoria?: string;
  className?: string;
  /**
   * Para controlarla desde fuera: una sección que se pliega sola al guardar.
   *
   * Si se pasa, manda ella y el estado interno queda de respaldo. La sección
   * sigue recordando en `localStorage` igual, porque quien la plegó a mano
   * espera encontrarla plegada la próxima vez aunque alguien la abra por
   * código en el medio.
   */
  abierta?: boolean;
  alAlternar?: (abierta: boolean) => void;
  /** Identidad editorial dentro de un grupo de apertura exclusiva. */
  idGrupo?: string;
}) {
  const grupo = useContext(GrupoPlegable);
  const idContenido = useId();
  const [abiertaInterna, setAbiertaInterna] = useState(() =>
    leerMemoria(claveMemoria, abiertaPorDefecto)
  );
  const agrupada = grupo !== null && idGrupo !== undefined;
  const abierta = abiertaControlada ?? (agrupada ? grupo.activa === idGrupo : abiertaInterna);

  function alternar() {
    const siguiente = !abierta;
    setAbiertaInterna(siguiente);
    if (agrupada) grupo.cambiar(siguiente ? idGrupo : null);
    alAlternar?.(siguiente);
  }

  useEffect(() => {
    if (!claveMemoria) return;
    try {
      window.localStorage.setItem(claveMemoria, abierta ? "1" : "0");
    } catch {
      // Que no se pueda recordar no es motivo para romper nada.
    }
  }, [claveMemoria, abierta]);

  return (
    <section
      className={cn(
        "overflow-hidden rounded-rel-panel border border-rel-border bg-rel-surface shadow-xs",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 p-6">
        <button
          type="button"
          onClick={alternar}
          aria-expanded={abierta}
          aria-controls={idContenido}
          className="group flex min-w-0 flex-1 items-start gap-3 text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rel-primary focus-visible:ring-offset-2"
        >
          <ChevronDown
            className={cn(
              "mt-1 h-5 w-5 shrink-0 text-rel-muted transition-transform duration-enter ease-rel-out motion-reduce:transition-none",
              !abierta && "-rotate-90"
            )}
            aria-hidden="true"
          />
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-rel-heading text-lg font-bold text-rel-dark">{titulo}</span>
              {estado}
            </span>
            {descripcion ? (
              <span className="mt-1 block font-rel-body text-sm text-rel-muted">
                {descripcion}
              </span>
            ) : null}
          </span>
        </button>

        {accion ? <div className="shrink-0">{accion}</div> : null}
      </div>

      {/* La altura se anima, no el contenido: una fila de rejilla que pasa de
          `0fr` a `1fr` —el navegador sabe cuánto mide el contenido aunque no
          sepamos nosotros—. Es lo que evita el salto de golpe sin medir nada
          con JavaScript.

          Sigue montado cuando está plegada, y por la misma razon de siempre:
          desmontar tira el formulario a medio llenar de quien pliega la
          seccion sin querer. `invisible` la saca del tabulador y de lectores
          de pantalla, y su transicion es discreta: se aplica al FINAL del
          cierre y al PRINCIPIO de la apertura, asi que el contenido se ve
          mientras se pliega y nunca queda focalizable una vez cerrado.
          `aria-hidden` cubre al lector mientras tanto. */}
      <div
        id={idContenido}
        aria-hidden={abierta ? undefined : true}
        inert={!abierta}
        className={cn(
          "grid transition-[grid-template-rows] duration-enter ease-rel-out motion-reduce:transition-none",
          abierta ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        <div
          className={cn(
            "min-h-0 overflow-hidden transition-[visibility] duration-enter motion-reduce:transition-none",
            abierta ? "visible" : "invisible"
          )}
        >
          <div className="border-t border-rel-border p-6">{children}</div>
        </div>
      </div>
    </section>
  );
}
