import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  // Los worktrees pueden compartir node_modules para ahorrar recursos. La
  // caché de optimización debe pertenecer al checkout: compartirla producía
  // 504 Outdated Optimize Dep y páginas vacías mientras se ejecutaban pruebas.
  cacheDir: ".cache/vite",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: { outDir: "dist" },
  server: {
    host: "0.0.0.0",
    fs: { strict: false },
    // El puerto de la suite E2E llega por ENTORNO, no por la línea de comandos.
    //
    // En Windows npm ejecuta los scripts a través de un shim de `cmd.exe`, y el
    // paso de flags con `npm run dev -- --port N` se pierde: llegan a npm y no a
    // vite, así que el servidor arranca en el puerto por defecto y Playwright
    // espera en otro hasta agotar el tiempo. Una variable de entorno sí llega.
    port: process.env.E2E_PORT ? Number(process.env.E2E_PORT) : undefined,
  },
  test: {
    environment: "jsdom",
    // Las pruebas del perímetro usan node:test; test:coverage las ejecuta con
    // Node antes de Vitest. No deben empaquetarse como pruebas de navegador.
    exclude: ["node_modules/**", "dist/**", "e2e/**", "functions-tests/**"],
    setupFiles: "./src/test/setup.ts",
    globals: true,
    // Los 5 s por defecto no dan con la suite entera en marcha. Es arranque, no
    // espera: los mismos archivos pasan en 1-2 s por separado y se caen en
    // 5 000 ms exactos cuando compiten por la maquina —ya le paso a tres
    // distintos, ninguno relacionado con el otro—. Un rojo asi no dice nada del
    // codigo y ensena a volver a lanzar la suite hasta que pase, que es la peor
    // costumbre que puede coger un equipo.
    testTimeout: 20_000,
    // Un equipo con muchos nucleos hace que Vitest intente levantar decenas de
    // procesos jsdom a la vez. En Windows varios workers agotaban el tiempo de
    // arranque antes de ejecutar una sola asercion; limitar la concurrencia
    // mantiene el mismo conjunto de pruebas y tambien reduce variabilidad en CI.
    maxWorkers: 4,
    // Cobertura. Se mide TODO `src` (también lo que ninguna prueba toca: si no, la cifra
    // sale inflada), sin las maquetas ni el catálogo interno, que no usa ningún cliente.
    // Los umbrales son el piso de hoy: solo se suben, nunca se bajan para pasar.
    coverage: {
      provider: "v8" as const,
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/test/**", "src/pages/maquetas/**", "src/pages/dev/**"],
      reporter: ["text-summary", "json-summary"],
      thresholds: { lines: 60, statements: 56, branches: 47, functions: 48 },
    },
  },
});
