# CSP del artefacto frontend

El build requiere `VITE_API_URL` HTTPS. `scripts/csp-build.mjs` lee la misma
configuración de producción que Vite, conserva las cabeceras de `public/_headers`
y escribe `dist/_headers` añadiendo únicamente el origen del API a `connect-src`.
No acepta credenciales, comodines, query, fragmento, espacios ni configuración
ausente. Las rutas del API se reducen a su origen. Una plantilla con otra
política de conexión o varias directivas falla antes de escribir el artefacto.

Ejemplo PowerShell para el destino actual:

```powershell
$env:VITE_API_URL='https://eva-360-production.up.railway.app'
npm run build
npx vitest run scripts/csp-build.test.ts
$env:RUN_CSP_BUILD='1'
npx playwright test e2e/csp-build.spec.ts --project=chromium
```

La prueba de navegador sirve el bundle construido con su cabecera CSP en un
origen sintético. Comprueba que React monta, que un fetch al API permitido llega
y que otro origen queda bloqueado antes de transmitir. No realiza peticiones al
backend productivo. Se ejecuta tras construir, con `RUN_CSP_BUILD=1`; los E2E
ordinarios de desarrollo no requieren un artefacto previo.

La prueba unitaria rechaza entradas inseguras y confirma que el resto de las
cabeceras permanece idéntico. Las contrapruebas retiran temporalmente la guarda
HTTPS y el origen permitido del artefacto; las pruebas deben fallar y los
archivos originales se restauran antes de publicar.

## Gate del destino real

`_headers` expresa un contrato de artefacto; su presencia no demuestra que el
hosting lo aplique. Antes de declarar listo el destino hay que verificar el
proveedor y la respuesta HTTPS real con Content-Security-Policy, incluidos
acceso al API, rechazos y ausencia de errores CSP. Si el proveedor no interpreta
este formato, debe aplicar la misma política por su mecanismo nativo.

El cliente existente convierte un API Railway en `/api` cuando se sirve desde
un host publicado. Su proxy same-origin y `/api/auth/me` deben verificarse
también en el destino. Este cambio conserva ese comportamiento.
