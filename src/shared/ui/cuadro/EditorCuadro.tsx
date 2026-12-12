// src/shared/ui/cuadro/EditorCuadro.tsx
//
// El panel con el que se arma un cuadro de mando: qué cifras, de qué tipo, cuánto ancho,
// con qué meta y en qué orden.
//
// ## Por qué existe
//
// Cada empresa mira cosas distintas. En vez de un tablero fijo, quien configura elige entre
// las cifras que el servidor ofrece (el catálogo de métricas) y el servidor valida el
// resultado. Aquí no se escribe ninguna consulta: solo se eligen claves del catálogo.
//
// ## Qué hace y qué no
//
// - Ofrece solo las cifras compatibles con el tipo elegido (una tendencia pide serie).
// - Reordena con botones «Subir» y «Bajar»: funciona con teclado y no depende de arrastrar.
// - Valida lo básico antes de enviar (meta numérica); lo demás lo rechaza el servidor.
// - Entrega la definición completa; no guarda por sí misma.
//
// ## Accesibilidad
//
// Cada cifra es un grupo con nombre; los botones de orden y de quitar nombran la cifra sobre
// la que actúan.

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DefinicionCifra, DefinicionTablero, FichaMetrica, TipoCifra } from "@/services/tablerosService";
import { Caja } from "@/shared/ui/Caja";
import { Campo } from "@/shared/ui/Campo";
import { Desplegable } from "@/shared/ui/Desplegable";
import { EstadoVacio } from "@/shared/ui/EstadoVacio";
import { PanelEdicion } from "@/shared/ui/PanelEdicion";

const TIPOS: Record<TipoCifra, { texto: string; forma: "valor" | "serie" | "desglose"; ancho: number }> = {
  kpi: { texto: "Una cifra", forma: "valor", ancho: 1 },
  tendencia: { texto: "Evolución por mes", forma: "serie", ancho: 2 },
  composicion: { texto: "Partes de un total", forma: "desglose", ancho: 2 },
  ranking: { texto: "Comparación ordenada", forma: "desglose", ancho: 2 },
};
const ANCHOS = [
  { valor: 1, texto: "Un cuarto" }, { valor: 2, texto: "La mitad" }, { valor: 3, texto: "Tres cuartos" }, { valor: 4, texto: "Todo el ancho" },
];

const nuevoId = () => `w${Math.random().toString(36).slice(2, 8)}`;

export function EditorCuadro({
  definicion,
  metricas,
  personalizado,
  alGuardar,
  alRestaurar,
  alCerrar,
}: {
  definicion: DefinicionTablero;
  metricas: FichaMetrica[];
  personalizado: boolean;
  alGuardar: (definicion: DefinicionTablero) => Promise<unknown>;
  /** Vuelve al cuadro base. Solo se ofrece si la empresa ya lo personalizó. */
  alRestaurar?: () => Promise<unknown>;
  alCerrar: () => void;
}) {
  const [cifras, setCifras] = useState<DefinicionCifra[]>(definicion.widgets);
  const [meta, setMeta] = useState<Record<string, string>>(
    Object.fromEntries(definicion.widgets.filter((w) => w.meta).map((w) => [w.id, String(w.meta!.valor)])),
  );

  const compatibles = (tipo: TipoCifra) => metricas.filter((m) => m.formas.includes(TIPOS[tipo].forma));
  const poner = (id: string, cambio: Partial<DefinicionCifra>) => setCifras((l) => l.map((w) => (w.id === id ? { ...w, ...cambio } : w)));
  const mover = (i: number, d: -1 | 1) =>
    setCifras((l) => {
      const copia = [...l];
      [copia[i], copia[i + d]] = [copia[i + d], copia[i]];
      return copia;
    });
  const agregar = () => {
    const m = compatibles("kpi")[0];
    if (m) setCifras((l) => [...l, { id: nuevoId(), tipo: "kpi", metrica: m.clave, titulo: null, ancho: 1, meta: null }]);
  };
  const cambiarTipo = (w: DefinicionCifra, tipo: TipoCifra) => {
    const sirve = compatibles(tipo).some((m) => m.clave === w.metrica);
    poner(w.id, { tipo, ancho: TIPOS[tipo].ancho, meta: tipo === "kpi" ? w.meta : null, ...(sirve ? {} : { metrica: compatibles(tipo)[0]?.clave ?? w.metrica }) });
  };
  const metaInvalida = (w: DefinicionCifra) => {
    const t = meta[w.id];
    return w.tipo === "kpi" && t !== undefined && t !== "" && !(Number.isFinite(Number(t)) && Number(t) >= 0 && Number(t) <= 1_000_000);
  };
  const malas = cifras.filter(metaInvalida);
  const final = (): DefinicionTablero => ({
    version: definicion.version,
    widgets: cifras.map((w) => {
      const t = meta[w.id];
      const conMeta = w.tipo === "kpi" && t !== undefined && t !== "" && w.meta;
      return { ...w, titulo: w.titulo?.trim() || null, meta: conMeta ? { valor: Number(t), sentido: w.meta!.sentido } : null };
    }),
  });

  return (
    <PanelEdicion
      abierto
      ancho="amplio"
      titulo="Personalizar el tablero"
      descripcion="Elige qué cifras mostrar, en qué orden y con qué meta. Solo aparecen las cifras a las que tienes acceso."
      textoGuardar="Guardar tablero"
      alCerrar={alCerrar}
      completo={malas.length === 0}
      faltan={malas.map(() => "Meta (un número válido)")}
      alGuardar={() => alGuardar(final())}
      alGuardado={alCerrar}
    >
      <div className="space-y-4">
        {cifras.length === 0 ? (
          <EstadoVacio escena="sgsstIndicadores" titulo="El tablero no tiene cifras" descripcion="Agrega la primera y elige cómo se ve." />
        ) : (
          <ol className="space-y-3">
            {cifras.map((w, i) => {
              const opciones = compatibles(w.tipo);
              const grupos = [...new Set(opciones.map((m) => m.grupo))];
              const actual = metricas.find((m) => m.clave === w.metrica);
              const nombre = w.titulo || actual?.nombre || w.metrica;
              return (
                <li key={w.id}>
                  <Caja papel="caja" aire="normal">
                    <div role="group" aria-label={`Cifra ${i + 1}: ${nombre}`} className="space-y-3">
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <Campo id={`ct-tipo-${w.id}`} etiqueta="Cómo se ve">
                          <Desplegable id={`ct-tipo-${w.id}`} value={w.tipo} onChange={(e) => cambiarTipo(w, e.target.value as TipoCifra)}>
                            {(Object.keys(TIPOS) as TipoCifra[]).map((t) => <option key={t} value={t}>{TIPOS[t].texto}</option>)}
                          </Desplegable>
                        </Campo>
                        <div className="sm:col-span-1 xl:col-span-2">
                          <Campo id={`ct-metrica-${w.id}`} etiqueta="Qué cifra" ayuda={actual?.descripcion}>
                            <Desplegable id={`ct-metrica-${w.id}`} value={w.metrica} onChange={(e) => poner(w.id, { metrica: e.target.value })}>
                              {!actual || !opciones.some((m) => m.clave === w.metrica) ? <option value={w.metrica}>{w.metrica} (sin acceso)</option> : null}
                              {grupos.map((g) => (
                                <optgroup key={g} label={g}>
                                  {opciones.filter((m) => m.grupo === g).map((m) => <option key={m.clave} value={m.clave}>{m.nombre}</option>)}
                                </optgroup>
                              ))}
                            </Desplegable>
                          </Campo>
                        </div>
                        <Campo id={`ct-ancho-${w.id}`} etiqueta="Ancho">
                          <Desplegable id={`ct-ancho-${w.id}`} value={String(w.ancho)} onChange={(e) => poner(w.id, { ancho: Number(e.target.value) })}>
                            {ANCHOS.map((a) => <option key={a.valor} value={a.valor}>{a.texto}</option>)}
                          </Desplegable>
                        </Campo>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <div className="xl:col-span-2">
                          <Campo id={`ct-titulo-${w.id}`} etiqueta="Título propio" ayuda="Opcional. Si lo dejas vacío se usa el nombre de la cifra.">
                            <Input id={`ct-titulo-${w.id}`} value={w.titulo ?? ""} maxLength={80} onChange={(e) => poner(w.id, { titulo: e.target.value })} />
                          </Campo>
                        </div>
                        {w.tipo === "kpi" ? (
                          <>
                            <Campo id={`ct-meta-${w.id}`} etiqueta="Meta" ayuda="Opcional." error={metaInvalida(w) ? "Escribe un número." : undefined}>
                              <Input
                                id={`ct-meta-${w.id}`} type="number" inputMode="decimal" min={0} value={meta[w.id] ?? ""}
                                onChange={(e) => {
                                  setMeta((m) => ({ ...m, [w.id]: e.target.value }));
                                  if (e.target.value !== "" && !w.meta) poner(w.id, { meta: { valor: 0, sentido: actual?.sentido === "menos_es_mejor" ? "maximo" : "minimo" } });
                                }}
                              />
                            </Campo>
                            <Campo id={`ct-sentido-${w.id}`} etiqueta="Se alcanza">
                              <Desplegable
                                id={`ct-sentido-${w.id}`} value={w.meta?.sentido ?? (actual?.sentido === "menos_es_mejor" ? "maximo" : "minimo")}
                                onChange={(e) => poner(w.id, { meta: { valor: w.meta?.valor ?? 0, sentido: e.target.value as "minimo" | "maximo" } })}
                              >
                                <option value="minimo">Por encima de la meta</option>
                                <option value="maximo">Por debajo de la meta</option>
                              </Desplegable>
                            </Campo>
                          </>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" disabled={i === 0} aria-label={`Subir ${nombre}`} onClick={() => mover(i, -1)}>
                          <ArrowUp aria-hidden="true" />
                          Subir
                        </Button>
                        <Button type="button" variant="outline" disabled={i === cifras.length - 1} aria-label={`Bajar ${nombre}`} onClick={() => mover(i, 1)}>
                          <ArrowDown aria-hidden="true" />
                          Bajar
                        </Button>
                        <Button type="button" variant="outline" aria-label={`Quitar ${nombre}`} onClick={() => setCifras((l) => l.filter((x) => x.id !== w.id))}>
                          <Trash2 aria-hidden="true" />
                          Quitar
                        </Button>
                      </div>
                    </div>
                  </Caja>
                </li>
              );
            })}
          </ol>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={cifras.length >= 24 || compatibles("kpi").length === 0} onClick={agregar}>
            <Plus aria-hidden="true" />
            Agregar cifra
          </Button>
          {personalizado && alRestaurar ? (
            <Button type="button" variant="outline" onClick={() => void alRestaurar().then(alCerrar)}>
              Volver al tablero base
            </Button>
          ) : null}
        </div>
      </div>
    </PanelEdicion>
  );
}
