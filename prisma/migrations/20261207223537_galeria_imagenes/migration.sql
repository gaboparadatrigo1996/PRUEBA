-- CreateTable
CREATE TABLE "imagenes_propiedad" (
    "id" UUID NOT NULL,
    "propiedad_id" UUID NOT NULL,
    "url" VARCHAR(500) NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "imagenes_propiedad_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_imagenes_propiedad_orden" ON "imagenes_propiedad"("propiedad_id", "orden");

-- AddForeignKey
ALTER TABLE "imagenes_propiedad" ADD CONSTRAINT "imagenes_propiedad_propiedad_id_fkey" FOREIGN KEY ("propiedad_id") REFERENCES "propiedades"("id") ON DELETE CASCADE ON UPDATE CASCADE;
