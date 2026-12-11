// Texto multilínea con límite visible y validación accesible. Reutiliza Campo
// y Textarea; cuenta caracteres Unicode, igual que la validación del servidor.
import type { ReactNode } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Campo } from "./Campo";

export function CampoTexto({ id, etiqueta, valor, alCambiar, maxCaracteres, ayuda, deshabilitado = false }: {
  id: string; etiqueta: ReactNode; valor: string; alCambiar: (valor: string) => void;
  maxCaracteres: number; ayuda?: ReactNode; deshabilitado?: boolean;
}) {
  const cantidad = Array.from(valor).length;
  return <Campo id={id} etiqueta={etiqueta}
    ayuda={<>{ayuda}<span className="mt-1 block tabular-nums">{cantidad} / {maxCaracteres} caracteres</span></>}
    error={cantidad > maxCaracteres ? `Usa hasta ${maxCaracteres} caracteres.` : undefined}>
    <Textarea id={id} value={valor} onChange={e => alCambiar(e.target.value)}
      disabled={deshabilitado} rows={5} maxLength={maxCaracteres * 2}
      className="min-h-36 resize-y text-base" />
  </Campo>;
}
