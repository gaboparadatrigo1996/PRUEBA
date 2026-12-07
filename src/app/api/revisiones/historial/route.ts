import type { NextRequest } from 'next/server';

import { responderError, responderExito } from '@/librerias/respuesta-api';
import { exigirRol } from '@/librerias/sesion';
import { obtenerHistorialRevisiones } from '@/servicios/servicio-revisiones';
import { esquemaFiltrosRevisiones } from '@/validaciones/revisiones';

/**
 * GET /api/revisiones/historial
 * Supervisor autenticado: consulta el historial de propiedades ya revisadas (APROBADA / DEVUELTA).
 */
export async function GET(solicitud: NextRequest) {
  try {
    await exigirRol('SUPERVISOR');
    const parametros = solicitud.nextUrl.searchParams;
    const filtros = esquemaFiltrosRevisiones.parse({
      decision: parametros.get('decision') ?? undefined,
      pagina: parametros.get('pagina') ?? undefined,
      limite: parametros.get('limite') ?? undefined,
    });

    const resultado = await obtenerHistorialRevisiones(filtros);
    return responderExito(resultado.elementos, 200, {
      paginacion: resultado.paginacion,
    });
  } catch (error) {
    return responderError(error);
  }
}
