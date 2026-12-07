import type { NextRequest } from 'next/server';

import { leerCuerpoJson, responderError, responderExito } from '@/librerias/respuesta-api';
import { exigirRol } from '@/librerias/sesion';
import { devolverPropiedadPorSupervisor } from '@/servicios/servicio-revisiones';
import { esquemaIdUuid } from '@/validaciones/comunes';
import { esquemaDevolverPropiedad } from '@/validaciones/revisiones';

interface ContextoRutaId {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/revisiones/[id]/devolver
 * Supervisor autenticado: devuelve una propiedad EN_REVISION con observaciones obligatorias.
 */
export async function POST(solicitud: NextRequest, contexto: ContextoRutaId) {
  try {
    const supervisor = await exigirRol('SUPERVISOR');
    const { id } = await contexto.params;
    const idValidado = esquemaIdUuid.parse(id);

    const cuerpo = await leerCuerpoJson(solicitud);
    const datos = esquemaDevolverPropiedad.parse(cuerpo);

    const devuelta = await devolverPropiedadPorSupervisor(idValidado, supervisor.id, datos);
    return responderExito(devuelta);
  } catch (error) {
    return responderError(error);
  }
}
