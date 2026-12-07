import { cookies } from 'next/headers';

import { NOMBRE_COOKIE_SESION } from '@/librerias/cookies';
import { ErrorNoAutenticado, ErrorNoAutorizado } from '@/librerias/errores';
import { verificarTokenSesion } from '@/librerias/token-sesion';
import { buscarUsuarioPorId } from '@/repositorios/repositorio-usuarios';
import type { RolUsuario } from '@/tipos/dominio';

export interface UsuarioSesion {
  id: string;
  nombreCompleto: string;
  correo: string;
  rol: RolUsuario;
}

/**
 * Determina la ruta base de panel correspondiente a cada rol.
 */
export function obtenerRutaPanelPorRol(rol: RolUsuario): string {
  return rol === 'SUPERVISOR' ? '/panel/supervisor' : '/panel/agente';
}

/**
 * Obtiene y valida la sesión actual en servidor a partir de la cookie HttpOnly.
 * Verifica también que el usuario siga activo en PostgreSQL (defensa en profundidad).
 */
export async function obtenerSesion(): Promise<UsuarioSesion | null> {
  const almacenCookies = await cookies();
  const token = almacenCookies.get(NOMBRE_COOKIE_SESION)?.value;

  if (!token) {
    return null;
  }

  const cargaUtil = await verificarTokenSesion(token);
  if (!cargaUtil) {
    return null;
  }

  const usuarioDb = await buscarUsuarioPorId(cargaUtil.sub);
  if (!usuarioDb || !usuarioDb.activo) {
    return null;
  }

  return {
    id: usuarioDb.id,
    nombreCompleto: usuarioDb.nombreCompleto,
    correo: usuarioDb.correo,
    rol: usuarioDb.rol,
  };
}

/**
 * Exige una sesión autenticada válida en servidor; lanza 401 si no existe.
 */
export async function exigirSesion(): Promise<UsuarioSesion> {
  const sesion = await obtenerSesion();
  if (!sesion) {
    throw new ErrorNoAutenticado('Debes iniciar sesión para acceder a este recurso.');
  }
  return sesion;
}

/**
 * Exige una sesión válida y que el usuario posea el rol (o alguno de los roles) permitidos.
 * Lanza 401 si no hay sesión y 403 si el rol no está autorizado.
 */
export async function exigirRol(
  rolPermitido: RolUsuario | readonly RolUsuario[]
): Promise<UsuarioSesion> {
  const sesion = await exigirSesion();
  const rolesPermitidos = Array.isArray(rolPermitido) ? rolPermitido : [rolPermitido];

  if (!rolesPermitidos.includes(sesion.rol)) {
    throw new ErrorNoAutorizado('No tienes los permisos necesarios para realizar esta operación.');
  }

  return sesion;
}
