import { NextResponse, type NextRequest } from 'next/server';

import { NOMBRE_COOKIE_SESION } from '@/librerias/cookies';
import { verificarTokenSesion } from '@/librerias/token-sesion';

function obtenerRutaBaseRol(rol: 'AGENTE' | 'SUPERVISOR'): string {
  return rol === 'SUPERVISOR' ? '/panel/supervisor' : '/panel/agente';
}

/**
 * Protege las rutas privadas `/panel/**` verificando sesión JWT y autorización por rol.
 * - Sin sesión válida: redirige a `/ingresar`.
 * - Rol incorrecto para el área solicitada: bloquea con HTTP 403 mostrando `/acceso-denegado`.
 * - Usuario autenticado en `/ingresar`: redirige a su panel correspondiente.
 *
 * Nota de seguridad: esta capa protege la navegación, pero cada Route Handler y
 * Server Component vuelve a validar sesión y rol contra PostgreSQL en servidor.
 */
export async function middleware(solicitud: NextRequest) {
  const { pathname, search } = solicitud.nextUrl;
  const token = solicitud.cookies.get(NOMBRE_COOKIE_SESION)?.value;
  const sesion = token ? await verificarTokenSesion(token) : null;

  if (pathname === '/ingresar') {
    if (sesion) {
      return NextResponse.redirect(new URL(obtenerRutaBaseRol(sesion.rol), solicitud.url));
    }
    return NextResponse.next();
  }

  if (pathname === '/panel' || pathname.startsWith('/panel/')) {
    if (!sesion) {
      const urlIngreso = new URL('/ingresar', solicitud.url);
      urlIngreso.searchParams.set('siguiente', `${pathname}${search}`);
      return NextResponse.redirect(urlIngreso);
    }

    if (pathname === '/panel') {
      return NextResponse.redirect(new URL(obtenerRutaBaseRol(sesion.rol), solicitud.url));
    }

    const esRutaAgente = pathname === '/panel/agente' || pathname.startsWith('/panel/agente/');
    const esRutaSupervisor =
      pathname === '/panel/supervisor' || pathname.startsWith('/panel/supervisor/');

    if (esRutaAgente && sesion.rol !== 'AGENTE') {
      return NextResponse.rewrite(new URL('/acceso-denegado', solicitud.url), { status: 403 });
    }

    if (esRutaSupervisor && sesion.rol !== 'SUPERVISOR') {
      return NextResponse.rewrite(new URL('/acceso-denegado', solicitud.url), { status: 403 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/panel', '/panel/:path*', '/ingresar'],
};
