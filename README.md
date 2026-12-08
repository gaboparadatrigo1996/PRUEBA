# InmoAndes Bolivia — Portal Inmobiliario Full Stack

Aplicación web **Full Stack** para el registro, revisión editorial y publicación de propiedades inmobiliarias en Bolivia, con flujo formal de aprobación entre **Agentes** y **Supervisores** y conversión automática de precios **USD → BOB** utilizando el tipo de cambio oficial del Banco Central de Bolivia (**BCB**) consumido exclusivamente desde el servidor.

> **Aplicación en producción (HTTPS):** [https://inmoandes-bolivia.vercel.app](https://inmoandes-bolivia.vercel.app)  
> **Documentación interactiva API (Swagger / OpenAPI 3.0):** `/api-docs` y `/api/openapi` _(acceso protegido exclusivo para rol `SUPERVISOR` para reducir superficie de reconocimiento público)_  
> **Repositorio público (GitHub):** [https://github.com/gaboparadatrigo1996/PRUEBA](https://github.com/gaboparadatrigo1996/PRUEBA)  
> **Guía de instalación y despliegue:** consulta [`INSTALL.md`](./INSTALL.md).  
> **Diagrama de base de datos:** [Diagrama ER (Mermaid)](./documentacion/diagrama-er.md) · [Diagrama ER (SVG)](./documentacion/diagrama-er.svg).

---

## Capturas de pantalla

### Portal público (catálogo y ficha de detalle)

![Portal público de propiedades aprobadas](documentacion/capturas/portal-publico.png)

![Ficha detallada de propiedad con precios en USD y Bs](documentacion/capturas/detalle-propiedad.png)

### Inicio de sesión interno y paneles por rol

![Inicio de sesión exclusivo para personal autorizado](documentacion/capturas/inicio-sesion.png)

![Panel del Agente con estados, observaciones destacadas y acciones](documentacion/capturas/panel-agente.png)

![Bandeja de propiedades en revisión del Supervisor](documentacion/capturas/panel-supervisor.png)

![Pantalla de revisión del Supervisor para aprobar o devolver](documentacion/capturas/revision-supervisor.png)

---

## Funcionalidades y roles

La aplicación contempla **tres perfiles** diferenciados y **no cuenta con registro público**: únicamente los usuarios precargados (o administrados internamente) pueden iniciar sesión.

### 1. Visitante (sin autenticación)

- Explora el portal público en `/propiedades` (raíz `/` redirige automáticamente) donde **únicamente** se muestran propiedades en estado `APROBADA`.
- Busca por texto (título, ciudad o zona), filtra por categoría desde la base de datos y navega con parámetros URL compartibles y paginación.
- Consulta la ficha completa en `/propiedades/[id]` con imagen principal (o marcador editorial si no posee fotografía), precio en USD, equivalente oficial en bolivianos, tipo de cambio aplicado, fecha de publicación y contacto directo con el agente a cargo (**WhatsApp con mensaje prellenado, llamada telefónica y correo electrónico**). Cualquier propiedad no aprobada devuelve `404`.

### 2. Agente inmobiliario (`AGENTE`)

- Accede a `/panel/agente` y visualiza **exclusivamente sus propias propiedades**, con contadores y filtros por estado (`BORRADOR`, `EN_REVISION`, `DEVUELTA`, `APROBADA`).
- Crea propiedades en `/panel/agente/nueva` en estado `BORRADOR`, con vista previa en vivo del equivalente en Bs y soporte dual para imagen principal (**subida de archivo** JPEG/PNG/WebP o **URL HTTPS**).
- Edita sus propiedades en `BORRADOR`, `DEVUELTA` o `APROBADA` (al editar una propiedad publicada vuelve automáticamente a `BORRADOR` para pasar nueva revisión editorial antes de republicarse) y elimina (previa confirmación en `<dialog>` nativo) propiedades propias en `BORRADOR` o `DEVUELTA`.
- Visualiza de forma destacada las **observaciones del supervisor** en propiedades `DEVUELTA`, corrige los datos y reenvía a revisión.

### 3. Supervisor (`SUPERVISOR`)

- Accede a `/panel/supervisor` con pestañas de cápsula deslizante flotante (y botones táctiles en celular) para gestionar la bandeja de propiedades `EN_REVISION`, consultar el historial completo de dictámenes (`/panel/supervisor?vista=historial`), administrar categorías (`/panel/supervisor/categorias`), gestionar el equipo interno (`/panel/supervisor/usuarios`: alta de agentes/supervisores, cambio de contraseña y activación/revocación inmediata) y consultar la consola interactiva **API Swagger** (`/api-docs`).
- Inspecciona la ficha completa con galería interactiva e historial previo en `/panel/supervisor/[id]`.
- **Aprueba** la publicación (el servidor asigna automáticamente `fecha_publicacion` y registra el dictamen en `revisiones` de forma atómica), **devuelve** con observaciones obligatorias o **elimina** propiedades en cualquier estado (incluidas publicadas o en revisión) con limpieza automática de fotografías.

### Máquina de estados

```text
BORRADOR ──(Agente envía)──► EN_REVISION ──(Supervisor aprueba)──► APROBADA (pública + fecha_publicacion)
   ▲                              │                                    │
   │                              ├──(Supervisor devuelve)──► DEVUELTA │
   │                              │                              │     │
   │                              └────(Agente corrige/reenvía)──┘     │
   └────────────────────(Agente dueño edita publicada)─────────────────┘
```

---

## Credenciales de prueba (semilla)

Al ejecutar `pnpm semilla` (idempotente) se cargan **3 usuarios**, **6 categorías**, **13 propiedades** realistas en ciudades de Bolivia (7 aprobadas, 2 en revisión, 2 devueltas con observaciones y 2 en borrador), **9 revisiones** y **1 cotización oficial**:

| Rol        | Nombre completo      | Correo electrónico              | Teléfono / WhatsApp | Contraseña        |
| ---------- | -------------------- | ------------------------------- | ------------------- | ----------------- |
| Supervisor | Andrea Vargas Torrez | `supervisor@inmobiliaria.bo`    | `+591 7154 8290`    | `Supervisor2026!` |
| Agente 1   | Carlos Mendoza Rojas | `agente.carlos@inmobiliaria.bo` | `+591 7204 5618`    | `Agente2026!`     |
| Agente 2   | Lucía Quispe Mamani  | `agente.lucia@inmobiliaria.bo`  | `+591 7649 1205`    | `Agente2026!`     |

---

## Stack técnico y justificación de decisiones

| Capa                         | Tecnología elegida                                                      | Justificación técnica                                                                                                                                                                                 |
| ---------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Framework y Backend**      | **Next.js 15 (App Router, Route Handlers)** + React 19 + TypeScript 5   | Arquitectura Full Stack cohesiva en TypeScript estricto (`strict: true`); comparte esquemas Zod, tipos y utilidades entre servidor y cliente manteniendo API REST clara.                              |
| **Base de datos y ORM**      | **PostgreSQL 16** + **Prisma ORM 6**                                    | Esquema declarativo en español (`@map`/`@@map` a `snake_case`), migraciones SQL versionadas (`prisma migrate deploy`), transacciones atómicas y tipo monetario `Decimal`.                             |
| **Autenticación y sesiones** | **JWT HS256 (`jose`) en cookie `HttpOnly`** + **`bcryptjs`** (costo 12) | `jose` usa Web Crypto estándar compatible con `middleware.ts` y Node.js; `bcryptjs` evita compilaciones nativas C++ (`node-gyp`) garantizando instalación limpia portable.                            |
| **Validación**               | **Zod 4**                                                               | Fuente única de verdad para formularios del cliente, entradas HTTP (`body`, `params`, `query`), variables de entorno al arranque y respuesta JSON de la API externa BCB.                              |
| **Estilos e interfaz**       | **Tailwind CSS 4** + componentes propios + **Modern Web Guidance**      | Sistema de diseño editorial propio (paleta travertino, esmeralda `#163832` y terracota `#9a4a1c`, tipografía _Fraunces_ + _Plus Jakarta Sans_) con accesibilidad WCAG AA.                             |
| **Almacenamiento de imagen** | **Dual: URL HTTPS o subida validada (disco local / Vercel Blob)**       | Encapsulado en `servicio-almacenamiento.ts` con validación de _magic bytes_. En local persiste en `DIRECTORIO_SUBIDAS` (`/api/archivos/[nombre]`); en producción usa **Vercel Blob** (CDN HTTPS).     |
| **Pruebas y calidad**        | **Vitest 5**, **ESLint 9**, **Prettier 3**, **pnpm 12**                 | Suite rápida de 28 pruebas unitarias/seguridad sin red externa, prohibición explícita de `any`, formateo automático y lockfile determinista con `pnpm`.                                               |
| **Despliegue**               | **Vercel** + **Neon PostgreSQL** + **Vercel Blob**                      | Despliegue continuo desde GitHub con HTTPS automático (`Secure` cookies), PostgreSQL 16 gestionado en Neon (migraciones y semilla inicial vía `vercel.json`) y almacenamiento de objetos persistente. |

---

## Arquitectura y estructura de carpetas

El backend aplica separación estricta en **3 capas**:

1. **Capa HTTP (`src/app/api/**`):** valida entradas con Zod, exige sesión/rol y delega sin lógica de negocio.
2. **Capa de servicios (`src/servicios/**`):** reglas de negocio, máquina de estados, autorización anti-IDOR, transacciones, almacenamiento y consumo de la API del BCB.
3. **Capa de repositorios (`src/repositorios/**`):** consultas parametrizadas exclusivas a PostgreSQL mediante Prisma ORM.

```text
.
├── docker-compose.yml              # PostgreSQL 16 local para desarrollo
├── .env.ejemplo                    # Variables de entorno documentadas
├── prisma/
│   ├── schema.prisma               # Modelo relacional en español (snake_case en BD)
│   ├── migrations/                 # Migraciones SQL versionadas
│   └── semilla.ts                  # Poblado inicial idempotente
├── pruebas/                        # Suite Vitest (estados, tipo de cambio, Zod, seguridad)
├── documentacion/                  # Diagrama ER (Mermaid + SVG) y capturas de pantalla
└── src/
    ├── middleware.ts               # Protección CSRF (Origin), sesión y roles en /panel/**
    ├── instrumentation.ts          # Validación temprana de entorno al arranque
    ├── configuracion/entorno.ts    # Esquema Zod de variables de entorno
    ├── app/
    │   ├── (publico)/propiedades/  # Catálogo público y ficha detallada
    │   ├── (autenticacion)/ingresar/
    │   ├── (panel)/panel/          # Paneles de Agente y Supervisor (incl. categorías y equipo)
    │   ├── api-docs/               # Documentación interactiva Swagger / OpenAPI 3.0
    │   └── api/                    # 21 rutas REST en español (+ /api/openapi)
    ├── componentes/                # Componentes UI, propiedades, panel y compartidos
    ├── servicios/                  # Reglas de negocio, BCB y almacenamiento
    ├── repositorios/               # Acceso a PostgreSQL vía Prisma
    ├── validaciones/               # Esquemas Zod compartidos
    ├── librerias/                  # Errores, máquina de estados, sesión, JWT, formato, rate limit
    └── tipos/dominio.ts            # DTOs y tipos compartidos
```

### Diagrama Entidad-Relación (ER)

Versión vectorial exportada en [`documentacion/diagrama-er.svg`](./documentacion/diagrama-er.svg) y detalle completo en [`documentacion/diagrama-er.md`](./documentacion/diagrama-er.md):

```mermaid
erDiagram
    usuarios {
        uuid id PK
        varchar nombre_completo
        varchar correo UK
        varchar telefono
        varchar contrasena_hash
        rol_usuario rol
        boolean activo
        timestamp creado_en
        timestamp actualizado_en
    }
    categorias {
        uuid id PK
        varchar nombre UK
        varchar descripcion
        timestamp creado_en
        timestamp actualizado_en
    }
    propiedades {
        uuid id PK
        varchar titulo
        varchar imagen_principal
        timestamp fecha_publicacion
        varchar ciudad
        varchar zona
        uuid agente_id FK
        text descripcion
        uuid categoria_id FK
        decimal precio_usd
        decimal tipo_cambio_aplicado
        decimal precio_bob
        timestamp fecha_tipo_cambio
        estado_propiedad estado
        timestamp creado_en
        timestamp actualizado_en
    }
    revisiones {
        uuid id PK
        uuid propiedad_id FK
        uuid supervisor_id FK
        decision_revision decision
        text observaciones
        timestamp creado_en
    }
    imagenes_propiedad {
        uuid id PK
        uuid propiedad_id FK
        varchar url
        int orden
        timestamp creado_en
    }
    tipos_cambio_oficiales {
        uuid id PK
        decimal valor_venta
        decimal valor_compra
        timestamp fecha_referencia
        varchar fuente
        timestamp consultado_en
    }

    usuarios ||--o{ propiedades : "registra (agente_id)"
    categorias ||--o{ propiedades : "clasifica (categoria_id)"
    propiedades ||--o{ revisiones : "acumula (propiedad_id)"
    propiedades ||--o{ imagenes_propiedad : "galeria (propiedad_id)"
    usuarios ||--o{ revisiones : "dictamina (supervisor_id)"
```

---

## Seguridad implementada

Controles de defensa en profundidad aplicados en todas las capas del sistema:

- **Autenticación y roles en servidor:** cookie `HttpOnly`, `SameSite=Lax`, `Secure` en producción (`Max-Age=8h`). Además de `src/middleware.ts`, cada Route Handler y Server Component revalida sesión, vigencia (`activo = true`) y rol contra PostgreSQL (`exigirSesion`, `exigirRol`), permitiendo revocación inmediata al desactivar cuentas.
- **Documentación API restringida:** `/api-docs` y `/api/openapi` exigen sesión con rol `SUPERVISOR` (`401`/`403` para anónimos o agentes, `noindex`, `Cache-Control: private, no-store` y sin contraseñas reales en ejemplos), aplicando el principio de menor privilegio y reduciendo la superficie de reconocimiento público.
- **Prevención de IDOR:** `exigirPropiedadPropiaDelAgente` verifica `propiedad.agenteId === sesion.id` antes de leer, editar, eliminar o enviar a revisión.
- **Protección contra fuerza bruta:** límite de intentos en login (`429 Too Many Requests`) con comparación de hash `bcryptjs` en tiempo equilibrado y mensaje único genérico.
- **Protección CSRF y cabeceras HTTP:** validación de cabecera `Origin` en mutaciones `/api/**` (`HTTP 403 ORIGEN_NO_PERMITIDO`) más `Content-Security-Policy` (incluyendo `connect-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy` y `Strict-Transport-Security`.
- **Subida segura de imágenes:** inspección de firmas binarias (_magic bytes_ reales para JPEG, PNG y WebP), bloqueo de SVG y archivos renombrados, límite de 5 MB, renombrado con `randomUUID()` y validación anti-_Path Traversal_.
- **Sin inyección SQL ni XSS:** 100% de consultas parametrizadas por Prisma ORM, cero `dangerouslySetInnerHTML`, bloqueo de esquemas `javascript:`/`http://` en URLs y errores controlados sin fuga de trazas internas.

---

## Consumo de la API externa de tipo de cambio (BCB)

- **Endpoint real verificado:** `GET https://apibcb.cucu.bo/api/v1/tc/oficial` (respuesta anidada bajo `tc_oficial` con `valor`, `compra`, `venta`, `moneda: "USD/BOB"`, `fecha` y `regimen`).
- **Consumo exclusivo en servidor:** `src/servicios/servicio-tipo-cambio.ts` verifica `typeof window !== 'undefined'`, valida el JSON con Zod (`src/validaciones/tipo-cambio.ts`) y está reforzado por CSP `connect-src 'self'`. Nunca se expone al cliente ni en `NEXT_PUBLIC_*`.
- **Cálculo financiero exacto y actualización en vivo:** al crear, editar o aprobar una propiedad, el servidor consulta la cotización vigente y persiste `precioBob = precioUsd × tipoCambioAplicado` usando `Prisma.Decimal` con redondeo mitad arriba (`DECIMAL(16,2)`), junto con `tipo_cambio_aplicado` y `fecha_tipo_cambio`. Además, al consultar el catálogo público y paneles, el servidor recalcula dinámicamente el equivalente en bolivianos con el tipo de cambio oficial vigente del día (con caché en memoria de 5 min y deduplicación de consultas concurrentes), usando el registro persistido como respaldo garantizado si el servicio externo no estuviera disponible.
- **Estrategia ante fallos o caídas:**
  1. Se ejecuta la consulta con `AbortController` (`TIMEOUT_API_TIPO_CAMBIO_MS`, por defecto 5 s) y **2 intentos** ante fallos transitorios.
  2. Si la API externa no responde o devuelve una estructura inválida, el servicio consulta el **último registro oficial persistido** en la tabla `tipos_cambio_oficiales`, conservando su `fecha_referencia` real y adjuntando un `aviso` informativo en la vista previa (`GET /api/tipo-cambio`).
  3. Si tampoco existe respaldo histórico en la base de datos, lanza `ErrorServicioExterno` (**HTTP 503**) con un mensaje claro en español para no inventar ni aproximar tipos de cambio.

---

## Uso de inteligencia artificial

Durante el desarrollo se utilizó un flujo asistido por IA de forma transparente, iterativa y verificada paso a paso:

- **Herramientas empleadas:**
  - **Agente de programación (Antigravity / Gemini):** apoyo en arquitectura, implementación incremental por fases (Fases 0–13), refactorización, pruebas unitarias, especificación OpenAPI y redacción técnica.
  - **IA generativa de imágenes para identidad visual:** el **logotipo institucional de InmoAndes** (montañas andinas, cubierta residencial y tipografía de marca) fue creado con inteligencia artificial generativa y posteriormente postprocesado localmente para obtener fondos transparentes limpios (`public/logo-inmoandes.png`), su variante clara sin fondo para superficies oscuras (`public/logo-inmoandes-claro.png`) y los favicons multi-resolución (`src/app/icon.png`, `src/app/apple-icon.png`, `src/app/favicon.ico`).
  - **Skill `modern-web-guidance`:** consultada explícitamente antes de construir y pulir la interfaz (`/ingresar`, catálogo público, tarjetas accesibles, selectores desplegables, encabezados sticky sin reflujo, diálogo nativo `<dialog>` con `showModal()`, enlaces de salto, foco visible, prioridades LCP `fetchPriority="high"`, `content-visibility: auto` y contraste WCAG AA).
  - **Chromium headless (CDP) y utilidades de línea de comandos:** automatización de recorridos interactivos, auditoría DOM de accesibilidad y captura visual de pantallas en escritorio y celular (`1440px`, `768px`, `390px`/`375px`).
- **Cómo se verificaron todos los resultados:**
  - **Verificación real de contratos externos:** antes de codificar el servicio de tipo de cambio se consultó en vivo `https://apibcb.cucu.bo/api/v1/tc/oficial` para ajustar el esquema Zod al formato real `tc_oficial`.
  - **Compilación y análisis estático:** `pnpm formato:verificar`, `pnpm tipos` (`tsc --noEmit` estricto), `pnpm lint` (prohibiendo `any`) y `pnpm build` ejecutados al cierre de cada fase.
  - **Pruebas automatizadas (`pnpm pruebas`):** 28 pruebas en Vitest sobre máquina de estados (todas las transiciones, edición de publicadas y permisos por rol), servicio BCB (con mocks de reintento, recálculo al vuelo, respaldo y 503), validaciones Zod (incluyendo gestión interna de usuarios, teléfonos de contacto y categorías), JWT, autorización por rol, _magic bytes_ y límite de intentos.
  - **Pruebas de extremo a extremo y seguridad en vivo:** peticiones `curl` y recorridos en Chromium verificando 401/403/404/409, anti-IDOR entre agentes, revocación inmediata al desactivar cuentas, rechazo CSRF por origen cruzado, inspección visual de capturas y clonado limpio desde cero siguiendo `INSTALL.md`.

---

## Qué mejorarías con más tiempo

_(Las mejoras de galería múltiple ordenable, gestión de categorías y equipo interno para supervisores, buscador flotante, cápsulas deslizantes, selectores estilizados, Swagger/OpenAPI en `/api-docs` y pipeline CI en GitHub Actions ya fueron implementadas en la Fase 13.)_

1. **Almacenamiento distribuido (Redis / Upstash) para límite de intentos y caché:** compartir el contador de intentos de inicio de sesión y la caché breve del tipo de cambio entre todas las instancias serverless de producción.
2. **Notificaciones automáticas por correo electrónico (Resend / SMTP):** avisar al agente en tiempo real cuando una propiedad es aprobada o devuelta con observaciones.
3. **Pruebas E2E Playwright en GitHub Actions:** complementar el workflow `.github/workflows/ci.yml` actual con recorridos automatizados de navegador sobre un servicio PostgreSQL efímero.
4. **Historial de auditoría de cuentas y filtros avanzados por rango de precio/ciudad:** extender el buscador público con rangos numéricos USD/BOB y registro auditable de altas/bajas del equipo.
