import { z } from 'zod';

const REGEX_RUTA_ARCHIVO_LOCAL =
  /^\/api\/archivos\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i;

export function esUrlImagenValida(valor: string): boolean {
  if (valor.length > 500) {
    return false;
  }
  if (REGEX_RUTA_ARCHIVO_LOCAL.test(valor)) {
    return true;
  }
  try {
    const urlAnalizada = new URL(valor);
    return urlAnalizada.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Valida la imagen principal: opcional; si se envía, debe ser una URL HTTPS válida
 * o una ruta segura generada por nuestra ruta `/api/archivos/subir`.
 */
export const esquemaImagenPrincipal = z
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
    (valor) => valor === null || esUrlImagenValida(valor),
    'La imagen principal debe ser una URL HTTPS válida o un archivo subido mediante la plataforma (máximo 500 caracteres).'
  );

export const esquemaImagenesGaleria = z
  .array(
    z
      .string({ error: 'Cada imagen de galería debe ser una ruta o URL válida.' })
      .trim()
      .min(1, 'La URL de la imagen no puede estar vacía.')
      .refine(
        esUrlImagenValida,
        'Cada imagen adicional debe ser una URL HTTPS válida o un archivo subido en la plataforma.'
      )
  )
  .max(6, 'Puedes agregar como máximo 6 fotografías adicionales a la galería.')
  .optional()
  .default([])
  .transform((lista) => Array.from(new Set(lista)));

const esquemaPrecioUsd = z.coerce
  .number({ error: 'Ingresa un precio válido en dólares (USD).' })
  .refine((valor) => Number.isFinite(valor), 'El precio en USD debe ser un número válido.')
  .refine((valor) => valor > 0, 'El precio en USD debe ser mayor a cero.')
  .refine((valor) => valor <= 100_000_000, 'El precio en USD no puede superar los 100,000,000.')
  .refine(
    (valor) => Math.abs(Math.round(valor * 100) - valor * 100) < 1e-6,
    'El precio en USD puede tener como máximo dos decimales.'
  );

const esquemaBasePropiedad = z.object({
  titulo: z
    .string({ error: 'El título es obligatorio.' })
    .trim()
    .min(5, 'El título debe tener al menos 5 caracteres.')
    .max(180, 'El título no puede superar los 180 caracteres.'),
  imagenPrincipal: esquemaImagenPrincipal,
  imagenesGaleria: esquemaImagenesGaleria,
  ciudad: z
    .string({ error: 'La ciudad es obligatoria.' })
    .trim()
    .min(2, 'La ciudad debe tener al menos 2 caracteres.')
    .max(100, 'La ciudad no puede superar los 100 caracteres.'),
  zona: z
    .string({ error: 'La zona es obligatoria.' })
    .trim()
    .min(2, 'La zona debe tener al menos 2 caracteres.')
    .max(120, 'La zona no puede superar los 120 caracteres.'),
  descripcion: z
    .string({ error: 'La descripción es obligatoria.' })
    .trim()
    .min(20, 'La descripción debe detallar la propiedad (mínimo 20 caracteres).')
    .max(4000, 'La descripción no puede superar los 4000 caracteres.'),
  categoriaId: z
    .string({ error: 'Debes seleccionar una categoría.' })
    .uuid('La categoría seleccionada no es válida.'),
  precioUsd: esquemaPrecioUsd,
});

export const esquemaCrearPropiedad = esquemaBasePropiedad;

export const esquemaActualizarPropiedad = esquemaBasePropiedad;

const parametroTextoOpcional = z
  .string()
  .trim()
  .max(120, 'El término de búsqueda no puede superar los 120 caracteres.')
  .optional()
  .transform((valor) => (valor && valor.length > 0 ? valor : undefined));

const parametroUuidOpcional = z
  .string()
  .trim()
  .optional()
  .transform((valor) => (valor && valor.length > 0 ? valor : undefined))
  .refine(
    (valor) => valor === undefined || z.string().uuid().safeParse(valor).success,
    'El identificador de categoría no es válido.'
  );

export const esquemaFiltrosPublicos = z.object({
  busqueda: parametroTextoOpcional,
  categoriaId: parametroUuidOpcional,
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
    .default(9),
});

export const esquemaFiltrosAgente = z.object({
  estado: z.preprocess(
    (valor) => (typeof valor === 'string' && valor.trim() === '' ? undefined : valor),
    z
      .enum(['BORRADOR', 'EN_REVISION', 'DEVUELTA', 'APROBADA'], {
        error: 'El filtro de estado no es válido.',
      })
      .optional()
  ),
  busqueda: parametroTextoOpcional,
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

export type DatosCrearPropiedad = z.infer<typeof esquemaCrearPropiedad>;
export type DatosActualizarPropiedad = z.infer<typeof esquemaActualizarPropiedad>;
export type FiltrosPropiedadesPublicas = z.infer<typeof esquemaFiltrosPublicos>;
export type FiltrosPropiedadesAgente = z.infer<typeof esquemaFiltrosAgente>;
