import type { NextRequest } from 'next/server';

import { responderError, responderExito } from '@/librerias/respuesta-api';
import { exigirRol } from '@/librerias/sesion';
import { enviarPropiedadARevision } from '@/servicios/servicio-propiedades';
import { esquemaIdUuid } from '@/validaciones/comunes';

interface ContextoRutaId {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/propiedades/[id]/enviar-revision
 * Agente autenticado: envía (BORRADOR) o reenvía (DEVUELTA) una propiedad propia a revisión.
 */
export async function POST(_solicitud: NextRequest, contexto: ContextoRutaId) {
  try {
    const agente = await exigirRol('AGENTE');
    const { id } = await contexto.params;
    const idValidado = esquemaIdUuid.parse(id);

    const propiedad = await enviarPropiedadARevision(idValidado, agente.id);
    return responderExito(propiedad);
  } catch (error) {
    return responderError(error);
  }
}
