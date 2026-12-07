import type { NextRequest } from 'next/server';

import { responderError, responderExito } from '@/librerias/respuesta-api';
import { exigirRol } from '@/librerias/sesion';
import { obtenerPropiedadesPendientesRevision } from '@/servicios/servicio-revisiones';
import { esquemaFiltrosRevisiones } from '@/validaciones/revisiones';

/**
 * GET /api/revisiones/pendientes
 * Supervisor autenticado: consulta propiedades en estado EN_REVISION.
 */
export async function GET(solicitud: NextRequest) {
  try {
    await exigirRol('SUPERVISOR');
    const parametros = solicitud.nextUrl.searchParams;
    const filtros = esquemaFiltrosRevisiones.parse({
      pagina: parametros.get('pagina') ?? undefined,
      limite: parametros.get('limite') ?? undefined,
    });

    const resultado = await obtenerPropiedadesPendientesRevision(filtros.pagina, filtros.limite);
    return responderExito(resultado.elementos, 200, {
      paginacion: resultado.paginacion,
    });
  } catch (error) {
    return responderError(error);
  }
}
