import { responderError, responderExito } from '@/librerias/respuesta-api';
import { exigirSesion, obtenerRutaPanelPorRol } from '@/librerias/sesion';

/**
 * GET /api/autenticacion/sesion
 * Devuelve el usuario autenticado actual verificado en servidor (401 si no hay sesión válida).
 */
export async function GET() {
  try {
    const usuario = await exigirSesion();
    return responderExito({
      usuario,
      rutaDestino: obtenerRutaPanelPorRol(usuario.rol),
    });
  } catch (error) {
    return responderError(error);
  }
}
