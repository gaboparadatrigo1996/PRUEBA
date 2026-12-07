-- CreateEnum
CREATE TYPE "rol_usuario" AS ENUM ('AGENTE', 'SUPERVISOR');

-- CreateEnum
CREATE TYPE "estado_propiedad" AS ENUM ('BORRADOR', 'EN_REVISION', 'DEVUELTA', 'APROBADA');

-- CreateEnum
CREATE TYPE "decision_revision" AS ENUM ('APROBADA', 'DEVUELTA');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" UUID NOT NULL,
    "nombre_completo" VARCHAR(120) NOT NULL,
    "correo" VARCHAR(180) NOT NULL,
    "contrasena_hash" VARCHAR(255) NOT NULL,
    "rol" "rol_usuario" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categorias" (
    "id" UUID NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "descripcion" VARCHAR(255),
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categorias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "propiedades" (
    "id" UUID NOT NULL,
    "titulo" VARCHAR(180) NOT NULL,
    "imagen_principal" VARCHAR(500),
    "fecha_publicacion" TIMESTAMP(3),
    "ciudad" VARCHAR(100) NOT NULL,
    "zona" VARCHAR(120) NOT NULL,
    "agente_id" UUID NOT NULL,
    "descripcion" TEXT NOT NULL,
    "categoria_id" UUID NOT NULL,
    "precio_usd" DECIMAL(14,2) NOT NULL,
    "tipo_cambio_aplicado" DECIMAL(10,4) NOT NULL,
    "precio_bob" DECIMAL(16,2) NOT NULL,
    "fecha_tipo_cambio" TIMESTAMP(3) NOT NULL,
    "estado" "estado_propiedad" NOT NULL DEFAULT 'BORRADOR',
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "propiedades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "revisiones" (
    "id" UUID NOT NULL,
    "propiedad_id" UUID NOT NULL,
    "supervisor_id" UUID NOT NULL,
    "decision" "decision_revision" NOT NULL,
    "observaciones" TEXT,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "revisiones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tipos_cambio_oficiales" (
    "id" UUID NOT NULL,
    "valor_venta" DECIMAL(10,4) NOT NULL,
    "valor_compra" DECIMAL(10,4),
    "fecha_referencia" TIMESTAMP(3) NOT NULL,
    "fuente" VARCHAR(120) NOT NULL DEFAULT 'BCB - apibcb.cucu.bo',
    "consultado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tipos_cambio_oficiales_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_correo_key" ON "usuarios"("correo");

-- CreateIndex
CREATE INDEX "idx_usuarios_rol" ON "usuarios"("rol");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_nombre_key" ON "categorias"("nombre");

-- CreateIndex
CREATE INDEX "idx_propiedades_estado" ON "propiedades"("estado");

-- CreateIndex
CREATE INDEX "idx_propiedades_agente_id" ON "propiedades"("agente_id");

-- CreateIndex
CREATE INDEX "idx_propiedades_categoria_id" ON "propiedades"("categoria_id");

-- CreateIndex
CREATE INDEX "idx_propiedades_titulo" ON "propiedades"("titulo");

-- CreateIndex
CREATE INDEX "idx_propiedades_estado_fecha_publicacion" ON "propiedades"("estado", "fecha_publicacion");

-- CreateIndex
CREATE INDEX "idx_revisiones_propiedad_id" ON "revisiones"("propiedad_id");

-- CreateIndex
CREATE INDEX "idx_revisiones_supervisor_id" ON "revisiones"("supervisor_id");

-- CreateIndex
CREATE INDEX "idx_revisiones_creado_en" ON "revisiones"("creado_en");

-- CreateIndex
CREATE INDEX "idx_tipos_cambio_consultado_en" ON "tipos_cambio_oficiales"("consultado_en");

-- AddForeignKey
ALTER TABLE "propiedades" ADD CONSTRAINT "propiedades_agente_id_fkey" FOREIGN KEY ("agente_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "propiedades" ADD CONSTRAINT "propiedades_categoria_id_fkey" FOREIGN KEY ("categoria_id") REFERENCES "categorias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revisiones" ADD CONSTRAINT "revisiones_propiedad_id_fkey" FOREIGN KEY ("propiedad_id") REFERENCES "propiedades"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revisiones" ADD CONSTRAINT "revisiones_supervisor_id_fkey" FOREIGN KEY ("supervisor_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
