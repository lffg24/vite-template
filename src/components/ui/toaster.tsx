import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react"

import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"

/**
 * El azulejo del icono, el color de la cuenta atras y el icono, por tono.
 *
 * Es el mismo lenguaje que Psicosocial ya usaba en `ToastCard`. Estaba escrito
 * allí y en ningún sitio compartido, así que el resto del producto avisaba con
 * una caja gris que no se parecía a nada de la casa — que es justo la queja.
 */
const TONO = {
  default: { clases: "bg-accent text-primary-ink ring-1 ring-border", barra: "bg-primary", Icono: Info },
  success: { clases: "bg-success-subtle text-success ring-1 ring-success/20", barra: "bg-success", Icono: CheckCircle2 },
  warning: { clases: "bg-warning-subtle text-warning-ink ring-1 ring-warning/20", barra: "bg-warning", Icono: AlertTriangle },
  destructive: { clases: "bg-danger-subtle text-danger ring-1 ring-danger/20", barra: "bg-danger", Icono: XCircle },
} as const

type Tono = keyof typeof TONO

/**
 * Cuanto tiempo se queda cada aviso en pantalla.
 *
 * Antes era el valor por defecto de Radix (5 s) para todos y nadie lo veia.
 * Ahora depende de lo que cuesta perderselo:
 *
 *   - exito  4 s    «Se guardo»: se ve y se olvida.
 *   - info   5 s
 *   - alerta 7 s    algo requiere atencion, merece una segunda lectura.
 *   - error  9 s    hay que entender que fallo y que hacer.
 *
 * Se suma tiempo de lectura (~35 ms por caracter pasado de 60) y, si el aviso
 * trae un boton, nunca baja de 10 s: una accion que desaparece antes de poder
 * pulsarla no es una accion. Tope de 15 s. `duration` explicito manda siempre.
 */
const BASE_MS: Record<Tono, number> = { success: 4000, default: 5000, warning: 7000, destructive: 9000 }

export function duracionAviso(
  variant: Tono | null | undefined,
  { texto = 0, conAccion = false }: { texto?: number; conAccion?: boolean } = {},
): number {
  const base = BASE_MS[variant ?? "default"] ?? BASE_MS.default
  const lectura = Math.max(0, texto - 60) * 35
  const total = base + lectura
  return Math.min(15000, conAccion ? Math.max(10000, total) : total)
}

function largoDe(nodo: React.ReactNode): number {
  return typeof nodo === "string" || typeof nodo === "number" ? String(nodo).length : 0
}

export function Toaster() {
  const { toasts } = useToast()

  return (
    // `swipeDirection="up"`: en el movil se descarta deslizando hacia donde
    // flota, que es lo que el dedo espera.
    <ToastProvider swipeDirection="up" swipeThreshold={40}>
      {toasts.map(function ({ id, title, description, action, variant, duration, ...props }) {
        const tono = TONO[(variant ?? "default") as Tono] ?? TONO.default
        const Icono = tono.Icono
        const ms =
          duration ??
          duracionAviso(variant as Tono | null | undefined, {
            texto: largoDe(title) + largoDe(description),
            conAccion: Boolean(action),
          })
        return (
          <Toast
            key={id}
            variant={variant}
            duration={ms}
            // Un error se anuncia de inmediato; un «se guardo» espera a que el
            // lector de pantalla termine lo que estaba diciendo.
            type={variant === "destructive" ? "foreground" : "background"}
            style={{ "--aviso-duracion": `${ms}ms` } as React.CSSProperties}
            {...props}
          >
            <span
              aria-hidden="true"
              className={`grid size-10 shrink-0 place-items-center rounded-xl ${tono.clases}`}
            >
              {/* El icono entra con un rebote propio: es lo primero que el ojo
                  encuentra y cuenta el tono antes de leer una palabra. */}
              <Icono
                aria-hidden="true"
                className="size-5 animate-in zoom-in-50 duration-attention ease-rel-spring motion-reduce:animate-none"
              />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && <ToastDescription>{description}</ToastDescription>}
              {action ? <div className="mt-3">{action}</div> : null}
            </div>
            <ToastClose />
            {/* La cuenta atras: una barra de 3 px que se vacia en el tiempo que
                el aviso va a quedarse. Se detiene con el cursor o el foco
                encima, igual que el temporizador real. */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-border/40"
            >
              <span
                className={`block h-full origin-left animate-[aviso-cuenta-atras_var(--aviso-duracion)_linear_forwards] group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] motion-reduce:hidden ${tono.barra}`}
              />
            </span>
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
