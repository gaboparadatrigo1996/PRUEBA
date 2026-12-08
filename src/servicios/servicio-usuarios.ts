import bcrypt from 'bcryptjs';

import { ErrorConflictoEstado, ErrorNoEncontrado } from '@/librerias/errores';
import {
  actualizarUsuarioBd,
  buscarUsuarioPorCorreo,
  buscarUsuarioPorId,
  contarSupervisoresActivosBd,
  crearUsuarioBd,
  listarUsuariosConConteoBd,
} from '@/repositorios/repositorio-usuarios';
import type { UsuarioGestionDto } from '@/tipos/dominio';
import type { DatosActualizarUsuario, DatosCrearUsuario } from '@/validaciones/usuarios';

const RONDAS_BCRYPT = 12;

export async function obtenerUsuariosGestion(): Promise<UsuarioGestionDto[]> {
  return listarUsuariosConConteoBd();
}

export async function crearUsuarioPorSupervisor(
  datos: DatosCrearUsuario
): Promise<UsuarioGestionDto> {
  const existente = await buscarUsuarioPorCorreo(datos.correo);
  if (existente) {
    throw new ErrorConflictoEstado(
      `Ya existe una cuenta registrada con el correo «${datos.correo}».`
    );
  }

  const contrasenaHash = await bcrypt.hash(datos.contrasena, RONDAS_BCRYPT);

  return crearUsuarioBd({
    nombreCompleto: datos.nombreCompleto,
    correo: datos.correo,
    telefono: datos.telefono ?? null,
    contrasenaHash,
    rol: datos.rol,
  });
}

export async function actualizarUsuarioPorSupervisor(
  usuarioId: string,
  supervisorActualId: string,
  datos: DatosActualizarUsuario
): Promise<UsuarioGestionDto> {
  const existente = await buscarUsuarioPorId(usuarioId);
  if (!existente) {
    throw new ErrorNoEncontrado('El usuario solicitado no existe.');
  }

  const esMismaCuenta = usuarioId === supervisorActualId;
  if (esMismaCuenta && datos.activo === false) {
    throw new ErrorConflictoEstado('No puedes desactivar tu propia cuenta de supervisor.');
  }
  if (esMismaCuenta && datos.rol && datos.rol !== 'SUPERVISOR') {
    throw new ErrorConflictoEstado('No puedes cambiar el rol de tu propia cuenta.');
  }

  const pierdeRolSupervisor =
    existente.rol === 'SUPERVISOR' &&
    existente.activo &&
    (datos.activo === false || (datos.rol !== undefined && datos.rol !== 'SUPERVISOR'));

  if (pierdeRolSupervisor) {
    const supervisoresActivos = await contarSupervisoresActivosBd();
    if (supervisoresActivos <= 1) {
      throw new ErrorConflictoEstado(
        'Debe permanecer al menos un supervisor activo en la plataforma.'
      );
    }
  }

  const contrasenaHash = datos.nuevaContrasena
    ? await bcrypt.hash(datos.nuevaContrasena, RONDAS_BCRYPT)
    : undefined;

  return actualizarUsuarioBd(usuarioId, {
    ...(datos.nombreCompleto !== undefined ? { nombreCompleto: datos.nombreCompleto } : {}),
    ...(datos.telefono !== undefined ? { telefono: datos.telefono } : {}),
    ...(datos.rol !== undefined ? { rol: datos.rol } : {}),
    ...(datos.activo !== undefined ? { activo: datos.activo } : {}),
    ...(contrasenaHash !== undefined ? { contrasenaHash } : {}),
  });
}
