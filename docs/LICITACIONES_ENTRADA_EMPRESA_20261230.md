# Entrada a Licitaciones por empresa activa

Base frontend: a603af48681e92afc6445dee2f6569cc6e2a03cb.

VERIFICADO en producción: gerencia con REL seleccionada veía Oportunidades,
pero la guarda global de App rechazaba su permiso empresarial y redirigía a
la raíz. La raíz volvía al destino efectivo, produciendo el bucle de carga.
Introducción de la guarda: `git log -S licitaciones.opportunities.view` en
App señala baf525b. No es un fallo de otorgamiento del rol empresarial.

Se conserva la sesión obligatoria. El layout admite únicamente el destino
efectivo que devuelve el servidor para la empresa activa. Usa proveedor,
selector, aviso de contexto y remontaje existentes; bloquea contenido durante
carga, cambio, error, revocación y desfase. Un error inicial se recupera
remontando exclusivamente su proveedor, sin modificar el proveedor compartido.
La API sigue verificando contrato, bandera y permisos por operación.
No hay permisos, migraciones, variables, backend ni datos nuevos.

Estas reglas implementan las invariantes de integración por empresa que la
persona aprobó expresamente: contexto validado, permisos propios de Licitaciones,
rechazo de acceso revocado y pestaña desfasada, sin conceder SUPER_ADMIN.

VERIFICADO: 25 pruebas focalizadas (8 archivos), incluidas ruta App real sin
permisos globales y recuperación con proveedor real; build tsc/Vite/CSP correcto
con URL pública HTTPS del API. El primer build sin variable pública falló en
CSP; no se relajó la exigencia y se repitió con configuración explícita.
Revisión independiente sin P0/P1; P2 de recuperación corregido.
No se ejecutó una suite global nueva. No se alteran los pisos de cobertura.

Reversión: volver al frontend a603af4, sin cambios de esquema; esa versión
restaura también el defecto de entrada. Verificar la navegación autenticada
tras publicar Pages; un HTTP 200 del HTML no basta para certificarla.

Minería (entrega separada): corrida local 20261230T221041-a1fe30ff, 525/525
registros en páginas de 500 y 25, sin duplicados, cero oportunidades aptas.
Fuente SECOP II con última actualización 2026-12-23: estado DEGRADADA, no
equivale a ausencia de oportunidades actuales. `--day` es umbral de recepción
de ofertas, no fecha de publicación: incluye publicaciones anteriores abiertas.
No se activaron agenda, IA ni publicación por esta corrección de interfaz.
