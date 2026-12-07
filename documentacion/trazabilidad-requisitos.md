# Matriz de Trazabilidad de Requisitos

Documento vivo actualizado al cierre de cada fase del proyecto **Portal Inmobiliario Full Stack**.

Leyenda de estados:

- ⬜ Pendiente
- 🔄 En curso
- ✅ Completado y verificado

| ID    | Requisito                                     | Fase    | Evidencia                                                                                                                                                                                           | Estado |
| ----- | --------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| RF-01 | CRUD de propiedades con UI                    | 4, 7    | Fase 4: API REST completa (`GET/POST /api/propiedades`, `GET/PUT/DELETE /api/propiedades/[id]`) probada con `curl`; UI en Fase 7                                                                    | 🔄     |
| RF-02 | Portal público (listado y detalle)            | 6       | Pendiente de implementación (API pública lista desde Fase 4)                                                                                                                                        | ⬜     |
| RF-03 | Búsqueda por texto (título)                   | 4, 6    | Fase 4: `?busqueda=` por título, ciudad y zona + filtro por categoría y paginación en `GET /api/propiedades/publicas`; UI en Fase 6                                                                 | 🔄     |
| RF-04 | Autenticación y roles; CRUD protegido         | 3, 4    | Fases 3 y 4: JWT HttpOnly, middleware + `exigirRol()` en cada handler, 401/403 y prevención de IDOR verificados con pruebas HTTP reales                                                             | ✅     |
| RF-05 | Validación y errores en front y back          | 4, 7, 8 | Fases 1, 3 y 4: esquemas Zod en `src/validaciones/` aplicados a todos los endpoints (`body`, `params`, `query`) y login; formularios completos y auditoría en Fases 7-8                             | 🔄     |
| RF-06 | Migraciones y seeders                         | 2       | Migración inicial `20261207194140_inicial` aplicada desde cero y semilla idempotente (`prisma/semilla.ts`) verificada en doble ejecución (3 usuarios, 6 categorías, 13 propiedades, 9 revisiones)   | ✅     |
| RF-07 | Tipo de cambio desde servidor y precio en Bs  | 5       | Consumo exclusivo en servidor de `apibcb.cucu.bo` con Zod (`src/validaciones/tipo-cambio.ts`), timeout, reintento, respaldo en BD/503, `GET /api/tipo-cambio` y cálculo exacto `Decimal` verificado | ✅     |
| RF-08 | Roles Agente/Supervisor, sin registro público | 3       | Roles `AGENTE` y `SUPERVISOR` con login correo/contraseña, bloqueo 403 entre paneles, sin ninguna ruta ni pantalla de registro público                                                              | ✅     |
| RF-09 | Estados y flujo de revisión                   | 4, 7    | Fase 4: máquina de estados estricta (`src/librerias/maquina-estados.ts`) y endpoints `enviar-revision`, `aprobar`, `devolver`, `pendientes` e `historial` con transacciones atómicas; UI Fase 7     | 🔄     |
| RF-10 | Solo APROBADAS en portal público              | 4, 6    | Fase 4: `/api/propiedades/publicas` y `[id]` filtran `estado = APROBADA` (404 para cualquier otro estado); interfaz en Fase 6                                                                       | 🔄     |
| RF-11 | Fecha de publicación al aprobar               | 4       | `fecha_publicacion` nula al crear/devolver y asignada exclusivamente en servidor dentro de `aprobarPropiedadPorSupervisor` (`POST /api/revisiones/[id]/aprobar`)                                    | ✅     |
| RF-12 | Imagen principal (archivo o URL)              | 4, 7    | Fase 4: validación de URL HTTPS y subida segura (`/api/archivos/subir` con magic bytes JPEG/PNG/WebP + `/api/archivos/[nombre]` anti Path Traversal); UI en Fase 7                                  | 🔄     |
| NF-01 | Seguridad básica (sesión, validación, rutas)  | 3, 8    | Fases 1, 3 y 4: JWT HttpOnly, roles en servidor, prevención IDOR, validación Zod, magic bytes en archivos y cabeceras HTTP; auditoría integral en Fase 8                                            | 🔄     |
| NF-02 | Diagrama ER                                   | 2       | `documentacion/diagrama-er.md` (Mermaid) y `documentacion/diagrama-er.svg` consistentes con `prisma/schema.prisma`                                                                                  | ✅     |
| NF-03 | Convención de commits                         | todas   | Conventional Commits en español aplicados en Fases 0 a 5                                                                                                                                            | 🔄     |
| NF-04 | README.md completo (incl. uso de IA)          | 10      | Pendiente de redacción final                                                                                                                                                                        | ⬜     |
| NF-05 | INSTALL.md verificado                         | 10      | Pendiente de redacción y prueba limpia                                                                                                                                                              | ⬜     |
| NF-06 | Despliegue con URL pública                    | 11      | Plataforma definida: Railway (PostgreSQL gestionado + volumen persistente)                                                                                                                          | ⬜     |
| NF-07 | Todo en español                               | todas   | Rutas API (`/api/propiedades/*`, `/api/revisiones/*`, `/api/archivos/*`), servicios, repositorios, validaciones, errores y commits 100% en español (Fases 0-4)                                      | 🔄     |
| NF-08 | Skill de diseño aplicada                      | 0, 6, 7 | Aplicada en `/ingresar` (Fase 3: `autofill-sign-in-form`, `accessible-error-announcement`, `required-field-feedback`, `typography`, `color`); pendiente Fases 6 y 7                                 | 🔄     |
