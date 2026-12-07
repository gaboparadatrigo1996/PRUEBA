# Guía de Instalación, Ejecución y Despliegue — InmoAndes Bolivia

Esta guía detalla los pasos verificados en una **instalación limpia desde cero** para ejecutar el proyecto localmente, correr pruebas, compilarlo y desplegarlo en producción en **Vercel + Neon PostgreSQL + Vercel Blob**.

- **URL de producción desplegada:** [https://inmoandes-bolivia.vercel.app](https://inmoandes-bolivia.vercel.app)
- **Repositorio GitHub:** [https://github.com/gaboparadatrigo1996/PRUEBA](https://github.com/gaboparadatrigo1996/PRUEBA)

---

## 1. Requisitos previos

| Herramienta        | Versión mínima recomendada     | Verificación             |
| ------------------ | ------------------------------ | ------------------------ |
| **Node.js**        | `>= 20.9.0` (LTS 20 o 22+)     | `node --version`         |
| **pnpm**           | `>= 10.0.0` (fijado `12.26.0`) | `pnpm --version`         |
| **Docker Compose** | `v2+` (para PostgreSQL 16)     | `docker compose version` |
| **Git**            | `>= 2.30`                      | `git --version`          |

> Si no deseas usar Docker, puedes utilizar una instancia local de **PostgreSQL 16** configurando tu propia `DATABASE_URL` en `.env`.

---

## 2. Instalación local paso a paso

### 2.1 Clonar el repositorio

```bash
git clone https://github.com/gaboparadatrigo1996/PRUEBA.git portal-inmobiliario
cd portal-inmobiliario
```

### 2.2 Instalar dependencias

```bash
pnpm install --frozen-lockfile
```

> El archivo `pnpm-workspace.yaml` autoriza los scripts de compilación necesarios para `@prisma/client`, `@prisma/engines`, `prisma` y `esbuild`.

### 2.3 Configurar variables de entorno

Copia la plantilla documentada:

```bash
cp .env.ejemplo .env
```

Genera un secreto fuerte para `SECRETO_SESION` (mínimo 32 caracteres):

```bash
openssl rand -hex 32
```

Abre `.env` y verifica los valores principales:

```env
NODE_ENV="development"
DATABASE_URL="postgresql://inmobiliaria:inmobiliaria_local@localhost:5432/portal_inmobiliario?schema=public"
SECRETO_SESION="<pega-aqui-el-secreto-generado-de-al-menos-32-caracteres>"
DURACION_SESION_HORAS="8"
URL_API_TIPO_CAMBIO="https://apibcb.cucu.bo/api/v1/tc/oficial"
TIMEOUT_API_TIPO_CAMBIO_MS="5000"
DIRECTORIO_SUBIDAS="./almacenamiento/imagenes"
TAMANO_MAXIMO_IMAGEN_MB="5"
URL_PUBLICA_APLICACION="http://localhost:3000"
```

### 2.4 Levantar PostgreSQL con Docker Compose

```bash
pnpm bd:subir
```

Este comando inicia el contenedor `portal-inmobiliario-postgres` (`postgres:16-alpine` en el puerto `5432`) y espera a que el servicio informe estado saludable (`--wait`).

### 2.5 Generar cliente Prisma, aplicar migraciones y cargar la semilla

```bash
pnpm bd:generar
pnpm bd:desplegar
pnpm semilla
```

Salida esperada de la semilla (es **idempotente**, puede ejecutarse varias veces sin duplicar datos):

```text
Semilla ejecutada correctamente: 3 usuarios, 6 categorías, 13 propiedades, 9 revisiones y 1 tipo de cambio oficial.
```

---

## 3. Ejecución local, pruebas y compilación

### Modo desarrollo

```bash
pnpm dev
```

Abre [http://localhost:3000](http://localhost:3000) (redirige automáticamente a `/propiedades`).  
Puedes comprobar el estado de salud en [http://localhost:3000/api/salud](http://localhost:3000/api/salud).

### Pruebas automatizadas y verificaciones de calidad

```bash
pnpm pruebas            # Ejecuta la suite completa de Vitest (22 pruebas)
pnpm tipos              # Verificación estricta de TypeScript (tsc --noEmit)
pnpm lint               # Análisis estático con ESLint
pnpm formato:verificar  # Verifica formato Prettier en todo el proyecto
```

### Compilación y ejecución en modo producción local

```bash
pnpm build
pnpm start
```

### Credenciales de prueba precargadas

| Rol        | Correo                          | Contraseña        |
| ---------- | ------------------------------- | ----------------- |
| Supervisor | `supervisor@inmobiliaria.bo`    | `Supervisor2026!` |
| Agente 1   | `agente.carlos@inmobiliaria.bo` | `Agente2026!`     |
| Agente 2   | `agente.lucia@inmobiliaria.bo`  | `Agente2026!`     |

---

## 4. Despliegue en producción (Vercel + Neon PostgreSQL + Vercel Blob)

El proyecto está desplegado en producción en **[https://inmoandes-bolivia.vercel.app](https://inmoandes-bolivia.vercel.app)** utilizando **Vercel** (Next.js 15), **Neon PostgreSQL** (base de datos gestionada) y **Vercel Blob** (almacenamiento persistente para imágenes subidas).

### 4.1 Conectar el proyecto e instalar recursos con Vercel CLI

```bash
npm install -g vercel
vercel login
vercel link --yes --project inmoandes-bolivia
vercel git connect --yes
```

Provisiona la base de datos gestionada **Neon PostgreSQL** y el almacén de objetos **Vercel Blob** (ambos inyectan automáticamente `DATABASE_URL`, `DATABASE_URL_UNPOOLED` y `BLOB_READ_WRITE_TOKEN` en Vercel):

```bash
vercel integration accept-terms neon --yes
vercel integration add neon --name inmoandes-postgres --no-env-pull
vercel blob create-store inmoandes-imagenes --access public --yes --environment production --environment preview
```

### 4.2 Configurar variables de entorno en Vercel

```bash
openssl rand -hex 32 | tr -d "\n" | vercel env add SECRETO_SESION --environment production,preview --sensitive --force --yes
vercel env add DURACION_SESION_HORAS --environment production,preview --value "8" --no-sensitive --force --yes
vercel env add URL_API_TIPO_CAMBIO --environment production,preview --value "https://apibcb.cucu.bo/api/v1/tc/oficial" --no-sensitive --force --yes
vercel env add TIMEOUT_API_TIPO_CAMBIO_MS --environment production,preview --value "5000" --no-sensitive --force --yes
vercel env add DIRECTORIO_SUBIDAS --environment production,preview --value "/tmp/inmoandes-imagenes" --no-sensitive --force --yes
vercel env add TAMANO_MAXIMO_IMAGEN_MB --environment production,preview --value "5" --no-sensitive --force --yes
vercel env add URL_PUBLICA_APLICACION --environment production,preview --value "https://inmoandes-bolivia.vercel.app" --no-sensitive --force --yes
```

### 4.3 Compilación, migraciones y semilla automática (`vercel.json`)

El archivo [`vercel.json`](./vercel.json) define `"buildCommand": "pnpm desplegar:vercel"`, que en cada despliegue ejecuta automáticamente:

1. `prisma generate`
2. `prisma migrate deploy` (usando `DATABASE_URL_UNPOOLED` sobre Neon PostgreSQL)
3. `tsx prisma/semilla.ts --si-vacio` (puebla usuarios, categorías, propiedades y cotización inicial **únicamente** si la base está vacía, evitando sobrescribir cambios posteriores en producción)
4. `next build`

Para lanzar el despliegue a producción:

```bash
vercel deploy --prod --yes
```

### 4.4 Verificación posterior al despliegue

- Salud de la aplicación: `GET https://inmoandes-bolivia.vercel.app/api/salud` → `HTTP 200` (`production`).
- Catálogo público: `https://inmoandes-bolivia.vercel.app/propiedades`.
- Tipo de cambio desde servidor: `GET https://inmoandes-bolivia.vercel.app/api/tipo-cambio`.
- Inicio de sesión (`HttpOnly`, `Secure`, `SameSite=Lax`): `https://inmoandes-bolivia.vercel.app/ingresar`.

---

## 5. Scripts disponibles (`package.json`)

| Script                   | Acción                                                                 |
| ------------------------ | ---------------------------------------------------------------------- |
| `pnpm dev`               | Servidor Next.js en desarrollo                                         |
| `pnpm build`             | Genera Prisma Client y compila la aplicación de producción             |
| `pnpm start`             | Inicia el servidor compilado de producción                             |
| `pnpm pruebas`           | Ejecuta la suite de pruebas automatizadas con Vitest                   |
| `pnpm tipos`             | Verifica tipos TypeScript sin emitir archivos                          |
| `pnpm lint`              | Ejecuta ESLint sobre todo el repositorio                               |
| `pnpm formato`           | Formatea todo el repositorio con Prettier                              |
| `pnpm formato:verificar` | Comprueba cumplimiento de formato sin modificar archivos               |
| `pnpm bd:subir`          | Levanta PostgreSQL local con Docker Compose                            |
| `pnpm bd:bajar`          | Detiene y elimina el contenedor local de PostgreSQL                    |
| `pnpm bd:generar`        | Regenera `@prisma/client` desde `prisma/schema.prisma`                 |
| `pnpm bd:migrar`         | Crea y aplica migraciones en desarrollo                                |
| `pnpm bd:desplegar`      | Aplica migraciones pendientes (ideal para CI/producción)               |
| `pnpm bd:reiniciar`      | Reinicia la base local aplicando migraciones desde cero                |
| `pnpm semilla`           | Ejecuta `prisma/semilla.ts` (idempotente)                              |
| `pnpm semilla:inicial`   | Ejecuta la semilla solo si la tabla `usuarios` está vacía              |
| `pnpm desplegar:vercel`  | Flujo completo de producción (generar, migrar, semilla inicial, build) |

---

## 6. Solución de problemas comunes

| Síntoma                                                               | Causa probable                                                      | Solución                                                                                                                                                          |
| --------------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Error al arrancar: `SECRETO_SESION debe tener al menos 32 caracteres` | `.env` sin configurar o secreto muy corto                           | Copia `.env.ejemplo` a `.env` y genera un valor con `openssl rand -hex 32`.                                                                                       |
| `Can't reach database server at localhost:5432`                       | PostgreSQL de Docker no iniciado o puerto ocupado                   | Ejecuta `pnpm bd:subir` y verifica con `docker ps`. Si el puerto 5432 está ocupado, detén el servicio conflictivo o ajusta `docker-compose.yml` y `DATABASE_URL`. |
| `pnpm` bloquea scripts de Prisma (`Ignored build scripts`)            | Instalación antigua sin `pnpm-workspace.yaml`                       | Asegúrate de usar `pnpm >= 10` dentro del repo actualizado (`pnpm install`).                                                                                      |
| Al subir una imagen devuelve `400` (`archivo no coincide`)            | Archivo SVG, corrupto o con extensión falsa                         | Sube únicamente imágenes reales JPEG, PNG o WebP de hasta 5 MB.                                                                                                   |
| Error `503` al consultar tipo de cambio                               | `apibcb.cucu.bo` inaccesible y tabla `tipos_cambio_oficiales` vacía | Ejecuta `pnpm semilla` para contar con respaldo histórico o verifica conectividad saliente HTTPS.                                                                 |
| Detener la base de datos local al finalizar                           | Contenedor activo en segundo plano                                  | Ejecuta `pnpm bd:bajar` (agrega `-v` si deseas borrar también el volumen local).                                                                                  |
