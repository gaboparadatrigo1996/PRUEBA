import { clientePrisma } from '@/repositorios/cliente-prisma';
import type { RolUsuario } from '@/tipos/dominio';

export interface UsuarioConCredenciales {
  id: string;
  nombreCompleto: string;
  correo: string;
  contrasenaHash: string;
  rol: RolUsuario;
  activo: boolean;
}

export interface UsuarioPublicoSesion {
  id: string;
  nombreCompleto: string;
  correo: string;
  rol: RolUsuario;
  activo: boolean;
}

/**
 * Busca un usuario por su correo normalizado incluyendo el hash de contraseña
 * exclusivamente para el proceso de autenticación en servidor.
 */
export async function buscarUsuarioPorCorreo(
  correoNormalizado: string
): Promise<UsuarioConCredenciales | null> {
  return clientePrisma.usuario.findUnique({
    where: { correo: correoNormalizado },
    select: {
      id: true,
      nombreCompleto: true,
      correo: true,
      contrasenaHash: true,
      rol: true,
      activo: true,
    },
  });
}

/**
 * Recupera los datos públicos vigentes de un usuario por ID (nunca incluye el hash).
 */
export async function buscarUsuarioPorId(id: string): Promise<UsuarioPublicoSesion | null> {
  return clientePrisma.usuario.findUnique({
    where: { id },
    select: {
      id: true,
      nombreCompleto: true,
      correo: true,
      rol: true,
      activo: true,
    },
  });
}
