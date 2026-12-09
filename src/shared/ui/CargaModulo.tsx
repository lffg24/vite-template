// Espera global de rutas: identidad, ilustración y actividad sin porcentaje ficticio.
// Es independiente de autenticación y servicios para poder mostrarse en Suspense.
import { Caja } from "./Caja";
import { Illustration } from "./illustration/Illustration";

export function CargaModulo({ compacta = false }: { compacta?: boolean }) {
  return (
    <div className={`rel-scope grid place-items-center bg-rel-canvas px-5 py-10 font-rel-body text-rel-dark ${compacta ? "min-h-80" : "min-h-screen min-h-[100dvh]"}`}>
      <Caja aire="amplio" className="w-full max-w-sm text-center shadow-rel-soft" role="status" aria-live="polite" aria-atomic="true">
        <div className="relative mx-auto mb-5 h-32 w-32">
          <div className="absolute inset-0 rounded-full border-2 border-rel-border border-t-rel-primary motion-safe:animate-spin" aria-hidden="true" />
          <Illustration name="archivo-cargando" size="full" priority className="h-full p-3" />
        </div>
        <p className="font-rel-heading text-xl font-bold">Preparando tu espacio</p>
        <p className="mt-2 text-sm leading-relaxed text-rel-muted">Estamos cargando el módulo.</p>
        <p className="mt-6 text-xs font-semibold tracking-wide text-rel-accent-ink">ABRIL360</p>
      </Caja>
    </div>
  );
}
