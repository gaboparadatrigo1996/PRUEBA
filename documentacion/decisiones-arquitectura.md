# Decisiones de Arquitectura — Portal Inmobiliario Full Stack

Este documento registra las decisiones técnicas iniciales tomadas en la **Fase 0**, sus alternativas evaluadas y su justificación para defensa ante tribunal técnico.

---

## 1. Resumen de decisiones técnicas

| Área                           | Decisión recomendada                                                                                                                        | Alternativas evaluadas               | Estado   |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | -------- |
| Gestor de paquetes             | **pnpm**                                                                                                                                    | npm                                  | Aprobada |
| Backend                        | **Route Handlers de Next.js (App Router)**                                                                                                  | Supabase                             | Aprobada |
| ORM                            | **Prisma ORM**                                                                                                                              | Drizzle, TypeORM                     | Aprobada |
| Base de datos                  | **PostgreSQL 16** (Docker Compose local / Railway gestionado en producción)                                                                 | PostgreSQL instalado localmente      | Aprobada |
| Autenticación                  | **JWT firmado (`jose`) en cookie `HttpOnly` + hash `bcryptjs`**                                                                             | Sesiones en BD, `argon2`             | Aprobada |
| Validación                     | **Zod** compartido entre frontend y backend                                                                                                 | Validación manual / Yup              | Aprobada |
| Estilos e interfaz             | **Tailwind CSS + componentes propios estilo shadcn/ui (Radix) + `modern-web-guidance`**                                                     | MUI, Chakra UI                       | Aprobada |
| Almacenamiento de imágenes     | **Soporte dual: URL externa validada + archivo (disco local en desarrollo / Vercel Blob en producción)**                                    | S3 / Cloudinary / Base64 en BD       | Aprobada |
| Despliegue                     | **Vercel + Neon PostgreSQL + Vercel Blob** _(actualizado en Fase 11 tras expiración de prueba gratuita de Railway)_                         | Railway, Render, GCP                 | Aprobada |
| Resiliencia tipo de cambio     | **Reintento breve + respaldo con último valor oficial en BD (conservando fecha real); error 503 si no hay histórico**                       | Rechazo estricto 503                 | Aprobada |
| Recálculo al editar precio USD | **Consultar nuevamente tipo de cambio oficial vigente en servidor y actualizar `tipo_cambio_aplicado`, `precio_bob` y `fecha_tipo_cambio`** | Conservar tipo de cambio de creación | Aprobada |

---

## 2. Justificación detallada por decisión

### 2.1 Backend: Route Handlers de Next.js vs Supabase

- **Opción recomendada:** **Route Handlers de Next.js (App Router)** organizados en 3 capas (`app/api` → `servicios/` → `repositorios/`).
- **Por qué:**
  - Mantiene una arquitectura cohesiva en un solo proyecto TypeScript con acceso directo a PostgreSQL mediante ORM (requisito obligatorio).
  - Permite compartir esquemas de validación Zod, tipos de dominio y utilidades de formato entre servidor y cliente sin duplicar código.
  - Garantiza control explícito de la máquina de estados, autorización por rol, prevención de IDOR y consumo exclusivo desde servidor de `https://apibcb.cucu.bo/api/v1/tc/oficial`.
- **Por qué se descarta Supabase:** introduciría un BaaS redundante cuando el proyecto requiere ORM directo, dos roles internos sin registro público y despliegue integrado en Railway.

### 2.2 ORM: Prisma vs Drizzle vs TypeORM

- **Opción recomendada:** **Prisma ORM**.
- **Por qué:**
  - Esquema declarativo (`prisma/schema.prisma`) claro, auditable y con mapeo directo a `snake_case` en español mediante `@map` y `@@map`.
  - Migraciones SQL versionadas reproducibles (`prisma migrate dev` / `prisma migrate deploy`) y semillas idempotentes en TypeScript.
  - Soporte nativo para tipo monetario `Decimal` (`NUMERIC` en PostgreSQL) evitando imprecisiones de punto flotante (`Float`).
  - Integración madura y sin fricción con Next.js App Router y TypeScript estricto.
- **Por qué se descartan las alternativas:** Drizzle exige más código repetitivo para relaciones anidadas y mapeos; TypeORM depende de decoradores experimentales y ofrece peor experiencia con Next.js App Router.

### 2.3 Autenticación y contraseñas: JWT en cookie `HttpOnly` (`jose`) + `bcryptjs`

- **Opción recomendada:** **JWT firmado con HS256 (`jose`) en cookie `HttpOnly`** (`SameSite=Lax`, `Secure` en producción, expiración acotada de 8 horas) + hash de contraseñas con **`bcryptjs`** (costo 12).
- **Por qué:**
  - `jose` utiliza Web Crypto API estándar y funciona tanto en `middleware.ts` como en Route Handlers de Node.js sin binarios nativos.
  - La cookie `HttpOnly` evita el acceso desde JavaScript del navegador (mitigación XSS); `SameSite=Lax` mitiga CSRF en mutaciones; `Secure` exige HTTPS en producción.
  - `bcryptjs` ofrece compatibilidad total entre plataformas sin requerir compilación C++ (`node-gyp`), garantizando instalaciones limpias y reproducibles al seguir `INSTALL.md` (a diferencia de `argon2`, que puede fallar en entornos sin toolchain nativa).
  - **Defensa en profundidad:** además del `middleware.ts` para redirecciones de `/panel/**`, cada Route Handler protegido valida la sesión y verifica el estado activo y rol del usuario en servidor mediante `exigirSesion()` y `exigirRol(rol)`.

### 2.4 Validación: Zod compartido

- **Opción recomendada:** **Zod** en `src/validaciones/`.
- **Por qué:** única fuente de verdad para formularios del cliente, validación de entradas HTTP (`body`, `params`, `query`), validación de variables de entorno al arranque (`src/configuracion/entorno.ts`) y validación de la respuesta JSON de la API externa del BCB.

### 2.5 Estilos e interfaz: Tailwind CSS + componentes estilo shadcn/ui + `modern-web-guidance`

- **Opción recomendada:** **Tailwind CSS** combinado con primitivos accesibles (Radix UI) implementados como componentes propios en español dentro de `src/componentes/ui/`, guiados por la skill **`modern-web-guidance`**.
- **Por qué:**
  - Permite construir un sistema de diseño editorial propio y consistente (paleta, tipografía, espaciados, radios, foco visible, estados de carga/vacío/error) sin el aspecto genérico de una plantilla.
  - Mantiene el 100% del código UI bajo control del proyecto y en español, facilitando accesibilidad WCAG AA y rendimiento.

### 2.6 Almacenamiento de imágenes (URL + archivo) compatible con Railway

- **Opción recomendada:** **Soporte dual**:
  1. **URL externa** (`https://`) validada por esquema y protocolo seguro.
  2. **Subida de archivo** gestionada por `src/servicios/servicio-almacenamiento.ts` hacia un directorio configurable (`DIRECTORIO_SUBIDAS`), respaldado en producción por un **Volumen persistente de Railway**, y servido mediante un Route Handler seguro (`GET /api/archivos/[nombre]`).
- **Por qué:**
  - Compatible directamente con Railway sin requerir cuentas ni credenciales de un proveedor externo adicional (S3/Cloudinary), preservando los archivos entre redespliegues.
  - Validación estricta en servidor: firma binaria (_magic bytes_) para confirmar MIME real (`image/jpeg`, `image/png`, `image/webp`), límite máximo de tamaño (5 MB), nombre aleatorio con UUID (previene sobrescritura y _Path Traversal_) y cabecera `X-Content-Type-Options: nosniff`.
  - Al encapsular el almacenamiento en un servicio dedicado, migrar a almacenamiento de objetos (S3/R2) en el futuro requiere cambiar únicamente ese adaptador.

### 2.7 Plataforma de despliegue y PostgreSQL

- **Opción aprobada:** **Railway** en producción (servicio Next.js + PostgreSQL gestionado + volumen persistente) y **Docker Compose** (PostgreSQL 16 Alpine) en desarrollo local.
- **Por qué:** simplifica la operación, provee HTTPS gestionado para cookies `Secure`, permite ejecutar `pnpm prisma migrate deploy` en el ciclo de despliegue y mantiene una paridad total con el entorno local reproducible descrito en `INSTALL.md`.

---

## 3. Estructura de carpetas propuesta (100% en español)

```text
.
├── docker-compose.yml                  # PostgreSQL 16 local reproducible
├── .env.ejemplo                        # Plantilla documentada de variables de entorno
├── .gitignore
├── package.json
├── pnpm-lock.yaml
├── next.config.ts
├── tsconfig.json                       # strict: true
├── prisma/
│   ├── schema.prisma                   # Modelos en español mapeados a snake_case
│   ├── migrations/                     # Migraciones SQL versionadas
│   └── semilla.ts                      # Semilla idempotente (usuarios, categorías, propiedades)
├── documentacion/
│   ├── decisiones-arquitectura.md      # Este documento
│   ├── diagrama-er.md                  # Diagrama ER en Mermaid (+ exportación visual)
│   ├── trazabilidad-requisitos.md      # Matriz viva de trazabilidad
│   └── guia-defensa.md                 # Preguntas y respuestas para el tribunal
├── pruebas/                            # Pruebas automatizadas (Vitest)
└── src/
    ├── middleware.ts                   # Protección de /panel/** y control de roles
    ├── configuracion/
    │   └── entorno.ts                  # Validación de variables de entorno con Zod
    ├── app/
    │   ├── layout.tsx                  # Layout raíz en español (lang="es")
    │   ├── globals.css                 # Tokens del sistema de diseño
    │   ├── not-found.tsx               # Página 404 personalizada
    │   ├── error.tsx                   # Página de error controlada
    │   ├── page.tsx                    # Redirección o portada hacia /propiedades
    │   ├── (publico)/
    │   │   ├── layout.tsx              # Cabecera pública con acceso a "Ingresar"
    │   │   └── propiedades/
    │   │       ├── page.tsx            # Listado público con búsqueda, categoría y paginación
    │   │       └── [id]/
    │   │           └── page.tsx        # Detalle público de propiedad aprobada
    │   ├── (autenticacion)/
    │   │   └── ingresar/
    │   │       └── page.tsx            # Pantalla de inicio de sesión (sin registro público)
    │   ├── (panel)/
    │   │   └── panel/
    │   │       ├── layout.tsx          # Layout compartido de panel (navegación según rol)
    │   │       ├── agente/
    │   │       │   ├── page.tsx        # Listado de propiedades del agente
    │   │       │   ├── nueva/
    │   │       │   │   └── page.tsx    # Crear propiedad
    │   │       │   └── [id]/
    │   │       │       └── editar/
    │   │       │           └── page.tsx # Editar propiedad (BORRADOR o DEVUELTA)
    │   │       └── supervisor/
    │   │           ├── page.tsx        # Bandeja de pendientes (EN_REVISION) e historial
    │   │           └── [id]/
    │   │               └── page.tsx    # Detalle de propiedad para aprobar o devolver
    │   └── api/
    │       ├── autenticacion/
    │       │   ├── ingresar/route.ts   # POST login (cookie HttpOnly)
    │       │   ├── salir/route.ts      # POST cerrar sesión
    │       │   └── sesion/route.ts     # GET sesión actual
    │       ├── categorias/
    │       │   └── route.ts            # GET catálogo de categorías
    │       ├── propiedades/
    │       │   ├── publicas/
    │       │   │   ├── route.ts        # GET aprobadas con búsqueda y filtros
    │       │   │   └── [id]/route.ts   # GET detalle aprobado (404 si no aprobada)
    │       │   ├── route.ts            # GET propias / POST crear (Agente)
    │       │   └── [id]/
    │       │       ├── route.ts        # GET / PUT / DELETE propias (Agente)
    │       │       └── enviar-revision/route.ts # POST enviar o reenviar a revisión
    │       ├── revisiones/
    │       │   ├── pendientes/route.ts # GET EN_REVISION (Supervisor)
    │       │   ├── historial/route.ts  # GET historial revisado (Supervisor)
    │       │   └── [id]/
    │       │       ├── aprobar/route.ts  # POST aprobar y asignar fecha_publicacion
    │       │       └── devolver/route.ts # POST devolver con observaciones obligatorias
    │       ├── tipo-cambio/
    │       │   └── route.ts            # GET tipo de cambio oficial desde servidor
    │       └── archivos/
    │           ├── subir/route.ts      # POST subida validada de imagen principal
    │           └── [nombre]/route.ts   # GET lectura segura de imagen almacenada
    ├── componentes/
    │   ├── ui/                         # Botón, entrada, insignia, diálogo, esqueleto, etc.
    │   ├── propiedades/                # TarjetaPropiedad, FiltrosPropiedades, FormularioPropiedad
    │   ├── panel/                      # BarraNavegacionPanel, AccionesRevision, HistorialRevisiones
    │   └── compartidos/                # CabeceraPublica, PiePagina, EstadoVacio, AvisoError
    ├── servicios/
    │   ├── servicio-autenticacion.ts   # Login, verificación de credenciales y sesión
    │   ├── servicio-propiedades.ts     # Reglas de negocio CRUD y propiedad por agente
    │   ├── servicio-revisiones.ts      # Máquina de estados, aprobación y devolución
    │   ├── servicio-tipo-cambio.ts     # Consumo servidor de apibcb.cucu.bo + respaldo
    │   └── servicio-almacenamiento.ts  # Validación MIME real y guardado de imágenes
    ├── repositorios/
    │   ├── cliente-prisma.ts           # Singleton de PrismaClient
    │   ├── repositorio-usuarios.ts
    │   ├── repositorio-categorias.ts
    │   ├── repositorio-propiedades.ts
    │   ├── repositorio-revisiones.ts
    │   └── repositorio-tipo-cambio.ts
    ├── validaciones/
    │   ├── autenticacion.ts            # Esquema de ingreso
    │   ├── propiedades.ts              # Esquemas crear, actualizar y filtros
    │   ├── revisiones.ts               # Esquema devolver con observaciones obligatorias
    │   └── tipo-cambio.ts              # Esquema de respuesta real de apibcb.cucu.bo
    ├── librerias/
    │   ├── errores.ts                  # ErrorValidacion, ErrorNoAutenticado, etc.
    │   ├── respuesta-api.ts            # Formato uniforme de respuestas HTTP y errores
    │   ├── sesion.ts                   # Firmar/verificar JWT, obtenerSesion, exigirSesion, exigirRol
    │   ├── cookies.ts                  # Configuración segura de cookie de sesión
    │   ├── maquina-estados.ts          # Transiciones válidas de EstadoPropiedad
    │   ├── limite-intentos.ts          # Limitación básica de intentos de login
    │   └── formato.ts                  # Formateo de monedas (USD/Bs) y fechas en español
    └── tipos/
        └── dominio.ts                  # Tipos compartidos y DTOs de dominio
```
