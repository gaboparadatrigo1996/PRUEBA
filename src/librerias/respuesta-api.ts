import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

import {
  ErrorAplicacion,
  ErrorValidacion,
  type DetallesErrorValidacion,
} from '@/librerias/errores';
import type { RespuestaApiError, RespuestaApiExitosa } from '@/tipos/dominio';

/**
 * Lee y analiza el cuerpo JSON de una petición HTTP, devolviendo un ErrorValidacion (400)
 * si el cuerpo está vacío o mal formado.
 */
export async function leerCuerpoJson(solicitud: Request): Promise<unknown> {
  try {
    return await solicitud.json();
  } catch {
    throw new ErrorValidacion('El cuerpo de la solicitud debe contener JSON válido.');
  }
}

/**
 * Lee un cuerpo JSON opcional; si el cuerpo llega vacío devuelve `{}`.
 * Si contiene texto mal formado lanza ErrorValidacion (400).
 */
export async function leerCuerpoJsonOpcional(solicitud: Request): Promise<unknown> {
  const texto = await solicitud.text();
  if (texto.trim().length === 0) {
    return {};
  }
  try {
    return JSON.parse(texto) as unknown;
  } catch {
    throw new ErrorValidacion('El cuerpo de la solicitud debe contener JSON válido.');
  }
}

/**
 * Construye una respuesta HTTP exitosa con formato JSON uniforme.
 */
export function responderExito<T>(
  datos: T,
  estado = 200,
  meta?: Record<string, unknown>
): NextResponse<RespuestaApiExitosa<T>> {
  const cuerpo: RespuestaApiExitosa<T> = meta
    ? { exito: true, datos, meta }
    : { exito: true, datos };

  return NextResponse.json(cuerpo, { status: estado });
}

/**
 * Transforma un ZodError en un mapa legible campo -> lista de mensajes en español.
 */
export function formatearErroresZod(error: ZodError): DetallesErrorValidacion {
  const detalles: DetallesErrorValidacion = {};

  for (const problema of error.issues) {
    const clave = problema.path.length > 0 ? problema.path.join('.') : 'general';
    const mensajesExistentes = detalles[clave] ?? [];
    mensajesExistentes.push(problema.message);
    detalles[clave] = mensajesExistentes;
  }

  return detalles;
}

/**
 * Traduce cualquier excepción en una respuesta HTTP controlada y segura,
 * sin filtrar trazas internas ni mensajes sensibles al cliente.
 */
export function responderError(error: unknown): NextResponse<RespuestaApiError> {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        exito: false,
        error: {
          codigo: 'ERROR_VALIDACION',
          mensaje: 'Revisa los datos ingresados; algunos campos no son válidos.',
          detalles: formatearErroresZod(error),
        },
      },
      { status: 400 }
    );
  }

  if (error instanceof ErrorAplicacion) {
    return NextResponse.json(
      {
        exito: false,
        error: {
          codigo: error.codigo,
          mensaje: error.mensaje,
          ...(error.detalles ? { detalles: error.detalles } : {}),
        },
      },
      { status: error.codigoEstado }
    );
  }

  // Registro controlado en servidor sin exponer detalles al cliente
  console.error('[ErrorInternoAPI]', error instanceof Error ? error.message : 'Error desconocido');

  return NextResponse.json(
    {
      exito: false,
      error: {
        codigo: 'ERROR_INTERNO',
        mensaje: 'Ocurrió un error inesperado en el servidor. Intenta nuevamente más tarde.',
      },
    },
    { status: 500 }
  );
}
