import { limpiarCookieSesion } from '@/librerias/cookies';
import { responderError, responderExito } from '@/librerias/respuesta-api';

/**
 * POST /api/autenticacion/salir
 * Invalida la cookie HttpOnly de sesión en el navegador.
 */
export async function POST() {
  try {
    const respuesta = responderExito({
      mensaje: 'Sesión cerrada correctamente.',
    });
    limpiarCookieSesion(respuesta);
    return respuesta;
  } catch (error) {
    return responderError(error);
  }
}
