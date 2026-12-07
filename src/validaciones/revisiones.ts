import { z } from 'zod';

/**
 * Esquemas Zod compartidos para las decisiones del supervisor (aprobar / devolver).
 */
export const esquemaAprobarPropiedad = z.object({
  observaciones: z
    .string()
    .nullable()
    .optional()
    .transform((valor) => {
      if (typeof valor !== 'string') {
        return null;
      }
      const limpio = valor.trim();
      return limpio.length === 0 ? null : limpio;
    })
    .refine(
      (valor) => valor === null || valor.length <= 1000,
      'Las observaciones no pueden superar los 1000 caracteres.'
    ),
});

export const esquemaDevolverPropiedad = z.object({
  observaciones: z
    .string({
      error: 'Debes ingresar observaciones explicando los motivos de la devolución.',
    })
    .trim()
    .min(
      10,
      'Las observaciones son obligatorias y deben tener al menos 10 caracteres para orientar al agente.'
    )
    .max(2000, 'Las observaciones no pueden superar los 2000 caracteres.'),
});

export const esquemaFiltrosRevisiones = z.object({
  decision: z.preprocess(
    (valor) => (typeof valor === 'string' && valor.trim() === '' ? undefined : valor),
    z
      .enum(['APROBADA', 'DEVUELTA'], {
        error: 'El filtro de decisión debe ser APROBADA o DEVUELTA.',
      })
      .optional()
  ),
  pagina: z.coerce
    .number({ error: 'El número de página debe ser un entero.' })
    .int('El número de página debe ser un entero.')
    .min(1, 'La página mínima es 1.')
    .default(1),
  limite: z.coerce
    .number({ error: 'El límite por página debe ser un entero.' })
    .int('El límite por página debe ser un entero.')
    .min(1, 'El límite mínimo es 1.')
    .max(50, 'El límite máximo por página es 50.')
    .default(12),
});

export type DatosAprobarPropiedad = z.infer<typeof esquemaAprobarPropiedad>;
export type DatosDevolverPropiedad = z.infer<typeof esquemaDevolverPropiedad>;
export type FiltrosRevisiones = z.infer<typeof esquemaFiltrosRevisiones>;
