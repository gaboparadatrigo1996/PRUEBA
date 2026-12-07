import { z } from 'zod';

/**
 * Esquema Zod para validar todas las variables de entorno del servidor.
 * Garantiza fallo temprano y mensajes claros si falta configuración crítica.
 */
const esquemaEntorno = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'], {
      error: 'NODE_ENV debe ser development, test o production.',
    })
    .default('development'),
  DATABASE_URL: z
    .string({ error: 'DATABASE_URL es obligatoria.' })
    .trim()
    .min(1, 'DATABASE_URL es obligatoria.')
    .refine(
      (valor) => valor.startsWith('postgres://') || valor.startsWith('postgresql://'),
      'DATABASE_URL debe ser una cadena de conexión válida de PostgreSQL (postgres:// o postgresql://).'
    ),
  SECRETO_SESION: z
    .string({ error: 'SECRETO_SESION es obligatorio y debe tener al menos 32 caracteres.' })
    .min(32, 'SECRETO_SESION es obligatorio y debe tener al menos 32 caracteres.'),
  DURACION_SESION_HORAS: z.coerce
    .number({ error: 'DURACION_SESION_HORAS debe ser un número entero.' })
    .int('DURACION_SESION_HORAS debe ser un entero.')
    .min(1, 'DURACION_SESION_HORAS debe ser al menos 1 hora.')
    .max(168, 'DURACION_SESION_HORAS no debe exceder 168 horas.')
    .default(8),
  URL_API_TIPO_CAMBIO: z
    .string({ error: 'URL_API_TIPO_CAMBIO debe ser una URL válida.' })
    .url('URL_API_TIPO_CAMBIO debe ser una URL válida.')
    .default('https://apibcb.cucu.bo/api/v1/tc/oficial'),
  TIMEOUT_API_TIPO_CAMBIO_MS: z.coerce
    .number({ error: 'TIMEOUT_API_TIPO_CAMBIO_MS debe ser un número entero.' })
    .int('TIMEOUT_API_TIPO_CAMBIO_MS debe ser un entero.')
    .min(500, 'TIMEOUT_API_TIPO_CAMBIO_MS debe ser al menos 500 ms.')
    .max(30000, 'TIMEOUT_API_TIPO_CAMBIO_MS no debe exceder 30000 ms.')
    .default(5000),
  DIRECTORIO_SUBIDAS: z
    .string({ error: 'DIRECTORIO_SUBIDAS debe ser una ruta válida.' })
    .trim()
    .min(1, 'DIRECTORIO_SUBIDAS no puede estar vacío.')
    .default('./almacenamiento/imagenes'),
  BLOB_READ_WRITE_TOKEN: z
    .string()
    .trim()
    .optional()
    .transform((valor) => (valor && valor.length > 0 ? valor : undefined)),
  TAMANO_MAXIMO_IMAGEN_MB: z.coerce
    .number({ error: 'TAMANO_MAXIMO_IMAGEN_MB debe ser un número entero.' })
    .int('TAMANO_MAXIMO_IMAGEN_MB debe ser un entero.')
    .min(1, 'TAMANO_MAXIMO_IMAGEN_MB debe ser al menos 1 MB.')
    .max(20, 'TAMANO_MAXIMO_IMAGEN_MB no debe exceder 20 MB.')
    .default(5),
  URL_PUBLICA_APLICACION: z
    .string({ error: 'URL_PUBLICA_APLICACION debe ser una URL válida.' })
    .url('URL_PUBLICA_APLICACION debe ser una URL válida.')
    .default('http://localhost:3000'),
});

export type EntornoValidado = z.infer<typeof esquemaEntorno>;

let entornoEnMemoria: EntornoValidado | null = null;

/**
 * Valida un diccionario de variables de entorno (por defecto `process.env`)
 * y lanza un error detallado en español si alguna incumple el contrato.
 */
export function validarEntorno(variables: Record<string, string | undefined>): EntornoValidado {
  const resultado = esquemaEntorno.safeParse(variables);

  if (!resultado.success) {
    const detalleCampos = resultado.error.issues
      .map((problema) => {
        const ruta = problema.path.join('.') || 'entorno';
        return `  - ${ruta}: ${problema.message}`;
      })
      .join('\n');

    throw new Error(
      `Error en la configuración de variables de entorno:\n${detalleCampos}\nRevisa el archivo .env comparándolo con .env.ejemplo.`
    );
  }

  return resultado.data;
}

/**
 * Devuelve las variables de entorno validadas y cacheadas para uso en servidor.
 */
export function obtenerEntorno(): EntornoValidado {
  if (entornoEnMemoria) {
    return entornoEnMemoria;
  }

  entornoEnMemoria = validarEntorno(process.env);
  return entornoEnMemoria;
}

/**
 * Reinicia la caché de entorno (útil únicamente para pruebas automatizadas).
 */
export function reiniciarCacheEntorno(): void {
  entornoEnMemoria = null;
}
