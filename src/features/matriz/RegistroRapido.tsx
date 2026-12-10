// Alta rápida de lo que una fila de la matriz señala y vive en Estructura:
// centro de trabajo, proceso, área y cargo.
//
// Existe para no mandar a nadie a otra pantalla en medio de un registro. Pide
// solo lo indispensable (nombre y, donde el servidor lo exige, el tipo); el
// código lo propone el sistema. Lo demás se completa luego en Estructura.
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { guardarCentro, guardarMaestra, guardarProceso, listarValores, type ValorCatalogo } from "@/services/estructuraService";
import { Aviso } from "@/shared/ui/Aviso";
import { Campo } from "@/shared/ui/Campo";
import { Desplegable } from "@/shared/ui/Desplegable";
import { DialogoCasa } from "@/shared/ui/DialogoCasa";

export type TipoRegistro = "centro" | "proceso" | "area" | "cargo";

const TITULO: Record<TipoRegistro, string> = {
  centro: "Centro de trabajo",
  proceso: "Proceso",
  area: "Área",
  cargo: "Cargo",
};

/** Un código corto y legible a partir del nombre; el sufijo lo vuelve único en la práctica. */
export const codigoDe = (nombre: string) => {
  const base = nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || "NUEVO";
  return `${base}${Math.floor(100 + Math.random() * 900)}`;
};

const vigentes = (valores: ValorCatalogo[]) => valores.filter((v) => v.vigente);

export function RegistroRapido({
  tipo,
  nombreInicial,
  alCerrar,
  alCreado,
}: {
  tipo: TipoRegistro;
  nombreInicial: string;
  alCerrar: () => void;
  /** El id y el nombre con que quedó guardado. */
  alCreado: (id: string | number, nombre: string) => void | Promise<unknown>;
}) {
  const [nombre, setNombre] = useState(nombreInicial);
  const [tipos, setTipos] = useState<ValorCatalogo[]>([]);
  const [clases, setClases] = useState<ValorCatalogo[]>([]);
  const [tipoId, setTipoId] = useState("");
  const [claseId, setClaseId] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const catalogoTipo = tipo === "centro" ? "tipo_centro_trabajo" : tipo === "proceso" ? "tipo_proceso" : null;

  useEffect(() => {
    if (!catalogoTipo) return;
    listarValores(catalogoTipo).then((v) => {
      setTipos(v);
      setTipoId(vigentes(v)[0]?.id ?? "");
    }, (e: Error) => setError(e.message));
    if (tipo === "centro") {
      listarValores("clase_riesgo").then((v) => {
        setClases(v);
        setClaseId(vigentes(v)[0]?.id ?? "");
      }, (e: Error) => setError(e.message));
    }
  }, [tipo, catalogoTipo]);

  const completo = Boolean(nombre.trim() && (!catalogoTipo || tipoId) && (tipo !== "centro" || claseId));

  const registrar = async () => {
    if (!completo || guardando) return;
    setGuardando(true);
    setError("");
    const n = nombre.trim();
    try {
      let creado: { id: string | number; nombre: string };
      if (tipo === "centro") {
        creado = await guardarCentro(null, { codigo: codigoDe(n), nombre: n, tipo_valor_id: tipoId, clase_riesgo_valor_id: claseId, municipio_id: null, direccion: null });
      } else if (tipo === "proceso") {
        creado = await guardarProceso(null, { codigo: codigoDe(n), nombre: n, tipo_valor_id: tipoId, padre_id: null });
      } else {
        creado = await guardarMaestra(tipo === "area" ? "areas" : "cargos", null, { nombre: n, detalle: null });
      }
      await alCreado(creado.id, creado.nombre);
      alCerrar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <DialogoCasa
      abierto
      alCerrar={() => !guardando && alCerrar()}
      antetitulo="Registrar nuevo"
      titulo={TITULO[tipo]}
      descripcion="Queda registrado en Estructura. Allí podrás completar sus demás datos."
      ancho="sm"
      acciones={
        <>
          <Button type="button" variant="relGhost" disabled={guardando} onClick={alCerrar}>Cancelar</Button>
          <Button type="button" variant="rel" disabled={!completo || guardando} onClick={() => void registrar()}>
            {guardando ? "Registrando…" : "Registrar y elegir"}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {error ? <Aviso titulo="No se registró">{error}</Aviso> : null}
        <Campo id="registro-nombre" etiqueta="Nombre" obligatorio>
          <Input id="registro-nombre" autoFocus maxLength={160} value={nombre} onChange={(e) => setNombre(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void registrar(); } }} />
        </Campo>
        {catalogoTipo ? (
          <Campo id="registro-tipo" etiqueta={tipo === "centro" ? "Tipo de centro" : "Tipo de proceso"} obligatorio>
            <Desplegable id="registro-tipo" value={tipoId} onChange={(e) => setTipoId(e.target.value)}>
              {vigentes(tipos).map((v) => <option key={v.id} value={v.id}>{v.etiqueta}</option>)}
            </Desplegable>
          </Campo>
        ) : null}
        {tipo === "centro" ? (
          <Campo id="registro-clase" etiqueta="Clase de riesgo" obligatorio ayuda="Es la clase de riesgo de la ARL para este centro.">
            <Desplegable id="registro-clase" value={claseId} onChange={(e) => setClaseId(e.target.value)}>
              {vigentes(clases).map((v) => <option key={v.id} value={v.id}>{v.etiqueta}</option>)}
            </Desplegable>
          </Campo>
        ) : null}
      </div>
    </DialogoCasa>
  );
}
