import type { NextResponse } from 'next/server';

export const NOMBRE_COOKIE_SESION = 'sesion_portal_inmobiliario';

export interface OpcionesCookieSegura {
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'lax';
  path: string;
  maxAge: number;
}

/**
 * Genera opciones seguras para la cookie de sesión JWT.
 * HttpOnly evita lectura desde JS; SameSite=Lax mitiga CSRF; Secure exige HTTPS en producción.
 */
export function obtenerOpcionesCookieSesion(duracionHoras: number): OpcionesCookieSegura {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: duracionHoras * 60 * 60,
  };
}

/**
 * Opciones para invalidar inmediatamente la cookie de sesión en el navegador.
 */
export function obtenerOpcionesCookieExpirada(): OpcionesCookieSegura {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  };
}

export function establecerCookieSesion(
  respuesta: NextResponse,
  token: string,
  duracionHoras: number
): void {
  respuesta.cookies.set(NOMBRE_COOKIE_SESION, token, obtenerOpcionesCookieSesion(duracionHoras));
}

export function limpiarCookieSesion(respuesta: NextResponse): void {
  respuesta.cookies.set(NOMBRE_COOKIE_SESION, '', obtenerOpcionesCookieExpirada());
}
