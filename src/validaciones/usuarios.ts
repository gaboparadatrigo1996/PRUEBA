import { z } from 'zod';

const esquemaContrasenaSegura = z
  .string({ error: 'La contraseña es obligatoria.' })
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .max(128, 'La contraseña no puede superar los 128 caracteres.')
  .refine(
    (valor) => /[A-Z]/.test(valor),
    'La contraseña debe incluir al menos una letra mayúscula.'
  )
  .refine(
    (valor) => /[a-z]/.test(valor),
    'La contraseña debe incluir al menos una letra minúscula.'
  )
  .refine((valor) => /\d/.test(valor), 'La contraseña debe incluir al menos un número.');

export const esquemaCrearUsuario = z.object({
  nombreCompleto: z
    .string({ error: 'El nombre completo es obligatorio.' })
    .trim()
    .min(3, 'El nombre completo debe tener al menos 3 caracteres.')
    .max(120, 'El nombre completo no puede superar los 120 caracteres.'),
  correo: z
    .string({ error: 'El correo electrónico es obligatorio.' })
    .trim()
    .toLowerCase()
    .email('Ingresa un correo electrónico válido.')
    .max(180, 'El correo electrónico no puede superar los 180 caracteres.'),
  contrasena: esquemaContrasenaSegura,
  rol: z
    .enum(['AGENTE', 'SUPERVISOR'], {
      error: 'Selecciona un rol válido (Agente o Supervisor).',
    })
    .default('AGENTE'),
});

export const esquemaActualizarUsuario = z
  .object({
    nombreCompleto: z
      .string()
      .trim()
      .min(3, 'El nombre completo debe tener al menos 3 caracteres.')
      .max(120, 'El nombre completo no puede superar los 120 caracteres.')
      .optional(),
    rol: z
      .enum(['AGENTE', 'SUPERVISOR'], {
        error: 'Selecciona un rol válido (Agente o Supervisor).',
      })
      .optional(),
    activo: z.boolean({ error: 'El estado activo debe ser verdadero o falso.' }).optional(),
    nuevaContrasena: z
      .string()
      .optional()
      .transform((valor) => (valor && valor.length > 0 ? valor : undefined))
      .pipe(esquemaContrasenaSegura.optional()),
  })
  .refine(
    (datos) =>
      datos.nombreCompleto !== undefined ||
      datos.rol !== undefined ||
      datos.activo !== undefined ||
      datos.nuevaContrasena !== undefined,
    'Debes indicar al menos un campo para actualizar.'
  );

export type DatosCrearUsuario = z.infer<typeof esquemaCrearUsuario>;
export type DatosActualizarUsuario = z.infer<typeof esquemaActualizarUsuario>;
