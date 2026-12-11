// El verificador público de una copia impresa de un documento (el destino del QR).
//
// Lo abre quien tiene la hoja en la mano, sin cuenta. Solo dice si ESA versión sigue
// vigente y, si no, cuál es la vigente. No muestra contenido ni personas.
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { AlertTriangle, BadgeCheck, SearchX } from "lucide-react";

import { ParticipanteLayout } from "@/features/participacion/ParticipanteLayout";
import { verificarCopiaDocumento, type VerificacionCopia } from "@/services/participacionService";
import type { ErrorPublico } from "@/types/participacion";
import { Caja } from "@/shared/ui/Caja";

type Estado = { tipo: "cargando" } | { tipo: "ok"; datos: VerificacionCopia } | { tipo: "no_encontrada" } | { tipo: "limite" } | { tipo: "error" };

export default function VerificarCopiaPage() {
  const { codigo = "" } = useParams<{ codigo: string }>();
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });
  // Una sola petición por código: el endpoint tiene límite por IP y Strict Mode monta dos veces.
  const yaBuscado = useRef<string | null>(null);

  useEffect(() => {
    if (yaBuscado.current === codigo) return;
    yaBuscado.current = codigo;
    verificarCopiaDocumento(codigo)
      .then((datos) => setEstado({ tipo: "ok", datos }))
      .catch((e: ErrorPublico) =>
        setEstado(
          e.status === 404 ? { tipo: "no_encontrada" } : e.motivo === "demasiadas_peticiones" ? { tipo: "limite" } : { tipo: "error" },
        ),
      );
  }, [codigo]);

  return (
    <ParticipanteLayout contexto="Verificación">
      <h1 className="font-rel-heading text-2xl font-bold">Verificar una copia impresa</h1>
      <div className="mt-6" aria-live="polite">
        {estado.tipo === "cargando" ? <p role="status" className="text-base text-rel-muted">Comprobando…</p> : null}
        {estado.tipo === "ok" ? <Resultado d={estado.datos} /> : null}
        {estado.tipo === "no_encontrada" ? (
          <Tarjeta icono={<SearchX className="size-6 text-rel-danger" aria-hidden="true" />} fondo="bg-rel-danger-subtle" titulo="No encontramos esta copia">
            Revisa que el código esté completo. Si la hoja no tiene un código válido, no la uses: pide la versión vigente.
          </Tarjeta>
        ) : null}
        {estado.tipo === "limite" ? <p role="alert" className="text-base text-rel-danger">Demasiados intentos desde esta red. Espera un minuto.</p> : null}
        {estado.tipo === "error" ? <p role="alert" className="text-base text-rel-danger">No pudimos comprobar esta copia ahora. Intenta de nuevo en un momento.</p> : null}
      </div>
    </ParticipanteLayout>
  );
}

function Resultado({ d }: { d: VerificacionCopia }) {
  const vigente = d.estado === "vigente";
  return (
    <Tarjeta
      icono={vigente ? <BadgeCheck className="size-6 text-rel-success" aria-hidden="true" /> : <AlertTriangle className="size-6 text-rel-danger" aria-hidden="true" />}
      fondo={vigente ? "bg-rel-success-subtle" : "bg-rel-danger-subtle"}
      titulo={vigente ? "Esta copia está vigente" : "Esta copia está obsoleta"}
    >
      <p>
        <strong>{d.documento}</strong> · {d.titulo} · versión {d.numero}
      </p>
      <p className="mt-2">
        {vigente
          ? "Es la versión vigente del documento hoy."
          : d.vigente_numero
            ? `Ya no vale. La versión vigente es la ${d.vigente_numero}: pídela y deja de usar esta hoja.`
            : "Ya no vale y hoy el documento no tiene una versión vigente."}
      </p>
    </Tarjeta>
  );
}

function Tarjeta({ icono, fondo, titulo, children }: { icono: React.ReactNode; fondo: string; titulo: string; children: React.ReactNode }) {
  return (
    <Caja papel="fila" aire="amplio" className={`${fondo} space-y-2`}>
      <div className="flex items-center gap-3">
        {icono}
        <h2 className="font-rel-heading text-xl font-bold text-rel-dark">{titulo}</h2>
      </div>
      <div className="text-base leading-relaxed text-rel-dark">{children}</div>
    </Caja>
  );
}
