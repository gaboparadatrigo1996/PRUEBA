# Guía de Defensa Técnica — Portal Inmobiliario InmoAndes Bolivia

Resumen ejecutivo de preguntas frecuentes de un tribunal técnico y respuestas concisas respaldadas directamente por el código fuente del proyecto.

---

## 1. Arquitectura y decisiones técnicas

### ¿Por qué eligieron Next.js App Router con Route Handlers en lugar de un backend separado o Supabase?

- Unifica frontend SSR/RSC y API REST en un solo proyecto TypeScript estricto (`strict: true`), compartiendo esquemas **Zod**, tipos de dominio y utilidades de formato sin duplicación.
- Mantiene separación estricta en 3 capas (`src/app/api` → `src/servicios` → `src/repositorios`) con acceso directo a PostgreSQL mediante **Prisma ORM**, lo que permite controlar con precisión la máquina de estados, el aislamiento anti-IDOR, transacciones atómicas y el consumo exclusivo desde servidor de la API del BCB.

### ¿Por qué Prisma ORM y por qué `DECIMAL` en lugar de `FLOAT` para precios?

- Prisma ofrece esquema declarativo mapeado a `snake_case` en español (`@map`/`@@map`), migraciones SQL versionadas (`prisma migrate deploy`) y tipado estricto generado.
- Los importes financieros (`precio_usd DECIMAL(14,2)`, `tipo_cambio_aplicado DECIMAL(10,4)`, `precio_bob DECIMAL(16,2)`) usan `Prisma.Decimal` con redondeo mitad arriba (`ROUND_HALF_UP`) para evitar errores binarios de coma flotante propios de `Float`/`Number`.

---

## 2. Autenticación, sesiones y seguridad

### ¿Cómo se protege el CRUD y cómo se evita que un agente acceda a propiedades de otro (IDOR) o al panel del supervisor?

- **Defensa en profundidad en dos niveles:**
  1. `src/middleware.ts` intercepta `/panel/**`: redirige a `/ingresar` sin sesión y devuelve **HTTP 403** (`/acceso-denegado`) si el rol del JWT no corresponde al panel solicitado.
  2. Cada Route Handler y Server Component ejecuta `exigirRol('AGENTE')` o `exigirRol('SUPERVISOR')` (`src/librerias/sesion.ts`), que **revalida en PostgreSQL** que el usuario sigue existiendo, está `activo` y conserva ese rol.
- **Anti-IDOR:** en `src/servicios/servicio-propiedades.ts`, `exigirPropiedadPropiaDelAgente()` comprueba `propiedad.agenteId === sesion.id` antes de cualquier `GET`, `PUT`, `DELETE` o `enviar-revision`. Si no coincide, lanza `ErrorNoAutorizado` (`HTTP 403`).

### ¿Cómo se gestiona la sesión y por qué JWT en cookie `HttpOnly` con `jose` + `bcryptjs`?

- Al autenticarse en `POST /api/autenticacion/ingresar`, se verifica la contraseña con `bcryptjs` (equilibrando tiempos con un hash sintético si el usuario no existe para evitar enumeración de correos) y se firma un JWT HS256 con `jose` guardado en la cookie `sesion_portal_inmobiliario`.
- Atributos de cookie: `HttpOnly` (inaccesible desde JavaScript contra XSS), `SameSite=Lax`, `Secure` en producción (HTTPS) y `Max-Age=8h`.
- Adicionalmente, `src/middleware.ts` valida la cabecera `Origin` contra `x-forwarded-host`/`host` en toda mutación `/api/**` (`POST`/`PUT`/`PATCH`/`DELETE`), bloqueando peticiones de origen cruzado con `HTTP 403 ORIGEN_NO_PERMITIDO` (CSRF).
- `bcryptjs` no requiere compilación nativa (`node-gyp`), garantizando instalaciones limpias reproducibles en cualquier equipo.

### ¿Por qué no existe pantalla de registro público?

- Es un requisito explícito del negocio (`RF-08`): los roles `AGENTE` y `SUPERVISOR` son cuentas internas autorizadas. No existe ninguna ruta `/registro` ni endpoint `/api/autenticacion/registrar`; los usuarios de prueba se crean mediante la semilla idempotente (`prisma/semilla.ts`).

### ¿Cómo se garantiza que la subida de imágenes es segura y persistente en producción?

- `src/servicios/servicio-almacenamiento.ts` inspecciona los **bytes mágicos reales** del archivo en servidor (JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF...WEBP`), rechazando archivos renombrados y bloqueando SVG (vector común de XSS), limita el tamaño máximo a 5 MB y renombra con `randomUUID()`.
- Gracias al patrón adaptador definido desde el diseño inicial, en desarrollo local persiste en `DIRECTORIO_SUBIDAS` (servido por `GET /api/archivos/[nombre]` con `X-Content-Type-Options: nosniff` y validación anti-_Path Traversal_) y en producción sobre **Vercel** (cuando existe `BLOB_READ_WRITE_TOKEN`) persiste en **Vercel Blob** (CDN HTTPS) y elimina el objeto automáticamente si se borra la propiedad.

---

## 3. Flujo de revisión y máquina de estados

### ¿Cómo funciona la máquina de estados y dónde se garantiza su cumplimiento?

- Centralizada en `src/librerias/maquina-estados.ts` y verificada por la suite `pruebas/maquina-estados.test.ts` (las 16 combinaciones posibles):
  - `BORRADOR` → `EN_REVISION` (Agente)
  - `EN_REVISION` → `APROBADA` (Supervisor) o `DEVUELTA` (Supervisor, observaciones obligatorias)
  - `DEVUELTA` → `EN_REVISION` (Agente tras corregir)
  - `APROBADA` → estado terminal (no editable ni eliminable por el agente)
- Cualquier transición inválida devuelve **HTTP 409 (`CONFLICTO_ESTADO`)**.
- Al aprobar o devolver (`src/servicios/servicio-revisiones.ts`), la actualización de `propiedades` y la inserción en `revisiones` se ejecutan dentro de una **transacción atómica (`prisma.$transaction`)**.
- `fecha_publicacion` nace `null`, se ignora cualquier intento del cliente por enviarla y **solo el servidor** la asigna al ejecutar `aprobarPropiedadPorSupervisor`.

### ¿Cómo se asegura que una propiedad no aprobada nunca aparezca en el portal público?

- Tanto las consultas SSR de `/propiedades` y `/propiedades/[id]` como las rutas `GET /api/propiedades/publicas` y `GET /api/propiedades/publicas/[id]` filtran estrictamente `estado: 'APROBADA'` en el repositorio (`repositorio-propiedades.ts`). Si alguien intenta abrir por UUID directo una propiedad en `BORRADOR`, `EN_REVISION` o `DEVUELTA`, el servidor responde `404`.

---

## 4. API externa del BCB y manejo de fallos

### ¿Cómo garantizan que el tipo de cambio nunca se consuma desde el navegador?

- `src/servicios/servicio-tipo-cambio.ts` incluye guarda de ejecución exclusiva en servidor (`typeof window !== 'undefined'`), no existe ninguna variable `NEXT_PUBLIC_*` con la URL del BCB, se verificó `0` referencias a `apibcb.cucu.bo` en `.next/static/` y la cabecera `Content-Security-Policy` fija `connect-src 'self'`.
- El formulario del agente obtiene la vista previa desde SSR o desde la ruta interna `GET /api/tipo-cambio`.

### ¿Qué ocurre si cae `apibcb.cucu.bo` o cambia su formato JSON?

1. La consulta aplica `AbortController` (`TIMEOUT_API_TIPO_CAMBIO_MS`), **2 intentos** ante fallo transitorio y validación estricta del JSON con Zod (`esquemaRespuestaApiBcb`).
2. Si falla, el servicio recupera el **último tipo de cambio oficial persistido** en `tipos_cambio_oficiales`, conservando su `fecha_referencia` original y exponiendo un aviso informativo claro.
3. Si tampoco existe histórico en BD, lanza `ErrorServicioExterno` (`HTTP 503`), evitando calcular precios con tasas inventadas.
4. Si un agente edita el `precioUsd` de una propiedad en `BORRADOR` o `DEVUELTA`, el servidor vuelve a consultar el tipo de cambio oficial vigente y actualiza `tipo_cambio_aplicado`, `precio_bob` y `fecha_tipo_cambio`.

---

## 5. Calidad, pruebas e inteligencia artificial

### ¿Qué pruebas automatizadas existen y cómo se ejecutan?

- Con `pnpm pruebas` (Vitest) se ejecutan **22 pruebas** en ~3 segundos sin requerir red externa:
  1. `pruebas/maquina-estados.test.ts`: matriz completa de 16 transiciones y permisos de edición/eliminación.
  2. `pruebas/servicio-tipo-cambio.test.ts`: precisión `Decimal`, esquema real del BCB, reintento, respaldo en BD y `503` sin respaldo.
  3. `pruebas/validaciones.test.ts`: esquemas Zod (precio ≤ 0, decimales, URL `javascript:`/`http://`, observaciones obligatorias, Path Traversal, entorno y `formatearUbicacion`).
  4. `pruebas/autorizacion-y-seguridad.test.ts`: firma/manipulación JWT, `exigirSesion`/`exigirRol` (401/403/inactivo), _magic bytes_ y límite de intentos `429`.

### ¿Qué papel jugó la inteligencia artificial y cómo controlaron la calidad?

- Se utilizó un agente de programación (Antigravity) y la skill `modern-web-guidance` para acelerar andamiaje, diseño editorial accesible, refactorización y documentación, trabajando **una fase a la vez con revisión y aprobación explícita**.
- Ningún resultado se asumió correcto sin evidencia: se verificó el contrato real de `apibcb.cucu.bo` en vivo, se corrieron `tipos`, `lint`, `pruebas` y `build` en cada fase, se auditaron las pantallas en Chromium en 3 resoluciones (detectando y corrigiendo detalles reales como un `<h1>` duplicado en `<dialog>`, la duplicación `"Zona Zona Central"` y encabezados en móvil) y se validó una instalación limpia clonando el repositorio desde cero.
