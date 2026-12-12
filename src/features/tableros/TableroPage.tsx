// Un tablero de cifras de la empresa: se ve, se cambia de año y quien puede lo personaliza.
//
// Es genérico: cada módulo lo monta con la clave de su tablero base. Las cifras las calcula
// el servidor; aquí solo se colocan.
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";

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
  const anios = [hoy, hoy - 1, hoy - 2];

  return (
    <div className="space-y-5">
      <PageHeader
        antetitulo={antetitulo}
        titulo={tablero?.nombre ?? "Tablero"}
        descripcion={descripcion}
        accion={
          puedeConfigurar && tablero ? (
            <Button type="button" variant="outline" onClick={() => setEditando(true)}>
              <SlidersHorizontal aria-hidden="true" />
              Personalizar
            </Button>
          ) : undefined
        }
      />
      <div className="max-w-40">
        <Desplegable aria-label="Año" value={String(anio)} onChange={(e) => setAnio(Number(e.target.value))}>
          {anios.map((a) => <option key={a} value={a}>{a}</option>)}
        </Desplegable>
      </div>

      {error ? (
        <ErrorDeCarga mensaje={error} reintentar={recargar} />
      ) : (
        <CuadroDeMando
          cifras={cifras}
          cargando={calculando}
          etiqueta="las cifras del tablero"
          alAbrir={(ruta) => navegar(ruta)}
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
