import type { NextRequest } from 'next/server';

import { responderError, responderExito } from '@/librerias/respuesta-api';
import { obtenerPropiedadesPublicas } from '@/servicios/servicio-propiedades';
import { esquemaFiltrosPublicos } from '@/validaciones/propiedades';

/**
 * GET /api/propiedades/publicas
 * Público (sin autenticación): lista exclusivamente propiedades APROBADAS
 * con búsqueda por título/ciudad/zona, filtro por categoría y paginación.
 */
export async function GET(solicitud: NextRequest) {
  try {
    const parametros = solicitud.nextUrl.searchParams;
    const filtros = esquemaFiltrosPublicos.parse({
      busqueda: parametros.get('busqueda') ?? undefined,
      categoriaId: parametros.get('categoriaId') ?? undefined,
      pagina: parametros.get('pagina') ?? undefined,
      limite: parametros.get('limite') ?? undefined,
    });

    const resultado = await obtenerPropiedadesPublicas(filtros);
    return responderExito(resultado.elementos, 200, {
      paginacion: resultado.paginacion,
    });
  } catch (error) {
    return responderError(error);
  }
}
