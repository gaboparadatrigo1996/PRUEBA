import type { NextRequest } from 'next/server';

import { leerCuerpoJsonOpcional, responderError, responderExito } from '@/librerias/respuesta-api';
import { exigirRol } from '@/librerias/sesion';
import { aprobarPropiedadPorSupervisor } from '@/servicios/servicio-revisiones';
import { esquemaIdUuid } from '@/validaciones/comunes';
import { esquemaAprobarPropiedad } from '@/validaciones/revisiones';

interface ContextoRutaId {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/revisiones/[id]/aprobar
 * Supervisor autenticado: aprueba una propiedad EN_REVISION y asigna fecha_publicacion en servidor.
 */
export async function POST(solicitud: NextRequest, contexto: ContextoRutaId) {
  try {
    const supervisor = await exigirRol('SUPERVISOR');
    const { id } = await contexto.params;
    const idValidado = esquemaIdUuid.parse(id);

    const cuerpo = await leerCuerpoJsonOpcional(solicitud);
    const datos = esquemaAprobarPropiedad.parse(cuerpo);

    const aprobada = await aprobarPropiedadPorSupervisor(idValidado, supervisor.id, datos);
    return responderExito(aprobada);
  } catch (error) {
    return responderError(error);
  }
}
