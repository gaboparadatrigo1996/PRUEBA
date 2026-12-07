import { z } from 'zod';

/**
 * Esquema Zod compartido entre frontend y backend para el inicio de sesión.
 */
export const esquemaIngreso = z.object({
  correo: z
    .string({ error: 'Ingresa tu correo electrónico.' })
    .trim()
    .min(1, 'Ingresa tu correo electrónico.')
    .email('Ingresa un correo electrónico válido (ejemplo: nombre@inmobiliaria.bo).')
    .max(180, 'El correo electrónico es demasiado largo.')
    .transform((valor) => valor.toLowerCase()),
  contrasena: z
    .string({ error: 'Ingresa tu contraseña.' })
    .min(1, 'Ingresa tu contraseña.')
    .max(128, 'La contraseña excede la longitud máxima permitida.'),
});

export type DatosIngreso = z.infer<typeof esquemaIngreso>;
