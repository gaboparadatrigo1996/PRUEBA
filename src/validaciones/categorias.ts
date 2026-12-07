import { z } from 'zod';

/**
 * Esquemas Zod compartidos para gestión administrativa de categorías (Supervisor).
 */
export const esquemaCrearCategoria = z.object({
  nombre: z
    .string({ error: 'El nombre de la categoría es obligatorio.' })
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(80, 'El nombre no puede superar los 80 caracteres.'),
  descripcion: z
    .string()
    .trim()
    .max(255, 'La descripción no puede superar los 255 caracteres.')
    .nullable()
    .optional()
    .transform((valor) => {
      if (!valor || valor.length === 0) {
        return null;
      }
      return valor;
    }),
});

export const esquemaActualizarCategoria = esquemaCrearCategoria;

export type DatosCrearCategoria = z.infer<typeof esquemaCrearCategoria>;
export type DatosActualizarCategoria = z.infer<typeof esquemaActualizarCategoria>;
