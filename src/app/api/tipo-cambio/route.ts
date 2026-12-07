import { responderError, responderExito } from '@/librerias/respuesta-api';
import { obtenerTipoCambioOficial } from '@/servicios/servicio-tipo-cambio';

/**
 * GET /api/tipo-cambio
 * Endpoint interno resuelto exclusivamente en servidor para mostrar la vista previa
 * del equivalente en bolivianos en formularios y encabezados sin llamar a la API externa desde el navegador.
 */
export async function GET() {
  try {
    const cotizacion = await obtenerTipoCambioOficial();

    return responderExito({
      valorVenta: Number(cotizacion.valorVenta.toFixed(4)),
      valorCompra: cotizacion.valorCompra ? Number(cotizacion.valorCompra.toFixed(4)) : null,
      moneda: cotizacion.moneda,
      fechaReferencia: cotizacion.fechaReferencia.toISOString(),
      fuente: cotizacion.fuente,
      origen: cotizacion.origen,
      aviso: cotizacion.aviso,
    });
  } catch (error) {
    return responderError(error);
  }
}
