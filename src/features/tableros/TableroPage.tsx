// Un tablero de cifras de la empresa: se ve, se cambia de año y quien puede lo personaliza.
//
// Es genérico: cada módulo lo monta con la clave de su tablero base. Las cifras las calcula
// el servidor; aquí solo se colocan.
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Move, SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  calcularTablero, guardarTablero, listarMetricas, obtenerPermisosTableros, obtenerTablero, restaurarTablero,
  type CifraCalculada, type FichaMetrica, type Tablero,
} from "@/services/tablerosService";
import { CuadroDeMando } from "@/shared/ui/cuadro/CuadroDeMando";
import { EditorCuadro } from "@/shared/ui/cuadro/EditorCuadro";
import { Desplegable } from "@/shared/ui/Desplegable";
import { ErrorDeCarga } from "@/shared/ui/ErrorDeCarga";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { PageHeader } from "@/shared/ui/PageHeader";

export default function TableroPage({
  clave,
  antetitulo,
  descripcion,
}: {
  clave: string;
  antetitulo: string;
  descripcion: string;
}) {
  const navegar = useNavigate();
  const hoy = new Date().getFullYear();
  const [anio, setAnio] = useState(hoy);
  const [tablero, setTablero] = useState<Tablero | null>(null);
  const [cifras, setCifras] = useState<CifraCalculada[] | null>(null);
  const [calculando, setCalculando] = useState(false);
  const [metricas, setMetricas] = useState<FichaMetrica[]>([]);
  const [puedeConfigurar, setPuedeConfigurar] = useState(false);
  const [editando, setEditando] = useState(false);
  const [ordenando, setOrdenando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    void obtenerPermisosTableros().then((p) => setPuedeConfigurar(p.configurar)).catch(() => undefined);
    void listarMetricas().then(setMetricas).catch(() => undefined);
  }, []);

  useEffect(() => {
    let vigente = true;
    setError("");
    setCalculando(true);
    obtenerTablero(clave)
      .then(async (t) => {
        const r = await calcularTablero(clave, anio);
        if (vigente) {
          setTablero(t);
          setCifras(r.widgets);
        }
      })
      .catch((e: Error) => vigente && setError(e.message))
      .finally(() => vigente && setCalculando(false));
    return () => {
      vigente = false;
    };
  }, [clave, anio, intento]);

  const recargar = useCallback(() => setIntento((n) => n + 1), []);

  // Reordenar se ve al instante y se guarda sin pedir más: si falla, vuelve al orden anterior.
  const reordenar = async (ids: string[]) => {
    if (!tablero || !cifras) return;
    const anteriorCifras = cifras;
    const anteriorTablero = tablero;
    const orden = (l: { id: string }[]) => [...l].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    setCifras(orden(cifras) as CifraCalculada[]);
    const nuevo = { ...tablero.definicion, widgets: orden(tablero.definicion.widgets) as typeof tablero.definicion.widgets };
    setTablero({ ...tablero, definicion: nuevo });
    setAviso("");
    try {
      setTablero(await guardarTablero(clave, tablero.nombre, nuevo));
    } catch (e) {
      setCifras(anteriorCifras);
      setTablero(anteriorTablero);
      setAviso(e instanceof Error ? e.message : "No se pudo guardar el orden.");
    }
  };
  const anios = [hoy, hoy - 1, hoy - 2];

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo={antetitulo}
        titulo={tablero?.nombre ?? "Tablero"}
        descripcion={descripcion}
        accion={
          puedeConfigurar && tablero ? (
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" aria-pressed={ordenando} onClick={() => setOrdenando((o) => !o)}>
                {ordenando ? <Check aria-hidden="true" /> : <Move aria-hidden="true" />}
                {ordenando ? "Listo" : "Reordenar"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setEditando(true)}>
                <SlidersHorizontal aria-hidden="true" />
                Personalizar
              </Button>
            </div>
          ) : undefined
        }
      />
      <div className="max-w-40">
        <Desplegable aria-label="Año" value={String(anio)} onChange={(e) => setAnio(Number(e.target.value))}>
          {anios.map((a) => <option key={a} value={a}>{a}</option>)}
        </Desplegable>
      </div>

      {ordenando ? (
        <p role="status" className="text-sm text-rel-muted">
          Arrastra cada cifra por su asa a donde la quieras. Con teclado: enfoca el asa, pulsa espacio, mueve con las flechas y suelta con espacio. Se guarda solo.
        </p>
      ) : null}
      {aviso ? <p role="alert" className="text-sm text-rel-danger">{aviso}</p> : null}

      {error ? (
        <ErrorDeCarga mensaje={error} reintentar={recargar} />
      ) : (
        <CuadroDeMando
          cifras={cifras}
          cargando={calculando}
          etiqueta="las cifras del tablero"
          alAbrir={(ruta) => navegar(ruta)}
          ordenable={ordenando && puedeConfigurar}
          alReordenar={(ids) => void reordenar(ids)}
          vacio={
            <EstadoVacio
              escena="sgsstIndicadores"
              titulo="Este tablero aún no tiene cifras"
              descripcion="Elige qué cifras quieres ver: cumplimiento, casos, exámenes y más."
              accion={puedeConfigurar ? (
                <Button type="button" variant="rel" onClick={() => setEditando(true)}>
                  <SlidersHorizontal aria-hidden="true" />
                  Agregar cifras
                </Button>
              ) : undefined}
            />
          }
        />
      )}

      {editando && tablero ? (
        <EditorCuadro
          definicion={tablero.definicion}
          metricas={metricas}
          personalizado={tablero.personalizado}
          alGuardar={async (d) => {
            await guardarTablero(clave, tablero.nombre, d);
            recargar();
          }}
          alRestaurar={async () => {
            await restaurarTablero(clave);
            recargar();
          }}
          alCerrar={() => setEditando(false)}
        />
      ) : null}
    </div>
  );
}
