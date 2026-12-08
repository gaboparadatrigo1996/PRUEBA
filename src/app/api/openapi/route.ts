import { NextResponse } from 'next/server';

import { construirEspecificacionOpenApi } from '@/librerias/especificacion-openapi';
import { responderError } from '@/librerias/respuesta-api';
import { exigirRol } from '@/librerias/sesion';

export const dynamic = 'force-dynamic';

/**
 * GET /api/openapi
 * Expone la especificación OpenAPI 3.0.3 en JSON exclusivamente para supervisores autenticados,
 * reduciendo la superficie de reconocimiento público en producción.
 */
export async function GET() {
  try {
    await exigirRol('SUPERVISOR');

    const especificacion = construirEspecificacionOpenApi();

    return NextResponse.json(especificacion, {
      headers: {
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    return responderError(error);
  }
}
