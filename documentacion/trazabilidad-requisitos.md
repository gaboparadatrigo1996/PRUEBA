# Matriz de Trazabilidad de Requisitos

Documento vivo actualizado al cierre de cada fase del proyecto **Portal Inmobiliario Full Stack**.

Leyenda de estados:

- ⬜ Pendiente
- 🔄 En curso
- ✅ Completado y verificado

| ID    | Requisito                                     | Fase    | Evidencia                                                                                                                                                                                           | Estado |
| ----- | --------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| RF-01 | CRUD de propiedades con UI                    | 4, 7    | API REST completa (Fase 4) e interfaz del Agente (Fase 7: `/panel/agente`, `/panel/agente/nueva`, `/panel/agente/[id]/editar`, eliminación con `<dialog>` nativo y flujo E2E verificado)            | ✅     |
| RF-02 | Portal público (listado y detalle)            | 6       | Rutas `/propiedades` (listado con tarjetas, precios USD/Bs, categoría, agente y paginación) y `/propiedades/[id]` (detalle completo, SEO dinámico, 404 propio y skeletons) verificadas sin sesión   | ✅     |
| RF-03 | Búsqueda por texto (título)                   | 4, 6    | API `GET /api/propiedades/publicas?busqueda=` e interfaz `FiltrosCatalogoPublico` con parámetros URL compartibles, filtro por categoría y estado vacío verificados                                  | ✅     |
| RF-04 | Autenticación y roles; CRUD protegido         | 3, 4    | Fases 3 y 4: JWT HttpOnly, middleware + `exigirRol()` en cada handler, 401/403 y prevención de IDOR verificados con pruebas HTTP reales                                                             | ✅     |
| RF-05 | Validación y errores en front y back          | 4, 7, 8 | Esquemas Zod compartidos en login, propiedades y revisiones + manejo centralizado sin fuga de trazas + casos límite cubiertos por pruebas automatizadas (`pnpm pruebas`)                            | ✅     |
| RF-06 | Migraciones y seeders                         | 2       | Migración inicial `20261207194140_inicial` aplicada desde cero y semilla idempotente (`prisma/semilla.ts`) verificada en doble ejecución (3 usuarios, 6 categorías, 13 propiedades, 9 revisiones)   | ✅     |
| RF-07 | Tipo de cambio desde servidor y precio en Bs  | 5       | Consumo exclusivo en servidor de `apibcb.cucu.bo` con Zod (`src/validaciones/tipo-cambio.ts`), timeout, reintento, respaldo en BD/503, `GET /api/tipo-cambio` y cálculo exacto `Decimal` verificado | ✅     |
| RF-08 | Roles Agente/Supervisor, sin registro público | 3       | Roles `AGENTE` y `SUPERVISOR` con login correo/contraseña, bloqueo 403 entre paneles, sin ninguna ruta ni pantalla de registro público                                                              | ✅     |
| RF-09 | Estados y flujo de revisión                   | 4, 7    | Máquina de estados estricta + paneles de Agente y Supervisor (`/panel/supervisor`, `/panel/supervisor/[id]`, historial y observaciones destacadas en `DEVUELTA`) verificados de extremo a extremo   | ✅     |
| RF-10 | Solo APROBADAS en portal público              | 4, 6    | Backend (`/api/propiedades/publicas`) e interfaz (`/propiedades` y `/propiedades/[id]`) filtran estrictamente `APROBADA`; propiedades en `BORRADOR`/`EN_REVISION`/`DEVUELTA` devuelven 404          | ✅     |
| RF-11 | Fecha de publicación al aprobar               | 4       | `fecha_publicacion` nula al crear/devolver y asignada exclusivamente en servidor dentro de `aprobarPropiedadPorSupervisor` (`POST /api/revisiones/[id]/aprobar`)                                    | ✅     |
| RF-12 | Imagen principal (archivo o URL)              | 4, 7    | Subida validada por magic bytes (`/api/archivos/subir`) o URL HTTPS en `FormularioPropiedad` con selector dual, vista previa inmediata y marcador alternativo elegante                              | ✅     |
| NF-01 | Seguridad básica (sesión, validación, rutas)  | 3, 8    | Auditoría completa en `documentacion/auditoria-seguridad-calidad.md`: JWT HttpOnly, roles en servidor, anti-IDOR, CSP (`connect-src 'self'`), CSRF `Origin`, magic bytes y 0 secretos en Git        | ✅     |
| NF-02 | Diagrama ER                                   | 2       | `documentacion/diagrama-er.md` (Mermaid) y `documentacion/diagrama-er.svg` consistentes con `prisma/schema.prisma`                                                                                  | ✅     |
| NF-03 | Convención de commits                         | todas   | Conventional Commits en español aplicados de forma atómica en Fases 0 a 11 y publicados en `https://github.com/gaboparadatrigo1996/PRUEBA`                                                          | ✅     |
| NF-04 | README.md completo (incl. uso de IA)          | 10, 11  | `README.md` completo con URL pública, repositorio, capturas, roles, credenciales, justificación técnica, arquitectura, ER, seguridad, API BCB, uso honesto de IA y mejoras futuras                  | ✅     |
| NF-05 | INSTALL.md verificado                         | 10, 11  | `INSTALL.md` redactado con pasos locales verificados en clonado limpio (Fase 9), despliegue real en Vercel + Neon + Blob (Fase 11) y solución de problemas                                          | ✅     |
| NF-06 | Despliegue con URL pública                    | 11      | Desplegado en producción HTTPS en `https://inmoandes-bolivia.vercel.app` (Vercel + Neon PostgreSQL + Vercel Blob), migraciones/semilla aplicadas y flujo completo verificado en vivo                | ✅     |
| NF-07 | Todo en español                               | todas   | Auditoría exhaustiva en Fase 9 confirmó rutas, tablas, columnas, enums, archivos, pruebas, mensajes y comentarios 100% en español (excepto identificadores obligatorios de Next.js/Prisma/estándar) | ✅     |
| NF-08 | Skill de diseño aplicada                      | 0, 6, 7 | `modern-web-guidance` instalada en Fase 0 y aplicada en `/ingresar` (Fase 3), portal público (Fase 6), paneles (Fase 7) y pulido de accesibilidad/LCP (Fase 9)                                      | ✅     |
