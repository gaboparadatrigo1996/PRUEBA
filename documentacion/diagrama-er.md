# Diagrama Entidad-Relación (ER) — Portal Inmobiliario

Este diagrama refleja con exactitud el esquema PostgreSQL definido en [`prisma/schema.prisma`](../prisma/schema.prisma) (todas las tablas, columnas y tipos `enum` están en español y en `snake_case`).

Versión vectorial exportada: [`documentacion/diagrama-er.svg`](./diagrama-er.svg)

```mermaid
erDiagram
    usuarios {
        uuid id PK
        varchar nombre_completo
        varchar correo UK
        varchar telefono "nullable (WhatsApp / llamada)"
        varchar contrasena_hash
        rol_usuario rol "AGENTE | SUPERVISOR"
        boolean activo
        timestamp creado_en
        timestamp actualizado_en
    }

    categorias {
        uuid id PK
        varchar nombre UK
        varchar descripcion "nullable"
        timestamp creado_en
        timestamp actualizado_en
    }

    propiedades {
        uuid id PK
        varchar titulo
        varchar imagen_principal "nullable"
        timestamp fecha_publicacion "nullable (se asigna al aprobar)"
        varchar ciudad
        varchar zona
        uuid agente_id FK
        text descripcion
        uuid categoria_id FK
        decimal precio_usd "DECIMAL(14,2)"
        decimal tipo_cambio_aplicado "DECIMAL(10,4)"
        decimal precio_bob "DECIMAL(16,2)"
        timestamp fecha_tipo_cambio
        estado_propiedad estado "BORRADOR | EN_REVISION | DEVUELTA | APROBADA"
        timestamp creado_en
        timestamp actualizado_en
    }

    revisiones {
        uuid id PK
        uuid propiedad_id FK
        uuid supervisor_id FK
        decision_revision decision "APROBADA | DEVUELTA"
        text observaciones "nullable al aprobar, obligatorio al devolver"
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
        decimal valor_venta "DECIMAL(10,4)"
        decimal valor_compra "DECIMAL(10,4) nullable"
        timestamp fecha_referencia
        varchar fuente
        timestamp consultado_en
    }

    usuarios ||--o{ propiedades : "registra (agente_id)"
    categorias ||--o{ propiedades : "clasifica (categoria_id)"
    propiedades ||--o{ revisiones : "acumula historial (propiedad_id)"
    propiedades ||--o{ imagenes_propiedad : "galeria adicional (propiedad_id)"
    usuarios ||--o{ revisiones : "dictamina (supervisor_id)"
```

## Decisiones de modelado e integridad

1. **Tipos monetarios exactos (`DECIMAL`):** `precio_usd` (`DECIMAL(14,2)`), `tipo_cambio_aplicado` (`DECIMAL(10,4)`) y `precio_bob` (`DECIMAL(16,2)`) nunca usan `FLOAT` para garantizar precisión financiera exacta.
2. **Instantánea financiera + respaldo histórico:** cada propiedad guarda el `tipo_cambio_aplicado`, `precio_bob` y `fecha_tipo_cambio` usados al crearse (o actualizar su precio USD). Además, `tipos_cambio_oficiales` persiste las consultas oficiales a `apibcb.cucu.bo` para servir como respaldo ante una caída temporal del servicio externo.
3. **Integridad referencial:**
   - `propiedades.agente_id → usuarios.id` (`ON DELETE RESTRICT`)
   - `propiedades.categoria_id → categorias.id` (`ON DELETE RESTRICT`)
   - `revisiones.propiedad_id → propiedades.id` (`ON DELETE CASCADE`, permite eliminar borradores/devueltas con historial previo sin violar integridad)
   - `revisiones.supervisor_id → usuarios.id` (`ON DELETE RESTRICT`)
4. **Índices estratégicos:**
   - `usuarios`: `idx_usuarios_rol` (`rol`) y restricción única en `correo`.
   - `propiedades`: `idx_propiedades_estado`, `idx_propiedades_agente_id`, `idx_propiedades_categoria_id`, `idx_propiedades_titulo` y compuesto `idx_propiedades_estado_fecha_publicacion` para el listado público ordenado.
   - `revisiones`: `idx_revisiones_propiedad_id`, `idx_revisiones_supervisor_id`, `idx_revisiones_creado_en`.
   - `tipos_cambio_oficiales`: `idx_tipos_cambio_consultado_en` para recuperar rápidamente la cotización oficial más reciente.
