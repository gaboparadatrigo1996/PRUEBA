import { responderError, responderExito } from '@/librerias/respuesta-api';
import { exigirRol } from '@/librerias/sesion';
import { actualizarUsuarioPorSupervisor } from '@/servicios/servicio-usuarios';
import { esquemaIdUuid } from '@/validaciones/comunes';
import { esquemaActualizarUsuario } from '@/validaciones/usuarios';

interface ContextoRutaUsuario {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/usuarios/[id]
 * Exclusivo para SUPERVISOR: actualiza nombre, rol, estado activo/inactivo o restablece contraseña.
 */
export async function PATCH(solicitud: Request, { params }: ContextoRutaUsuario) {
  try {
    const supervisor = await exigirRol('SUPERVISOR');
    const { id } = await params;
    const idValidado = esquemaIdUuid.parse(id);

    const cuerpoCrudo: unknown = await solicitud.json();
    const datos = esquemaActualizarUsuario.parse(cuerpoCrudo);

    const actualizado = await actualizarUsuarioPorSupervisor(idValidado, supervisor.id, datos);
    return responderExito(actualizado);
  } catch (error) {
    return responderError(error);
  }
}
