import * as React from "react"
import * as ToastPrimitives from "@radix-ui/react-toast"
import { cva, type VariantProps } from "class-variance-authority"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

const ToastProvider = ToastPrimitives.Provider

const ToastViewport = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Viewport
    ref={ref}
    // Flotan ARRIBA y al centro, en movil y en escritorio: es donde la vista
    // ya esta cuando acaba de pulsar un boton de la cabecera, y el centro no
    // depende de si hay panel lateral. `env(safe-area-inset-top)` evita la
    // muesca; `pointer-events-none` deja pasar el clic por los huecos.
    label="Notificaciones"
    className={cn(
      "pointer-events-none fixed left-1/2 top-0 z-rel-aviso flex max-h-screen w-full max-w-120 -translate-x-1/2 flex-col gap-2 px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-0 sm:pt-4",
      className
    )}
    {...props}
  />
))
ToastViewport.displayName = ToastPrimitives.Viewport.displayName

const toastVariants = cva(
  // Tarjeta flotante: cae desde arriba con un pequeno rebote y se va hacia
  // arriba. En movil se cierra tambien deslizandola hacia arriba (`swipe`).
  // `group` hace que la barra de cuenta atras se detenga mientras el cursor o el
  // foco estan encima — el tiempo de lectura no corre si estas leyendo.
  "group pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-2xl border p-3.5 pr-11 backdrop-blur-md transition-[translate,opacity] duration-rel-micro ease-rel-out data-[swipe=cancel]:translate-y-0 data-[swipe=end]:translate-y-(--radix-toast-swipe-end-y) data-[swipe=move]:translate-y-(--radix-toast-swipe-move-y) data-[swipe=move]:transition-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:slide-in-from-top-6 data-[state=open]:duration-enter data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:slide-out-to-top-4 data-[state=closed]:duration-exit data-[swipe=end]:animate-out data-[swipe=end]:fade-out-0 motion-reduce:animate-none motion-reduce:transition-none sm:p-4 sm:pr-12",
  {
    variants: {
      // Fondo de tarjeta con sombra tintada del tono: un panel de color entero
      // se lee como alarma del sistema, y la mayoria de estos avisos son
      // «se guardo». El tono lo cuentan el icono y la barra de cuenta atras.
      variant: {
        default:
          "border-border bg-card/95 text-foreground shadow-[0_18px_48px_-12px_hsl(var(--foreground)/0.28)]",
        success:
          "border-success/40 bg-card/95 text-foreground shadow-[0_18px_48px_-12px_hsl(var(--success)/0.38)]",
        warning:
          "border-warning/40 bg-card/95 text-foreground shadow-[0_18px_48px_-12px_hsl(var(--warning)/0.38)]",
        // Se llama `destructive` y no `error` porque es el nombre que ya usan
        // las llamadas repartidas por el producto. Cambiarlo obligaria a tocar
        // cada una para ganar una palabra.
        destructive:
          "destructive group border-danger/40 bg-card/95 text-foreground shadow-[0_18px_48px_-12px_hsl(var(--danger)/0.4)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

const Toast = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Root> &
    VariantProps<typeof toastVariants>
>(({ className, variant, ...props }, ref) => {
  return (
    <ToastPrimitives.Root
      ref={ref}
      className={cn(toastVariants({ variant }), className)}
      {...props}
    />
  )
})
Toast.displayName = ToastPrimitives.Root.displayName

const ToastAction = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Action>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Action>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Action
    ref={ref}
    className={cn(
      // Mismo foco y misma curva que el resto de los controles pulsables.
      "inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-border bg-transparent px-3 font-heading text-sm font-semibold transition-colors duration-rel-micro ease-rel-out hover:bg-surface-subtle focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none hover:group-[.destructive]:border-danger/40 hover:group-[.destructive]:bg-danger hover:group-[.destructive]:text-danger-foreground focus-visible:group-[.destructive]:ring-danger",
      className
    )}
    {...props}
  />
))
ToastAction.displayName = ToastPrimitives.Action.displayName

const ToastClose = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Close>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Close>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Close
    ref={ref}
    className={cn(
      // Visible SIEMPRE, no solo al pasar el raton: con `opacity-0` no habia
      // forma de cerrarlo desde un telefono, donde no hay hover.
      "absolute right-2 top-2 grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors duration-rel-micro ease-rel-out hover:bg-surface-subtle hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
      className
    )}
    toast-close=""
    {...props}
  >
    <X className="h-4 w-4" aria-hidden="true" />
  </ToastPrimitives.Close>
))
ToastClose.displayName = ToastPrimitives.Close.displayName

const ToastTitle = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Title>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Title
    ref={ref}
    className={cn("font-rel-heading text-base font-black tracking-tight", className)}
    {...props}
  />
))
ToastTitle.displayName = ToastPrimitives.Title.displayName

const ToastDescription = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Description>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Description
    ref={ref}
    className={cn("mt-1 text-sm leading-6 text-foreground-soft", className)}
    {...props}
  />
))
ToastDescription.displayName = ToastPrimitives.Description.displayName

type ToastProps = React.ComponentPropsWithoutRef<typeof Toast>

type ToastActionElement = React.ReactElement<typeof ToastAction>

export {
  type ToastProps,
  type ToastActionElement,
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastClose,
  ToastAction,
}
