import { z } from 'zod';

/**
 * Esquema Zod definido a partir de la respuesta real verificada de
 * `GET https://apibcb.cucu.bo/api/v1/tc/oficial` (RD BCB 142/2026 - régimen flexible).
 */
export const esquemaDetalleTcOficial = z.object({
  regimen: z.string().min(1).optional(),
  valor: z
    .number({ error: 'El campo tc_oficial.valor debe ser numérico.' })
    .finite()
    .positive('El valor del tipo de cambio oficial debe ser mayor a cero.'),
  base: z.number().finite().positive().optional(),
  compra: z.number().finite().positive().nullable().optional(),
  venta: z
    .number({ error: 'El campo tc_oficial.venta debe ser numérico.' })
    .finite()
    .positive('El tipo de cambio oficial de venta debe ser mayor a cero.'),
  moneda: z.string().min(1, 'El campo moneda es obligatorio.'),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha oficial debe tener formato YYYY-MM-DD.'),
  vigencia_desde: z.string().nullable().optional(),
  vigencia_hasta: z.string().nullable().optional(),
  fecha_publicacion: z.string().nullable().optional(),
  fecha_publicacion_derivada: z.boolean().optional(),
  nota: z.string().nullable().optional(),
  fuente: z.string().min(1, 'La fuente oficial es obligatoria.'),
  actualizado: z.string().nullable().optional(),
  proxima_publicacion: z.string().nullable().optional(),
  desactualizado: z.boolean().optional(),
});

export const esquemaRespuestaApiBcb = z.object({
  tc_oficial: esquemaDetalleTcOficial,
  fuente: z.string().min(1),
  disclaimer: z.string().optional(),
});

export type RespuestaApiBcb = z.infer<typeof esquemaRespuestaApiBcb>;
