import type { NextRequest } from 'next/server';

import { establecerCookieSesion } from '@/librerias/cookies';
import { leerCuerpoJson, responderError, responderExito } from '@/librerias/respuesta-api';
import { autenticarUsuario } from '@/servicios/servicio-autenticacion';
import { esquemaIngreso } from '@/validaciones/autenticacion';

function obtenerDireccionIp(solicitud: NextRequest): string {
  const reenviada = solicitud.headers.get('x-forwarded-for');
  if (reenviada) {
    const primeraIp = reenviada.split(',')[0]?.trim();
    if (primeraIp) {
      return primeraIp;
    }
  }
  return solicitud.headers.get('x-real-ip')?.trim() ?? 'ip-desconocida';
}

/**
 * POST /api/autenticacion/ingresar
 * Valida credenciales, limita intentos fallidos y establece cookie HttpOnly con JWT.
 */
export async function POST(solicitud: NextRequest) {
  try {
    const cuerpoBruto = await leerCuerpoJson(solicitud);
    const datos = esquemaIngreso.parse(cuerpoBruto);
    const direccionIp = obtenerDireccionIp(solicitud);

    const resultado = await autenticarUsuario(datos, direccionIp);
    const respuesta = responderExito({
      usuario: resultado.usuario,
      rutaDestino: resultado.rutaDestino,
    });

    establecerCookieSesion(respuesta, resultado.token, resultado.duracionHoras);
    return respuesta;
  } catch (error) {
    return responderError(error);
  }
}
