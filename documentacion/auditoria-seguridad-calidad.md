# Informe de Auditoría de Seguridad y Calidad — Fase 8

Este documento consolida la verificación de seguridad, calidad de código, casos límite y pruebas automatizadas del **Portal Inmobiliario Full Stack**.

---

## 1. Auditoría de seguridad

| #   | Control de seguridad                                             | Estado | Evidencia verificada                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --- | ---------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Rutas CRUD y de revisión exigen sesión y rol en servidor         | ✅     | Todos los Route Handlers de `/api/propiedades/**` y `/api/archivos/subir` invocan `exigirRol('AGENTE')`; todos los de `/api/revisiones/**` invocan `exigirRol('SUPERVISOR')`; `/api/autenticacion/sesion` invoca `exigirSesion()`. Adicionalmente, `src/middleware.ts` protege `/panel/**` con redirección sin sesión y `HTTP 403` ante rol incorrecto, y cada Server Component vuelve a validar sesión y rol contra PostgreSQL.                                                         |
| 2   | Validación Zod en todas las entradas (`body`, `params`, `query`) | ✅     | Esquemas centralizados en `src/validaciones/` (`autenticacion.ts`, `comunes.ts`, `propiedades.ts`, `revisiones.ts`, `tipo-cambio.ts`) aplicados en todos los Route Handlers y reutilizados en formularios del cliente. IDs validados con `esquemaIdUuid` y nombres de archivo con `esquemaNombreArchivoSeguro`.                                                                                                                                                                          |
| 3   | Sin inyección SQL                                                | ✅     | 100% de las consultas pasan por Prisma ORM parametrizado (`src/repositorios/`). Auditoría estática confirmó `0` usos de `$queryRaw`, `$executeRaw` o SQL concatenado.                                                                                                                                                                                                                                                                                                                    |
| 4   | Sin XSS                                                          | ✅     | Auditoría estática confirmó `0` usos de `dangerouslySetInnerHTML`, `eval` o `new Function`. Las URLs de imagen rechazan `javascript:` y `http://`; las subidas rechazan archivos SVG.                                                                                                                                                                                                                                                                                                    |
| 5   | Cookie segura, secreto fuerte y sin secretos en Git              | ✅     | Cookie `sesion_portal_inmobiliario` configurada con `HttpOnly`, `SameSite=Lax`, `Secure` en producción, `Path=/` y `Max-Age` controlado. `SECRETO_SESION` exigido con mínimo 32 caracteres por Zod (`src/configuracion/entorno.ts`). Búsqueda en `git log -p --all` confirmó `0` secretos o credenciales reales en el historial.                                                                                                                                                         |
| 6   | Subida de archivos segura                                        | ✅     | `src/servicios/servicio-almacenamiento.ts` valida _magic bytes_ reales (JPEG, PNG, WebP), rechaza archivos renombrados/SVG, limita tamaño máximo (5 MB), renombra con `randomUUID()` y bloquea _Path Traversal_ al servir por `/api/archivos/[nombre]` con `X-Content-Type-Options: nosniff`.                                                                                                                                                                                            |
| 7   | Cabeceras de seguridad y protección CSRF                         | ✅     | `next.config.ts` aplica `Content-Security-Policy` (incluyendo `connect-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Strict-Transport-Security` en producción y `poweredByHeader: false`. `src/middleware.ts` valida además cabecera `Origin` en mutaciones `/api/**` (HTTP `403` ante origen cruzado), reforzando `SameSite=Lax`. |
| 8   | Sin fuga de información en errores                               | ✅     | `src/librerias/respuesta-api.ts` traduce errores conocidos (`ErrorAplicacion`, `ZodError`) a mensajes controlados en español y captura cualquier excepción no prevista respondiendo `500 ERROR_INTERNO` genérico sin trazas al cliente. El login devuelve un mensaje genérico único y equilibra tiempos con hash bcrypt sintético.                                                                                                                                                       |
| 9   | Prevención de IDOR verificada                                    | ✅     | `exigirPropiedadPropiaDelAgente()` verifica `propiedad.agenteId === sesion.id` antes de cualquier `GET`, `PUT`, `DELETE` o `enviar-revision`, devolviendo `403` en API y redirigiendo a `/acceso-denegado` en interfaz. Probado en vivo entre Carlos y Lucía.                                                                                                                                                                                                                            |

---

## 2. Auditoría de calidad y limpieza

- **Cero `any`, cero código muerto y cero `console.log`:** confirmado con ESLint (`@typescript-eslint/no-explicit-any: error`, `no-console: warn`), `tsc --noEmit` (`strict: true`) y `grep` en `src/` y `prisma/`.
- **Eliminación de código duplicado:**
  - Se extrajo `obtenerPrimerParametroUrl` (`src/librerias/parametros-url.ts`), eliminando 3 copias idénticas en páginas del portal y paneles.
  - Se extrajo `obtenerVistaPreviaTipoCambioServidor` (`src/servicios/servicio-tipo-cambio.ts`) y `VistaPreviaTipoCambioDto` (`src/tipos/dominio.ts`), eliminando la duplicación entre `/panel/agente/nueva` y `/panel/agente/[id]/editar`.
- **Consistencia en español:** rutas, tablas, columnas, enums, validaciones, servicios, componentes, mensajes de error y pruebas 100% en español.

---

## 3. Pruebas automatizadas (`pnpm pruebas`)

Suite implementada con **Vitest** (`vitest.config.ts`):

- `pruebas/maquina-estados.test.ts` — todas las 16 combinaciones de transición de estados y reglas de edición/eliminación.
- `pruebas/servicio-tipo-cambio.test.ts` — cálculo `Decimal` con redondeo mitad arriba, consumo simulado de `apibcb.cucu.bo` con Zod, reintento transitorio, respaldo automático en BD y error `503` sin respaldo.
- `pruebas/validaciones.test.ts` — esquemas Zod de ingreso, propiedades (casos límite: precio 0/negativo, 3 decimales, título vacío, URL `javascript:`/`http://`), observaciones obligatorias al devolver, UUID, Path Traversal y entorno.
- `pruebas/autorizacion-y-seguridad.test.ts` — firma/verificación/manipulación de JWT, `exigirSesion`/`exigirRol` (401/403/usuario inactivo), _magic bytes_ de imágenes y límite de intentos de login (`429`).

Ejecución:

```bash
pnpm pruebas
```

---

## 4. Verificación HTTP en vivo (casos límite y cabeceras)

Probado contra el servidor de producción (`pnpm start`):

- **Cabeceras de seguridad:** `Content-Security-Policy` (con `connect-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Strict-Transport-Security` y ausencia de `X-Powered-By`.
- **Protección CSRF (`Origin` cruzado):** `POST /api/autenticacion/ingresar` con `Origin: https://sitio-malicioso.ejemplo` respondió `HTTP 403` (`ORIGEN_NO_PERMITIDO`).
- **Cookie manipulada/expirada:** `GET /api/propiedades` con token inválido respondió `HTTP 401` (`NO_AUTENTICADO`).
- **Propiedad inexistente y UUID mal formado:** `GET /api/propiedades/publicas/<uuid-inexistente>` respondió `HTTP 404`; `GET /api/propiedades/publicas/id-invalido` respondió `HTTP 400`.
- **Datos límite en creación:** `POST /api/propiedades` con título vacío, precio negativo (`-50`) y categoría inválida respondió `HTTP 400` con errores detallados por campo en español.
