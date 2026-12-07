# Matriz de Trazabilidad de Requisitos

Documento vivo actualizado al cierre de cada fase del proyecto **Portal Inmobiliario Full Stack**.

Leyenda de estados:

- ⬜ Pendiente
- 🔄 En curso
- ✅ Completado y verificado

| ID    | Requisito                                     | Fase    | Evidencia                                                                                                                                                                                         | Estado |
| ----- | --------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| RF-01 | CRUD de propiedades con UI                    | 4, 7    | Pendiente de implementación                                                                                                                                                                       | ⬜     |
| RF-02 | Portal público (listado y detalle)            | 6       | Pendiente de implementación                                                                                                                                                                       | ⬜     |
| RF-03 | Búsqueda por texto (título)                   | 4, 6    | Pendiente de implementación                                                                                                                                                                       | ⬜     |
| RF-04 | Autenticación y roles; CRUD protegido         | 3, 4    | Fase 3: login JWT en cookie HttpOnly, middleware + `exigirSesion()`/`exigirRol()`; CRUD en Fase 4                                                                                                 | 🔄     |
| RF-05 | Validación y errores en front y back          | 4, 7, 8 | Fase 1 + Fase 3: `esquemaIngreso` Zod compartido en `/ingresar` y `/api/autenticacion/ingresar`                                                                                                   | 🔄     |
| RF-06 | Migraciones y seeders                         | 2       | Migración inicial `20261207194140_inicial` aplicada desde cero y semilla idempotente (`prisma/semilla.ts`) verificada en doble ejecución (3 usuarios, 6 categorías, 13 propiedades, 9 revisiones) | ✅     |
| RF-07 | Tipo de cambio desde servidor y precio en Bs  | 5       | Pendiente de implementación                                                                                                                                                                       | ⬜     |
| RF-08 | Roles Agente/Supervisor, sin registro público | 3       | Roles `AGENTE` y `SUPERVISOR` con login correo/contraseña, bloqueo 403 entre paneles, sin ninguna ruta ni pantalla de registro público                                                            | ✅     |
| RF-09 | Estados y flujo de revisión                   | 4, 7    | Pendiente de implementación                                                                                                                                                                       | ⬜     |
| RF-10 | Solo APROBADAS en portal público              | 4, 6    | Pendiente de implementación                                                                                                                                                                       | ⬜     |
| RF-11 | Fecha de publicación al aprobar               | 4       | Pendiente de implementación                                                                                                                                                                       | ⬜     |
| RF-12 | Imagen principal (archivo o URL)              | 4, 7    | Pendiente de implementación                                                                                                                                                                       | ⬜     |
| NF-01 | Seguridad básica (sesión, validación, rutas)  | 3, 8    | Fase 1 + Fase 3: JWT HS256 (`jose`), cookie HttpOnly/SameSite=Lax/Secure, hash `bcryptjs` (costo 12), límite de intentos, protección de `/panel/**` con 403 por rol                               | 🔄     |
| NF-02 | Diagrama ER                                   | 2       | `documentacion/diagrama-er.md` (Mermaid) y `documentacion/diagrama-er.svg` consistentes con `prisma/schema.prisma`                                                                                | ✅     |
| NF-03 | Convención de commits                         | todas   | Conventional Commits en español aplicados en Fases 0 a 3                                                                                                                                          | 🔄     |
| NF-04 | README.md completo (incl. uso de IA)          | 10      | Pendiente de redacción final                                                                                                                                                                      | ⬜     |
| NF-05 | INSTALL.md verificado                         | 10      | Pendiente de redacción y prueba limpia                                                                                                                                                            | ⬜     |
| NF-06 | Despliegue con URL pública                    | 11      | Plataforma definida: Railway (PostgreSQL gestionado + volumen persistente)                                                                                                                        | ⬜     |
| NF-07 | Todo en español                               | todas   | Código, rutas (`/ingresar`, `/panel/*`, `/api/autenticacion/*`), mensajes, esquema BD y commits 100% en español (Fases 0-3)                                                                       | 🔄     |
| NF-08 | Skill de diseño aplicada                      | 0, 6, 7 | Aplicada en `/ingresar` (Fase 3: `autofill-sign-in-form`, `accessible-error-announcement`, `required-field-feedback`, `typography`, `color`); pendiente Fases 6 y 7                               | 🔄     |
