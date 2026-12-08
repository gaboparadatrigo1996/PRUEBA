import { NOMBRE_COOKIE_SESION } from '@/librerias/cookies';

/**
 * Especificación OpenAPI 3.0.3 completa del Portal Inmobiliario InmoAndes Bolivia.
 * Documenta todos los endpoints públicos, de agente y de supervisor con sus esquemas y códigos HTTP.
 */
export function construirEspecificacionOpenApi() {
  return {
    openapi: '3.0.3',
    info: {
      title: 'API REST — InmoAndes Bolivia',
      version: '1.0.0',
      description:
        'Documentación interactiva OpenAPI del Portal Inmobiliario InmoAndes Bolivia. Incluye catálogo público de propiedades aprobadas, conversión oficial USD/BOB vía Banco Central de Bolivia (BCB), flujo editorial completo de Agente y Supervisor, gestión de categorías, carga segura de fotografías y administración interna de equipo.',
    },
    servers: [
      {
        url: '/',
        description: 'Servidor activo actual (entorno local o producción)',
      },
    ],
    tags: [
      { name: 'Sistema', description: 'Verificación de estado y salud del servicio.' },
      {
        name: 'Autenticación',
        description: 'Inicio y cierre de sesión con token JWT en cookie HttpOnly.',
      },
      {
        name: 'Catálogo público',
        description: 'Consulta pública de propiedades aprobadas y detalle verificado.',
      },
      {
        name: 'Tipo de cambio BCB',
        description: 'Consulta oficial del tipo de cambio USD/BOB resuelto en servidor.',
      },
      {
        name: 'Categorías',
        description: 'Listado público y administración CRUD exclusiva del Supervisor.',
      },
      {
        name: 'Propiedades (Agente)',
        description: 'Gestión de cartera propia del agente y envío a revisión editorial.',
      },
      {
        name: 'Archivos e imágenes',
        description: 'Carga segura validada por magic bytes y servido de fotografías.',
      },
      {
        name: 'Revisiones (Supervisor)',
        description: 'Bandeja pendiente, historial auditado, aprobación y devolución.',
      },
      {
        name: 'Equipo y usuarios (Supervisor)',
        description: 'Alta interna de agentes/supervisores, cambio de clave y activación.',
      },
    ],
    components: {
      securitySchemes: {
        cookieSesion: {
          type: 'apiKey',
          in: 'cookie',
          name: NOMBRE_COOKIE_SESION,
          description:
            'Cookie HttpOnly firmada (JWT HS256). Para probar rutas protegidas desde Swagger, inicia sesión primero en POST /api/autenticacion/ingresar o desde /ingresar.',
        },
      },
      schemas: {
        RespuestaError: {
          type: 'object',
          properties: {
            exito: { type: 'boolean', example: false },
            error: {
              type: 'object',
              properties: {
                codigo: { type: 'string', example: 'DATOS_INVALIDOS' },
                mensaje: { type: 'string', example: 'Los datos enviados no son válidos.' },
                detalles: { type: 'object', nullable: true },
              },
            },
          },
        },
        Categoria: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            nombre: { type: 'string', example: 'Departamento' },
            slug: { type: 'string', example: 'departamento' },
            creadoEn: { type: 'string', format: 'date-time' },
          },
        },
        TipoCambioOficial: {
          type: 'object',
          properties: {
            monedaOrigen: { type: 'string', example: 'USD' },
            monedaDestino: { type: 'string', example: 'BOB' },
            valor: { type: 'number', example: 6.96 },
            fuente: { type: 'string', example: 'Banco Central de Bolivia (API oficial)' },
            fechaConsulta: { type: 'string', format: 'date-time' },
            desdeRespaldo: { type: 'boolean', example: false },
          },
        },
        PropiedadPublica: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            titulo: { type: 'string', example: 'Casa minimalista con jardín interior en Calacoto' },
            descripcion: { type: 'string' },
            precioUsd: { type: 'number', example: 285000 },
            precioBob: { type: 'number', example: 1983600 },
            tipoCambioUsado: { type: 'number', example: 6.96 },
            ciudad: { type: 'string', example: 'La Paz' },
            zona: { type: 'string', example: 'Calacoto' },
            imagenPrincipal: { type: 'string', nullable: true },
            imagenesGaleria: { type: 'array', items: { type: 'string' } },
            fechaPublicacion: { type: 'string', format: 'date-time' },
            categoria: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                nombre: { type: 'string' },
                slug: { type: 'string' },
              },
            },
            agente: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                nombreCompleto: { type: 'string' },
                correo: { type: 'string', format: 'email' },
                telefono: { type: 'string', nullable: true, example: '+591 72045618' },
              },
            },
          },
        },
        SolicitudPropiedad: {
          type: 'object',
          required: ['titulo', 'descripcion', 'precioUsd', 'ciudad', 'zona', 'categoriaId'],
          properties: {
            titulo: { type: 'string', minLength: 6, maxLength: 140 },
            descripcion: { type: 'string', minLength: 20, maxLength: 3000 },
            precioUsd: { type: 'number', minimum: 1000, maximum: 50000000, example: 145000 },
            ciudad: { type: 'string', minLength: 2, maxLength: 80, example: 'Santa Cruz' },
            zona: { type: 'string', minLength: 2, maxLength: 100, example: 'Equipetrol' },
            categoriaId: { type: 'string', format: 'uuid' },
            imagenPrincipal: { type: 'string', nullable: true },
            imagenesGaleria: {
              type: 'array',
              maxItems: 6,
              items: { type: 'string' },
            },
            enviarARevision: { type: 'boolean', default: false },
          },
        },
        UsuarioGestion: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            nombreCompleto: { type: 'string', example: 'Valeria Morales Flores' },
            correo: { type: 'string', format: 'email', example: 'agente.valeria@inmobiliaria.bo' },
            telefono: { type: 'string', nullable: true, example: '+591 72045618' },
            rol: { type: 'string', enum: ['AGENTE', 'SUPERVISOR'] },
            activo: { type: 'boolean', example: true },
            creadoEn: { type: 'string', format: 'date-time' },
            totalPropiedades: { type: 'integer', example: 0 },
            totalRevisiones: { type: 'integer', example: 0 },
          },
        },
      },
    },
    paths: {
      '/api/salud': {
        get: {
          tags: ['Sistema'],
          summary: 'Comprobar estado operativo de la aplicación',
          responses: {
            '200': { description: 'Servicio operativo.' },
          },
        },
      },
      '/api/autenticacion/ingresar': {
        post: {
          tags: ['Autenticación'],
          summary: 'Iniciar sesión con correo y contraseña',
          description:
            'Valida credenciales con bcryptjs, aplica límite de intentos y emite una cookie HttpOnly firmada con JWT (HS256).',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['correo', 'contrasena'],
                  properties: {
                    correo: {
                      type: 'string',
                      format: 'email',
                      example: 'usuario@ejemplo.bo',
                    },
                    contrasena: { type: 'string', example: 'TuContrasenaSegura1!' },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Sesión iniciada correctamente (cookie HttpOnly establecida).' },
            '400': {
              description: 'Datos con formato inválido.',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/RespuestaError' } },
              },
            },
            '401': { description: 'Credenciales incorrectas o cuenta desactivada.' },
            '429': { description: 'Demasiados intentos fallidos consecutivos.' },
          },
        },
      },
      '/api/autenticacion/salir': {
        post: {
          tags: ['Autenticación'],
          summary: 'Cerrar sesión actual',
          responses: {
            '200': { description: 'Cookie de sesión eliminada correctamente.' },
          },
        },
      },
      '/api/autenticacion/sesion': {
        get: {
          tags: ['Autenticación'],
          summary: 'Consultar el usuario autenticado vigente',
          security: [{ cookieSesion: [] }],
          responses: {
            '200': { description: 'Datos de sesión actual o `null` si no existe sesión.' },
          },
        },
      },
      '/api/propiedades/publicas': {
        get: {
          tags: ['Catálogo público'],
          summary: 'Listar propiedades aprobadas y publicadas',
          parameters: [
            {
              name: 'busqueda',
              in: 'query',
              schema: { type: 'string' },
              description: 'Texto libre para buscar por título, ciudad o zona.',
            },
            {
              name: 'categoriaId',
              in: 'query',
              schema: { type: 'string', format: 'uuid' },
              description: 'Filtra propiedades por categoría.',
            },
            {
              name: 'pagina',
              in: 'query',
              schema: { type: 'integer', minimum: 1, default: 1 },
            },
            {
              name: 'limite',
              in: 'query',
              schema: { type: 'integer', minimum: 1, maximum: 24, default: 9 },
            },
          ],
          responses: {
            '200': { description: 'Listado paginado de propiedades aprobadas.' },
          },
        },
      },
      '/api/propiedades/publicas/{id}': {
        get: {
          tags: ['Catálogo público'],
          summary: 'Obtener detalle de una propiedad aprobada',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            '200': { description: 'Detalle completo de la propiedad pública.' },
            '404': { description: 'Propiedad no encontrada o aún no aprobada.' },
          },
        },
      },
      '/api/tipo-cambio': {
        get: {
          tags: ['Tipo de cambio BCB'],
          summary: 'Obtener el tipo de cambio oficial vigente USD/BOB',
          description:
            'Resuelve en servidor la cotización oficial del BCB con caché en memoria, reintentos y respaldo persistido en PostgreSQL.',
          responses: {
            '200': { description: 'Tipo de cambio vigente resuelto.' },
            '503': { description: 'Servicio externo no disponible sin respaldo previo.' },
          },
        },
      },
      '/api/categorias': {
        get: {
          tags: ['Categorías'],
          summary: 'Listar categorías inmobiliarias ordenadas alfabéticamente',
          responses: {
            '200': { description: 'Lista de categorías disponibles.' },
          },
        },
        post: {
          tags: ['Categorías'],
          summary: 'Crear una nueva categoría (solo Supervisor)',
          security: [{ cookieSesion: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['nombre'],
                  properties: {
                    nombre: { type: 'string', minLength: 2, maxLength: 60, example: 'Penthouse' },
                  },
                },
              },
            },
          },
          responses: {
            '201': { description: 'Categoría creada correctamente.' },
            '401': { description: 'Sesión requerida.' },
            '403': { description: 'Solo usuarios con rol SUPERVISOR.' },
            '409': { description: 'Ya existe una categoría con ese nombre o slug.' },
          },
        },
      },
      '/api/categorias/{id}': {
        put: {
          tags: ['Categorías'],
          summary: 'Renombrar una categoría existente (solo Supervisor)',
          security: [{ cookieSesion: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['nombre'],
                  properties: {
                    nombre: { type: 'string', minLength: 2, maxLength: 60, example: 'Condominio' },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Categoría actualizada.' },
            '403': { description: 'Permisos insuficientes.' },
            '404': { description: 'Categoría no encontrada.' },
            '409': { description: 'Nombre duplicado.' },
          },
        },
        delete: {
          tags: ['Categorías'],
          summary: 'Eliminar una categoría sin propiedades asociadas (solo Supervisor)',
          security: [{ cookieSesion: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            '200': { description: 'Categoría eliminada.' },
            '403': { description: 'Permisos insuficientes.' },
            '404': { description: 'Categoría no encontrada.' },
            '409': { description: 'No puede eliminarse porque tiene propiedades asociadas.' },
          },
        },
      },
      '/api/propiedades': {
        get: {
          tags: ['Propiedades (Agente)'],
          summary: 'Listar las propiedades del agente autenticado',
          security: [{ cookieSesion: [] }],
          parameters: [
            {
              name: 'estado',
              in: 'query',
              schema: {
                type: 'string',
                enum: ['BORRADOR', 'EN_REVISION', 'DEVUELTA', 'APROBADA'],
              },
            },
          ],
          responses: {
            '200': { description: 'Lista de propiedades propias y conteo por estado.' },
            '401': { description: 'Sesión requerida.' },
            '403': { description: 'Exclusivo para rol AGENTE.' },
          },
        },
        post: {
          tags: ['Propiedades (Agente)'],
          summary: 'Registrar una nueva propiedad (calcula precioBob en servidor)',
          security: [{ cookieSesion: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SolicitudPropiedad' },
              },
            },
          },
          responses: {
            '201': { description: 'Propiedad creada en estado BORRADOR o EN_REVISION.' },
            '400': { description: 'Errores de validación.' },
            '403': { description: 'Exclusivo para rol AGENTE.' },
          },
        },
      },
      '/api/propiedades/{id}': {
        get: {
          tags: ['Propiedades (Agente)'],
          summary: 'Consultar una propiedad propia del agente',
          security: [{ cookieSesion: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            '200': { description: 'Detalle de propiedad.' },
            '403': { description: 'La propiedad pertenece a otro agente.' },
            '404': { description: 'Propiedad no encontrada.' },
          },
        },
        put: {
          tags: ['Propiedades (Agente)'],
          summary: 'Editar propiedad propia en BORRADOR, DEVUELTA o APROBADA',
          description:
            'Actualiza la propiedad del agente dueño. Si estaba APROBADA vuelve automáticamente a BORRADOR (con fechaPublicacion nula) para requerir nueva aprobación de supervisión.',
          security: [{ cookieSesion: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SolicitudPropiedad' },
              },
            },
          },
          responses: {
            '200': { description: 'Propiedad actualizada y precioBob recalculado en servidor.' },
            '403': { description: 'No pertenece al agente autenticado.' },
            '409': { description: 'No editable mientras se encuentra en estado EN_REVISION.' },
          },
        },
        delete: {
          tags: ['Propiedades (Agente)'],
          summary:
            'Eliminar propiedad (Agente dueño en BORRADOR/DEVUELTA o Supervisor en cualquier estado)',
          description:
            'Un Agente solo puede eliminar propiedades propias en BORRADOR o DEVUELTA. Un Supervisor puede eliminar cualquier propiedad en cualquier estado (incluidas EN_REVISION y APROBADAS) junto con sus imágenes asociadas.',
          security: [{ cookieSesion: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            '200': { description: 'Propiedad y archivos asociados eliminados.' },
            '403': { description: 'No pertenece al agente autenticado.' },
            '404': { description: 'Propiedad no encontrada.' },
            '409': {
              description:
                'Un Agente no puede eliminar propiedades en EN_REVISION o APROBADA (solo Supervisor).',
            },
          },
        },
      },
      '/api/propiedades/{id}/enviar-revision': {
        post: {
          tags: ['Propiedades (Agente)'],
          summary: 'Enviar propiedad propia a revisión de supervisión',
          security: [{ cookieSesion: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            '200': { description: 'Transición exitosa a EN_REVISION.' },
            '403': { description: 'No pertenece al agente.' },
            '409': { description: 'Transición de estado no permitida.' },
          },
        },
      },
      '/api/archivos/subir': {
        post: {
          tags: ['Archivos e imágenes'],
          summary: 'Subir fotografía de propiedad (JPEG, PNG o WebP, máx. 5 MB)',
          security: [{ cookieSesion: [] }],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['archivo'],
                  properties: {
                    archivo: { type: 'string', format: 'binary' },
                  },
                },
              },
            },
          },
          responses: {
            '201': { description: 'Imagen validada por magic bytes y almacenada.' },
            '400': { description: 'Formato no permitido o tamaño superior a 5 MB.' },
            '403': { description: 'Exclusivo para agentes autenticados.' },
          },
        },
      },
      '/api/archivos/{nombre}': {
        get: {
          tags: ['Archivos e imágenes'],
          summary: 'Servir fotografía local almacenada de forma segura',
          parameters: [{ name: 'nombre', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            '200': { description: 'Contenido binario de la imagen.' },
            '404': { description: 'Archivo no encontrado.' },
          },
        },
      },
      '/api/revisiones/pendientes': {
        get: {
          tags: ['Revisiones (Supervisor)'],
          summary: 'Listar propiedades en estado EN_REVISION',
          security: [{ cookieSesion: [] }],
          parameters: [
            { name: 'pagina', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limite', in: 'query', schema: { type: 'integer', default: 12 } },
          ],
          responses: {
            '200': { description: 'Bandeja paginada de propiedades pendientes.' },
            '403': { description: 'Exclusivo para rol SUPERVISOR.' },
          },
        },
      },
      '/api/revisiones/historial': {
        get: {
          tags: ['Revisiones (Supervisor)'],
          summary: 'Consultar historial auditado de aprobaciones y devoluciones',
          security: [{ cookieSesion: [] }],
          parameters: [
            {
              name: 'decision',
              in: 'query',
              schema: { type: 'string', enum: ['APROBADA', 'DEVUELTA'] },
            },
            { name: 'pagina', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limite', in: 'query', schema: { type: 'integer', default: 12 } },
          ],
          responses: {
            '200': { description: 'Listado paginado de dictámenes emitidos.' },
            '403': { description: 'Exclusivo para rol SUPERVISOR.' },
          },
        },
      },
      '/api/revisiones/{id}': {
        get: {
          tags: ['Revisiones (Supervisor)'],
          summary: 'Obtener detalle de una propiedad para revisión',
          security: [{ cookieSesion: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            '200': { description: 'Ficha completa con historial de revisiones.' },
            '403': { description: 'Exclusivo para rol SUPERVISOR.' },
            '404': { description: 'Propiedad no encontrada.' },
          },
        },
      },
      '/api/revisiones/{id}/aprobar': {
        post: {
          tags: ['Revisiones (Supervisor)'],
          summary: 'Aprobar y publicar una propiedad EN_REVISION',
          security: [{ cookieSesion: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          requestBody: {
            required: false,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    comentario: {
                      type: 'string',
                      maxLength: 1000,
                      example: 'Información y fotografías verificadas correctamente.',
                    },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Propiedad aprobada y visible en el portal público.' },
            '403': { description: 'Exclusivo para rol SUPERVISOR.' },
            '409': { description: 'La propiedad no se encuentra en estado EN_REVISION.' },
          },
        },
      },
      '/api/revisiones/{id}/devolver': {
        post: {
          tags: ['Revisiones (Supervisor)'],
          summary: 'Devolver una propiedad EN_REVISION con observaciones obligatorias',
          security: [{ cookieSesion: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['comentario'],
                  properties: {
                    comentario: {
                      type: 'string',
                      minLength: 10,
                      maxLength: 1000,
                      example:
                        'Falta especificar superficie construida y confirmar si incluye garaje.',
                    },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Propiedad devuelta al agente con observaciones registradas.' },
            '400': { description: 'Comentario obligatorio de al menos 10 caracteres.' },
            '403': { description: 'Exclusivo para rol SUPERVISOR.' },
            '409': { description: 'La propiedad no se encuentra en estado EN_REVISION.' },
          },
        },
      },
      '/api/usuarios': {
        get: {
          tags: ['Equipo y usuarios (Supervisor)'],
          summary: 'Listar cuentas internas de agentes y supervisores',
          security: [{ cookieSesion: [] }],
          responses: {
            '200': { description: 'Listado de usuarios sin hashes de contraseña.' },
            '403': { description: 'Exclusivo para rol SUPERVISOR.' },
          },
        },
        post: {
          tags: ['Equipo y usuarios (Supervisor)'],
          summary: 'Crear una nueva cuenta de agente o supervisor',
          security: [{ cookieSesion: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['nombreCompleto', 'correo', 'contrasena'],
                  properties: {
                    nombreCompleto: { type: 'string', example: 'Valeria Morales Flores' },
                    correo: {
                      type: 'string',
                      format: 'email',
                      example: 'agente.valeria@inmobiliaria.bo',
                    },
                    telefono: {
                      type: 'string',
                      nullable: true,
                      example: '+591 72045618',
                    },
                    contrasena: { type: 'string', minLength: 8, example: 'ClaveInicial2026!' },
                    rol: { type: 'string', enum: ['AGENTE', 'SUPERVISOR'], default: 'AGENTE' },
                  },
                },
              },
            },
          },
          responses: {
            '201': { description: 'Cuenta creada correctamente.' },
            '400': { description: 'Datos inválidos o contraseña débil.' },
            '403': { description: 'Exclusivo para rol SUPERVISOR.' },
            '409': { description: 'El correo ya está registrado.' },
          },
        },
      },
      '/api/usuarios/{id}': {
        patch: {
          tags: ['Equipo y usuarios (Supervisor)'],
          summary:
            'Actualizar teléfono de contacto, estado activo, rol o restablecer contraseña de una cuenta',
          security: [{ cookieSesion: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    telefono: { type: 'string', nullable: true, example: '+591 72045618' },
                    activo: { type: 'boolean' },
                    rol: { type: 'string', enum: ['AGENTE', 'SUPERVISOR'] },
                    nuevaContrasena: { type: 'string', minLength: 8 },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Cuenta actualizada correctamente.' },
            '403': { description: 'Exclusivo para rol SUPERVISOR.' },
            '404': { description: 'Usuario no encontrado.' },
            '409': {
              description:
                'No se permite autodesactivación ni dejar el sistema sin supervisores activos.',
            },
          },
        },
      },
    },
  };
}
