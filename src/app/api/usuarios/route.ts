import { responderError, responderExito } from '@/librerias/respuesta-api';
import { exigirRol } from '@/librerias/sesion';
import { crearUsuarioPorSupervisor, obtenerUsuariosGestion } from '@/servicios/servicio-usuarios';
import { esquemaCrearUsuario } from '@/validaciones/usuarios';

/**
 * GET /api/usuarios
 * Exclusivo para SUPERVISOR: lista las cuentas del equipo (agentes y supervisores) sin contraseñas.
 */
export async function GET() {
  try {
    await exigirRol('SUPERVISOR');
    const usuarios = await obtenerUsuariosGestion();
    return responderExito(usuarios);
  } catch (error) {
    return responderError(error);
  }
}

/**
 * POST /api/usuarios
 * Exclusivo para SUPERVISOR: registra internamente un nuevo Agente o Supervisor (sin registro público).
 */
export async function POST(solicitud: Request) {
  try {
    await exigirRol('SUPERVISOR');
    const cuerpoCrudo: unknown = await solicitud.json();
    const datos = esquemaCrearUsuario.parse(cuerpoCrudo);
    const creado = await crearUsuarioPorSupervisor(datos);
    return responderExito(creado, 201);
  } catch (error) {
    return responderError(error);
  }
}
