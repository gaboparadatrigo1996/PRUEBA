# Guía de Instalación, Ejecución y Despliegue — InmoAndes Bolivia

Esta guía detalla los pasos verificados en una **instalación limpia desde cero** para ejecutar el proyecto localmente, correr pruebas, compilarlo y desplegarlo en producción en **Railway**.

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
git clone <URL_DEL_REPOSITORIO> portal-inmobiliario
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

## 4. Despliegue en producción (Railway)

El proyecto está preparado para desplegarse en **Railway** con **PostgreSQL gestionado** y un **Volumen persistente** para las imágenes subidas por los agentes.

### 4.1 Crear proyecto y servicios en Railway

1. Crea un nuevo proyecto en [Railway](https://railway.com) conectado a este repositorio de GitHub (`main`).
2. Agrega el servicio gestionado **PostgreSQL** dentro del mismo proyecto.
3. En el servicio de la aplicación Next.js, adjunta un **Volume** persistente montado en `/data/imagenes`.

### 4.2 Configurar variables de entorno en Railway

Define en el servicio web de Railway:

| Variable                     | Valor recomendado en producción                                    |
| ---------------------------- | ------------------------------------------------------------------ |
| `NODE_ENV`                   | `production`                                                       |
| `DATABASE_URL`               | `${{Postgres.DATABASE_URL}}` (referencia automática al PostgreSQL) |
| `SECRETO_SESION`             | Secreto criptográfico único generado con `openssl rand -hex 32`    |
| `DURACION_SESION_HORAS`      | `8`                                                                |
| `URL_API_TIPO_CAMBIO`        | `https://apibcb.cucu.bo/api/v1/tc/oficial`                         |
| `TIMEOUT_API_TIPO_CAMBIO_MS` | `5000`                                                             |
| `DIRECTORIO_SUBIDAS`         | `/data/imagenes` (ruta del volumen persistente)                    |
| `TAMANO_MAXIMO_IMAGEN_MB`    | `5`                                                                |
| `URL_PUBLICA_APLICACION`     | `https://<tu-dominio>.up.railway.app`                              |

### 4.3 Comandos de compilación, migración y arranque

- **Build Command:** `pnpm build` (ejecuta `prisma generate && next build`)
- **Pre-Deploy / Start Command:**
  ```bash
  pnpm bd:desplegar && pnpm start
  ```
- **Healthcheck Path:** `/api/salud`

### 4.4 Ejecutar la semilla inicial en producción (una sola vez)

Desde Railway CLI (o la consola del servicio):

```bash
railway run pnpm semilla
```

---

## 5. Scripts disponibles (`package.json`)

| Script                   | Acción                                                     |
| ------------------------ | ---------------------------------------------------------- |
| `pnpm dev`               | Servidor Next.js en desarrollo                             |
| `pnpm build`             | Genera Prisma Client y compila la aplicación de producción |
| `pnpm start`             | Inicia el servidor compilado de producción                 |
| `pnpm pruebas`           | Ejecuta la suite de pruebas automatizadas con Vitest       |
| `pnpm tipos`             | Verifica tipos TypeScript sin emitir archivos              |
| `pnpm lint`              | Ejecuta ESLint sobre todo el repositorio                   |
| `pnpm formato`           | Formatea todo el repositorio con Prettier                  |
| `pnpm formato:verificar` | Comprueba cumplimiento de formato sin modificar archivos   |
| `pnpm bd:subir`          | Levanta PostgreSQL local con Docker Compose                |
| `pnpm bd:bajar`          | Detiene y elimina el contenedor local de PostgreSQL        |
| `pnpm bd:generar`        | Regenera `@prisma/client` desde `prisma/schema.prisma`     |
| `pnpm bd:migrar`         | Crea y aplica migraciones en desarrollo                    |
| `pnpm bd:desplegar`      | Aplica migraciones pendientes (ideal para CI/producción)   |
| `pnpm bd:reiniciar`      | Reinicia la base local aplicando migraciones desde cero    |
| `pnpm semilla`           | Ejecuta `prisma/semilla.ts` (idempotente)                  |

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
