import type { NextRequest } from 'next/server';

import { responderError, responderExito } from '@/librerias/respuesta-api';
import { obtenerDetallePropiedadPublica } from '@/servicios/servicio-propiedades';
import { esquemaIdUuid } from '@/validaciones/comunes';

interface ContextoRutaId {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/propiedades/publicas/[id]
 * Público (sin autenticación): devuelve el detalle solo si la propiedad está APROBADA (404 si no).
 */
export async function GET(_solicitud: NextRequest, contexto: ContextoRutaId) {
  try {
    const { id } = await contexto.params;
    const idValidado = esquemaIdUuid.parse(id);

    const propiedad = await obtenerDetallePropiedadPublica(idValidado);
    return responderExito(propiedad);
  } catch (error) {
    return responderError(error);
  }
}
