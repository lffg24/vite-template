// src/shared/ui/SeleccionEnLinea.tsx
//
// Elegir una opción DONDE SE LEE el dato y que se guarde al elegir. Es la
// hermana de `CampoEnLinea` para los valores que salen de una lista: persona
// asignada, servicio prestado, cliente, prioridad.
//
// ## Por qué existe
//
// `Seleccion` es un control de formulario: no sabe guardar. Cada pantalla que
// la usaba para «cambiar la persona asignada» repetía lo mismo: deshabilitar
// mientras guarda, mostrar el error, no dejar el control en un estado a medias
// si falla. Aquí se hace una vez.
//
// ## Qué decide y qué no
//
// - Decide el gesto: al elegir llama a `alGuardar` y espera; mientras tanto el
//   control queda deshabilitado y declara `aria-busy`.
// - NO decide qué opciones hay ni qué significa «sin valor»: `opciones` y
//   `textoSinValor` son de quien la usa. Con `textoSinValor` aparece una primera
//   opción para vaciar el dato (`alGuardar(null)`).
// - El valor mostrado es `valor`: si guardar falla, el control sigue mostrando
//   lo que había y el error aparece debajo. Nada de estado optimista.
//
// ## Valor que no está en la lista
//
// `valorVisible` permite mostrar algo que ya no es una opción elegible (una
// etiqueta libre, una persona que dejó el proyecto) sin inventar una opción
// que se pueda volver a elegir.
//
// ## Accesibilidad
//
// El control hereda el rol `combobox` de `Seleccion`; `etiqueta` es su nombre.
// El error es `role="alert"` y queda enlazado con `aria-describedby`.

import { useId, useState } from "react";

import { cn } from "@/lib/utils";
import { Seleccion, type OpcionSeleccion } from "./Seleccion";

const SIN_VALOR = "__sin_valor__";
const OTRO = "__valor_visible__";

export function SeleccionEnLinea({
  etiqueta,
  opciones,
  valor,
  alGuardar,
  textoSinValor,
  valorVisible,
  placeholder = "Elige una opción",
  buscable,
  textoBusqueda,
  registrarNuevo,
  soloLectura = false,
  className,
}: {
  /** Nombre accesible del dato: «Persona asignada». */
  etiqueta: string;
  opciones: OpcionSeleccion<string>[];
  /** El valor guardado; `""` si no hay. */
  valor: string;
  /** `null` = vaciar el dato. Si lanza, se muestra el mensaje y el valor no cambia. */
  alGuardar: (nuevo: string | null) => Promise<void> | void;
  /** Si se da, la primera opción vacía el dato («Sin asignar»). */
  textoSinValor?: string;
  /** Texto a mostrar cuando `valor` no está entre las `opciones`. */
  valorVisible?: string;
  placeholder?: string;
  buscable?: boolean;
  textoBusqueda?: string;
  registrarNuevo?: { etiqueta: string; alElegir: (busqueda: string) => void };
  soloLectura?: boolean;
  className?: string;
}) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idError = useId();

  const lista: OpcionSeleccion<string>[] = [
    ...(textoSinValor ? [{ valor: SIN_VALOR, etiqueta: textoSinValor }] : []),
    ...opciones,
  ];
  const fueraDeLista = valor !== "" && !opciones.some((o) => o.valor === valor);
  const actual = valor === "" ? (textoSinValor ? SIN_VALOR : "") : fueraDeLista ? OTRO : valor;
  if (fueraDeLista && valorVisible) lista.push({ valor: OTRO, etiqueta: valorVisible });

  if (soloLectura) {
    const texto = valor === "" ? (textoSinValor ?? "Sin valor") : (opciones.find((o) => o.valor === valor)?.etiqueta ?? valorVisible ?? valor);
    return <p className={cn("min-h-11 py-2 text-sm", valor === "" && "text-rel-muted", className)}>{texto}</p>;
  }

  async function elegir(nuevo: string) {
    if (nuevo === actual || nuevo === OTRO) return;
    setGuardando(true);
    setError(null);
    try {
      await alGuardar(nuevo === SIN_VALOR ? null : nuevo);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "No pudimos guardar el cambio.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className={className} aria-busy={guardando || undefined}>
      <Seleccion
        opciones={lista}
        valor={actual}
        alCambiar={(v) => { void elegir(v); }}
        placeholder={placeholder}
        buscable={buscable}
        textoBusqueda={textoBusqueda}
        registrarNuevo={registrarNuevo}
        deshabilitada={guardando}
        aria-label={etiqueta}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? idError : undefined}
      />
      {error ? <p id={idError} role="alert" className="mt-1 text-sm text-rel-danger">{error}</p> : null}
    </div>
  );
}
