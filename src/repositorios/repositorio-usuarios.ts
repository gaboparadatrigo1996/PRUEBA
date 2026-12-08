import { clientePrisma } from '@/repositorios/cliente-prisma';
import type { RolUsuario, UsuarioGestionDto } from '@/tipos/dominio';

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

export async function listarUsuariosConConteoBd(): Promise<UsuarioGestionDto[]> {
  const registros = await clientePrisma.usuario.findMany({
    select: {
      id: true,
      nombreCompleto: true,
      correo: true,
      telefono: true,
      rol: true,
      activo: true,
      creadoEn: true,
      _count: {
        select: {
          propiedades: true,
          revisiones: true,
        },
      },
    },
    orderBy: [{ activo: 'desc' }, { rol: 'desc' }, { creadoEn: 'desc' }],
  });

  return registros.map((u) => ({
    id: u.id,
    nombreCompleto: u.nombreCompleto,
    correo: u.correo,
    telefono: u.telefono,
    rol: u.rol,
    activo: u.activo,
    creadoEn: u.creadoEn.toISOString(),
    totalPropiedades: u._count.propiedades,
    totalRevisiones: u._count.revisiones,
  }));
}

export async function contarSupervisoresActivosBd(): Promise<number> {
  return clientePrisma.usuario.count({
    where: {
      rol: 'SUPERVISOR',
      activo: true,
    },
  });
}

export async function crearUsuarioBd(datos: {
  nombreCompleto: string;
  correo: string;
  telefono: string | null;
  contrasenaHash: string;
  rol: RolUsuario;
}): Promise<UsuarioGestionDto> {
  const creado = await clientePrisma.usuario.create({
    data: {
      nombreCompleto: datos.nombreCompleto,
      correo: datos.correo,
      telefono: datos.telefono,
      contrasenaHash: datos.contrasenaHash,
      rol: datos.rol,
      activo: true,
    },
    select: {
      id: true,
      nombreCompleto: true,
      correo: true,
      telefono: true,
      rol: true,
      activo: true,
      creadoEn: true,
    },
  });

  return {
    id: creado.id,
    nombreCompleto: creado.nombreCompleto,
    correo: creado.correo,
    telefono: creado.telefono,
    rol: creado.rol,
    activo: creado.activo,
    creadoEn: creado.creadoEn.toISOString(),
    totalPropiedades: 0,
    totalRevisiones: 0,
  };
}

export async function actualizarUsuarioBd(
  id: string,
  datos: {
    nombreCompleto?: string;
    telefono?: string | null;
    rol?: RolUsuario;
    activo?: boolean;
    contrasenaHash?: string;
  }
): Promise<UsuarioGestionDto> {
  const actualizado = await clientePrisma.usuario.update({
    where: { id },
    data: datos,
    select: {
      id: true,
      nombreCompleto: true,
      correo: true,
      telefono: true,
      rol: true,
      activo: true,
      creadoEn: true,
      _count: {
        select: {
          propiedades: true,
          revisiones: true,
        },
      },
    },
  });

  return {
    id: actualizado.id,
    nombreCompleto: actualizado.nombreCompleto,
    correo: actualizado.correo,
    telefono: actualizado.telefono,
    rol: actualizado.rol,
    activo: actualizado.activo,
    creadoEn: actualizado.creadoEn.toISOString(),
    totalPropiedades: actualizado._count.propiedades,
    totalRevisiones: actualizado._count.revisiones,
  };
}
