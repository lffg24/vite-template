---
name: abril360-reportes-dashboards
description: Estándar de reportes, dashboards y analítica de ABRIL-360 (Abril360). Usar SIEMPRE antes de crear o modificar un reporte, tablero, dashboard, pantalla de resultados, indicadores/KPI, gráficas, comparativos o exportaciones; y al revisar ese trabajo cuando lo hizo otro agente. Fija reutilizar antes de construir, las reglas de datos, el orden de lectura, qué gráfica usar, los estados obligatorios y cómo verificar.
---

# ABRIL-360 · Reportes y dashboards

Referencia implementada: **Resultados CX** (`/cx/resultados`):
`frontend/src/pages/cx/ResultadosCxPage.tsx`,
`frontend/src/features/cx/resultados/` y `backend/hseq/cx/resultados.py`.

## 0. Reutilizar antes de construir

1. Lee `frontend/docs/GUIA_UI_KIT.md` y abre `/ui-kit` (sección «Reportes y
   tableros»).
2. Busca en `src/shared/ui/` y `src/shared/ui/reporte/`.
3. Si la pieza existe, se usa. Si casi sirve, se extiende con una propiedad
   opt-in que no cambie a quien ya la usa. Si no existe, se crea genérica en
   `shared/ui`, con cabecera, prueba, entrada en `/ui-kit` y fila en la guía
   **en el mismo cambio**.
4. En tu informe di qué reutilizaste, qué extendiste y qué creaste.

`nucleo.test.ts` («el kit se mantiene al día») falla si una pieza nueva no está
en el catálogo ni en la guía, no tiene cabecera, o si una pantalla dibuja su
propia gráfica. No subas las listas de deuda para que pase.

## 1. Reglas de datos (enumerarlas antes del código)

Antes de implementar, escribe los invariantes con su contraprueba
(`abril360-invariantes-antes-de-codigo`).

- Las cifras salen del servidor y del motor de medición existente. El navegador
  no recalcula indicadores ni **promedia promedios**.
- **Un indicador gobierna** tarjeta, tendencia, comparativos y brechas. Nunca
  «el primero disponible» por fila o por mes.
- Toda cifra lleva muestra (n) y periodo. Sin dato es `null` y se dice; nunca 0.
- Bajo el mínimo de muestra no se publica el valor; sí se muestra n.
- Una distribución debe sumar n. Pruébalo.
- Comparación temporal: periodo anterior de igual duración y mismos filtros,
  solo con inicio y fin y con muestra en ambos.
- Asociación no es causa. Sin umbrales, metas, significancia ni estadísticas
  nuevas que nadie aprobó.
- Los selectores no se vacían con el filtro aplicado.
- Datos personales: no se proyectan; como mucho se cuenta que existen.
- Autorización en el servidor; consulta con techo explícito que falla en vez de
  truncar (`abril360-cost-guardrails`).
- Prueba el contrato con **cada** tipo de indicador, no solo con el que tenga
  datos de QA.

## 2. Orden de lectura

1. Encabezado compacto; «Método» en un panel lateral, no como bloque al final.
2. `BarraFiltros`: máximo tres filtros a la vista, el resto en «Más filtros»;
   `FiltrosActivos` con fichas que se quitan. Estado en la URL.
3. Máximo **cuatro** `IndicadorKpi`: valor, n, periodo y variación con la
   referencia nombrada.
4. Tendencia (7 de 12 columnas) y composición (5 de 12).
5. Máximo **tres** `HallazgoClave`, deterministas, con evidencia y un clic hasta
   comprobarla.
6. Vistas hermanas con `Pestanas`: Resumen · detalle · Comparativos · Datos.
7. Las tablas van en la vista de datos o plegadas en `DatosDeGrafica`.

Usa la jerarquía por tamaño: no una rejilla de tarjetas iguales.

## 3. Qué gráfica

| Pregunta | Pieza |
|---|---|
| ¿Cómo va en el tiempo? | `LineaTemporal` (escala fija, huecos sin muestra) |
| ¿De qué está hecho? | `ComposicionBarra` (no dona) |
| ¿Cómo se reparten? | `Histograma` |
| ¿Quién está peor? | `BarrasClasificadas`, de menor a mayor |
| ¿Qué separa a los grupos? | `Mancuerna` |
| ¿La cifra exacta? | `TablaDatos` con `pieSoloSiExcede` |

No se añade una librería de gráficas sin aprobación. Cifras con
`formatearCifra` (es-CO). CSV con `descargarCsv`, que neutraliza fórmulas;
exporta solo lo que la pantalla ya muestra y avisa que no deja bitácora en el
servidor.

## 4. Estados obligatorios

Cargando (esqueleto) · actualizando (se atenúa) · sin datos (`EstadoVacio`) ·
sin resultados por filtro (`SinResultados` con «Quitar los filtros») · muestra
insuficiente · indicador no disponible · sin permiso (403, sin cifras ni
reintento) · error con reintento. **Nunca cifras de un filtro anterior junto a
los filtros nuevos.**

## 5. Accesibilidad y responsive

- El significado no depende solo del color: texto, forma o posición.
- Toda gráfica tiene nombre y sus valores en texto o tabla equivalente.
- Teclado completo, foco visible, objetivos de 44 px, `motion-reduce:`.
- Mirar en 390, 768, 1024 y 1440 px y medir
  `document.documentElement.scrollWidth`: no supera el ancho.

## 6. Verificación

```powershell
python -m pytest -c backend/pytest.ini --rootdir=. backend/tests/<reporte> --no-cov
```

```powershell
npx tsc --noEmit -p .
```

```powershell
npx vitest run
```

```powershell
npm run build
```

Además: recorrer la pantalla con datos de QA y cuadrar las cifras de control a
mano. Una prueba en verde no demuestra que una gráfica se vea: el histograma de
CX estuvo en cero con las pruebas pasando.

## 7. Límites

No se toca Psicosocial. No se cambian fórmulas, baremos ni instrumentos para que
una pantalla cuadre. Sin push, PR ni despliegue sin autorización explícita. Lo
que el modelo de datos no soporta (comentarios, casos, IA) se declara fuera; no
se simula.
