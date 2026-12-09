import { Casilla } from "@/shared/ui/Casilla";
import { Desplegable } from "@/shared/ui/Desplegable";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { CampoConfiguradoGestion } from "../types";

type Props = {
  campos: CampoConfiguradoGestion[];
  tipoCodigo: string;
  valores: Record<string, unknown>;
  alCambiar: (codigo: string, valor: unknown) => void;
};

export function camposRequeridosCompletos(
  campos: CampoConfiguradoGestion[], tipoCodigo: string, valores: Record<string, unknown>,
): boolean {
  return campos
    .filter((campo) => !campo.archivado)
    .every((campo) => {
      const asignacion = campo.asignaciones.find((item) => item.tipo === tipoCodigo);
      if (!asignacion?.requerido) return true;
      const valor = valores[campo.codigo];
      return valor === false || valor === 0 || (Array.isArray(valor) ? valor.length > 0 : typeof valor === "string" ? valor.trim().length > 0 : valor !== undefined && valor !== null);
    });
}

/** Renderiza el subconjunto de campos que el esquema del espacio asigna al tipo elegido. */
export function CamposIssueForm({ campos, tipoCodigo, valores, alCambiar }: Props) {
  const asignados = campos
    .filter((campo) => !campo.archivado)
    .flatMap((campo) => {
      const asignacion = campo.asignaciones.find((item) => item.tipo === tipoCodigo);
      return asignacion ? [{ ...campo, requerido: asignacion.requerido }] : [];
    });

  if (asignados.length === 0) return null;

  return (
    <fieldset className="space-y-4 rounded-rel-card border border-rel-border p-4">
      <legend className="px-1 font-rel-heading text-sm font-bold text-rel-dark">Datos adicionales</legend>
      {asignados.map((campo) => {
        const id = `gestion-campo-${campo.codigo}`;
        const valor = valores[campo.codigo];
        const actualizar = (nuevo: unknown) => alCambiar(campo.codigo, nuevo);
        const obligatorio = campo.requerido;

        if (campo.tipo === "booleano") {
          return <div key={campo.codigo} className="space-y-2">
            <Label htmlFor={id}>{campo.etiqueta}{obligatorio ? " *" : ""}</Label>
            <Desplegable id={id} value={valor === true ? "true" : valor === false ? "false" : ""}
              required={obligatorio} aria-required={obligatorio || undefined}
              onChange={(event) => actualizar(event.target.value === "" ? undefined : event.target.value === "true")}>
              <option value="">Seleccionar</option><option value="true">Sí</option><option value="false">No</option>
            </Desplegable>
          </div>;
        }

        if (campo.tipo === "seleccion") {
          return <div key={campo.codigo} className="space-y-2">
            <Label htmlFor={id}>{campo.etiqueta}{obligatorio ? " *" : ""}</Label>
            <Desplegable id={id} value={typeof valor === "string" ? valor : ""} required={obligatorio}
              onChange={(event) => actualizar(event.target.value || undefined)}>
              <option value="">Seleccionar</option>{(campo.opciones ?? []).map((opcion) => <option key={opcion} value={opcion}>{opcion}</option>)}
            </Desplegable>
          </div>;
        }

        if (campo.tipo === "seleccion_multiple") {
          const seleccionadas = Array.isArray(valor) ? valor.filter((item): item is string => typeof item === "string") : [];
          return <fieldset key={campo.codigo} aria-required={obligatorio || undefined} className="space-y-2">
            <legend className="text-sm font-semibold text-rel-dark">{campo.etiqueta}{obligatorio ? " *" : ""}</legend>
            <div className="grid gap-1 sm:grid-cols-2">{(campo.opciones ?? []).map((opcion) => <Casilla
              key={opcion} etiqueta={opcion} marcada={seleccionadas.includes(opcion)}
              alCambiar={(marcada) => actualizar(marcada ? [...seleccionadas, opcion] : seleccionadas.filter((actual) => actual !== opcion))}
              className="rounded-rel-control px-2 hover:bg-rel-surface-subtle"
            />)}</div>
            {obligatorio && seleccionadas.length === 0 ? <p className="text-xs text-rel-muted">Selecciona al menos una opción.</p> : null}
          </fieldset>;
        }

        if (campo.tipo === "texto_largo") {
          return <div key={campo.codigo} className="space-y-2">
            <Label htmlFor={id}>{campo.etiqueta}{obligatorio ? " *" : ""}</Label>
            <Textarea id={id} value={typeof valor === "string" ? valor : ""} required={obligatorio}
              onChange={(event) => actualizar(event.target.value)} />
          </div>;
        }

        const tipoInput = campo.tipo === "fecha" ? "date" : campo.tipo === "numero" ? "number" : "text";
        const entrada = campo.tipo === "evidencia" && typeof valor === "string" ? valor : typeof valor === "string" || typeof valor === "number" ? String(valor) : "";
        return <div key={campo.codigo} className="space-y-2">
          <Label htmlFor={id}>{campo.etiqueta}{obligatorio ? " *" : ""}</Label>
          <Input id={id} type={tipoInput} value={entrada} required={obligatorio}
            step={tipoInput === "number" ? "any" : undefined}
            inputMode={tipoInput === "number" ? "decimal" : undefined}
            placeholder={campo.tipo === "evidencia" ? "UUID de la evidencia" : undefined}
            onChange={(event) => {
              const valorCampo = event.target.value;
              actualizar(valorCampo === "" ? undefined : tipoInput === "number" ? Number(valorCampo) : valorCampo);
            }} />
          {campo.tipo === "evidencia" ? <p className="text-xs text-rel-muted">Pega el identificador de una evidencia ya registrada.</p> : null}
        </div>;
      })}
    </fieldset>
  );
}
