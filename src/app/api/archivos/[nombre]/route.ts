import { NextResponse, type NextRequest } from 'next/server';

import { responderError } from '@/librerias/respuesta-api';
import { leerImagenAlmacenada } from '@/servicios/servicio-almacenamiento';

interface ContextoRutaArchivo {
  params: Promise<{ nombre: string }>;
}

/**
 * GET /api/archivos/[nombre]
 * Público: sirve imágenes subidas de forma segura validando nombre UUID y cabeceras nosniff.
 */
export async function GET(_solicitud: NextRequest, contexto: ContextoRutaArchivo) {
  try {
    const { nombre } = await contexto.params;
    const { contenido, tipoMime } = await leerImagenAlmacenada(nombre);

    return new NextResponse(new Uint8Array(contenido), {
      status: 200,
      headers: {
        'Content-Type': tipoMime,
        'Content-Disposition': 'inline',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error) {
    return responderError(error);
  }
}
