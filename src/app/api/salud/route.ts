import { obtenerEntorno } from '@/configuracion/entorno';
import { responderError, responderExito } from '@/librerias/respuesta-api';

/**
 * Endpoint liviano de verificación de estado del servidor y entorno validado.
 * Útil para comprobar el arranque local y como healthcheck en Railway.
 */
export async function GET() {
  try {
    const entorno = obtenerEntorno();
    return responderExito({
      estado: 'operativo',
      entorno: entorno.NODE_ENV,
      marcaTemporal: new Date().toISOString(),
    });
  } catch (error) {
    return responderError(error);
  }
}
