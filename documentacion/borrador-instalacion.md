# Borrador de Pasos de Instalación Limpia (base para `INSTALL.md` — Fase 10)

Este documento registra los pasos exactos probados durante la **Fase 9** mediante un clonado limpio en una carpeta nueva, los cuales servirán de base verificada para redactar `INSTALL.md` en la Fase 10.

## Requisitos previos

- **Node.js** `>= 20.9.0` (recomendado LTS 20/22 o superior)
- **pnpm** `>= 10.0.0` (proyecto fijado en `pnpm@12.26.0`)
- **Docker** y **Docker Compose** (o una instancia local de PostgreSQL 16)
- **Git**

## Pasos de instalación local desde cero

1. **Clonar el repositorio e ingresar al directorio:**

   ```bash
   git clone <URL_DEL_REPOSITORIO> portal-inmobiliario
   cd portal-inmobiliario
   ```

2. **Instalar dependencias:**

   ```bash
   pnpm install --frozen-lockfile
   ```

3. **Configurar variables de entorno:**

   ```bash
   cp .env.ejemplo .env
   ```

   Edita `SECRETO_SESION` con una cadena aleatoria de al menos 32 caracteres (por ejemplo `openssl rand -hex 32`).

4. **Levantar PostgreSQL local con Docker Compose:**

   ```bash
   pnpm bd:subir
   ```

5. **Generar el cliente Prisma, aplicar migraciones y poblar datos iniciales (semilla):**

   ```bash
   pnpm bd:generar
   pnpm bd:desplegar
   pnpm semilla
   ```

6. **Verificar pruebas y compilación:**

   ```bash
   pnpm pruebas
   pnpm build
   ```

7. **Iniciar la aplicación:**
   - Desarrollo: `pnpm dev`
   - Producción local: `pnpm start`
   - Abrir `http://localhost:3000` (redirige automáticamente a `/propiedades`) y comprobar `/api/salud`.
