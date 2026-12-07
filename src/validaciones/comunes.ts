import { z } from 'zod';

/**
 * Validación estándar para identificadores UUID recibidos en parámetros de ruta.
 */
export const esquemaIdUuid = z
  .string({ error: 'El identificador es obligatorio.' })
  .uuid('El identificador proporcionado no tiene un formato UUID válido.');

export const esquemaNombreArchivoSeguro = z
  .string({ error: 'El nombre de archivo es obligatorio.' })
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i,
    'El nombre del archivo no es válido.'
  );
