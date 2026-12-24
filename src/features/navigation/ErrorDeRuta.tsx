import { useRouteError } from "react-router-dom";

import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";

// Una pestaña abierta puede conservar referencias a archivos de una versión anterior.
// La recuperación es explícita: nunca recargamos automáticamente un formulario.
export function ErrorDeRuta({ recargar = () => window.location.reload() }: { recargar?: () => void }) {
  const error = useRouteError();
  const archivoNoDisponible = error instanceof Error &&
    /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk .* failed|error loading dynamically imported module/i.test(error.message);

  return (
    <main className="mx-auto w-full max-w-2xl p-4 sm:p-8">
      <ErrorDeCarga
        titulo="No pudimos abrir esta pantalla"
        mensaje={archivoNoDisponible
          ? "La conexión se interrumpió o la aplicación se actualizó. Reintenta para cargar la versión actual. Si tenías cambios sin guardar, se perderán al recargar."
          : "Ocurrió un problema al abrir esta pantalla. Puedes reintentar. Si tenías cambios sin guardar, se perderán al recargar."}
        reintentar={recargar}
      />
    </main>
  );
}
