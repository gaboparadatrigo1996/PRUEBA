import type { NextRequest } from 'next/server';

import { responderError, responderExito } from '@/librerias/respuesta-api';
import { exigirRol } from '@/librerias/sesion';
import { obtenerDetallePropiedadParaSupervisor } from '@/servicios/servicio-revisiones';
import { esquemaIdUuid } from '@/validaciones/comunes';

interface ContextoRutaId {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/revisiones/[id]
 * Supervisor autenticado: obtiene el detalle completo de una propiedad y su historial de revisiones.
 */
export async function GET(_solicitud: NextRequest, contexto: ContextoRutaId) {
  try {
    await exigirRol('SUPERVISOR');
    const { id } = await contexto.params;
    const idValidado = esquemaIdUuid.parse(id);

    const propiedad = await obtenerDetallePropiedadParaSupervisor(idValidado);
    return responderExito(propiedad);
  } catch (error) {
    return responderError(error);
  }
}
