// La carga masiva de issues: el asistente del kit más lo propio de Gestión
// (tipo para las filas que no lo traen y plantilla con los campos del espacio).

import { useEffect, useMemo, useState } from "react";

import { Label } from "@/components/ui/label";
import { AsistenteImportacion } from "@/shared/ui/AsistenteImportacion";
import { Desplegable } from "@/shared/ui/Desplegable";
import { analizarImportacionGestion, importarIssuesGestion, type AmbitoGestion } from "../api";
import { mensajeError } from "../errores";
import type { DefinicionGestion } from "../types";

export const COLUMNAS_PLANTILLA = [
  "Identificador", "Resumen", "Tipo de issue", "Descripción", "Prioridad", "Persona asignada", "Fecha de inicio",
  "Fecha de vencimiento", "Horas estimadas", "Horas contratadas", "Servicio prestado", "Cliente", "Correos del cliente",
  "Link de entrega", "Issue padre",
];

const conMensaje = <T,>(promesa: Promise<T>) => promesa.catch((e: unknown) => { throw new Error(mensajeError(e)); });

export function ImportarIssues({
  abierto, alCerrar, alImportar, espacioId, proyectoId, ambito, definicion,
}: {
  abierto: boolean;
  alCerrar: () => void;
  alImportar: () => void;
  espacioId: string;
  proyectoId: string;
  ambito: AmbitoGestion;
  definicion: DefinicionGestion;
}) {
  const tipos = useMemo(() => definicion.tipos.filter((t) => !t.archivado), [definicion]);
  const porDefecto = tipos.find((t) => !t.es_subtarea)?.codigo ?? "";
  const [tipo, setTipo] = useState(porDefecto);
  useEffect(() => { if (abierto) setTipo(porDefecto); }, [abierto, porDefecto]);

  const plantilla = useMemo(() => {
    const propios = definicion.campos.filter((c) => !c.archivado && c.tipo !== "evidencia").map((c) => c.etiqueta);
    const encabezados = [...COLUMNAS_PLANTILLA, ...propios];
    const ejemplo = encabezados.map(() => "");
    ejemplo[0] = "Ejemplo: actualizar matriz de peligros";
    ejemplo[3] = "Media";
    ejemplo[6] = "30/12/2026";
    return { nombre: "plantilla-issues.csv", filas: [encabezados, ejemplo] };
  }, [definicion]);

  return (
    <AsistenteImportacion
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Importar issues"
      plantilla={plantilla}
      alImportar={alImportar}
      analizar={(contenido) => conMensaje(analizarImportacionGestion(espacioId, proyectoId, contenido, ambito))}
      importar={(contenido, mapeo, simular) => conMensaje(importarIssuesGestion(
        espacioId, proyectoId, { contenido, mapeo, tipo_por_defecto: tipo, simular }, ambito,
      ))}
      opciones={
        <div className="space-y-2">
          <Label htmlFor="importacion-tipo">Tipo para las filas sin tipo</Label>
          <Desplegable id="importacion-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            {tipos.filter((t) => !t.es_subtarea).map((t) => <option key={t.codigo} value={t.codigo}>{t.nombre}</option>)}
          </Desplegable>
        </div>
      }
    />
  );
}
