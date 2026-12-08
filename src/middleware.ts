import { NextResponse, type NextRequest } from 'next/server';

import { NOMBRE_COOKIE_SESION } from '@/librerias/cookies';
import { verificarTokenSesion } from '@/librerias/token-sesion';

const METODOS_MUTADORES = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function obtenerRutaBaseRol(rol: 'AGENTE' | 'SUPERVISOR'): string {
  return rol === 'SUPERVISOR' ? '/panel/supervisor' : '/panel/agente';
}

/**
 * Protección CSRF complementaria a `SameSite=Lax`:
 * si el navegador envía cabecera `Origin` en una mutación `/api/**`,
 * valida que coincida con el host actual de la aplicación (compatible con proxy inverso Railway).
 */
function esOrigenPermitidoParaMutacion(solicitud: NextRequest): boolean {
  const origen = solicitud.headers.get('origin');
  if (!origen) {
    return true;
  }

  try {
    const hostOrigen = new URL(origen).host.toLowerCase();
    const hostReenviado = solicitud.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
    const hostActual = (hostReenviado || solicitud.headers.get('host') || '').toLowerCase();
    return Boolean(hostActual) && hostOrigen === hostActual;
  } catch {
    return false;
  }
}

/**
 * Protege:
 * 1. Mutaciones `/api/**` contra CSRF por origen cruzado.
 * 2. Rutas privadas `/panel/**` verificando sesión JWT y rol (`403` si el rol no corresponde).
 * 3. Redirección de usuarios ya autenticados que visitan `/ingresar`.
 *
 * Defensa en profundidad: cada Route Handler y Server Component vuelve a validar sesión y rol en BD.
 */
export async function middleware(solicitud: NextRequest) {
  const { pathname, search } = solicitud.nextUrl;

  if (pathname.startsWith('/api/') && METODOS_MUTADORES.has(solicitud.method)) {
    if (!esOrigenPermitidoParaMutacion(solicitud)) {
      return NextResponse.json(
        {
          exito: false,
          error: {
            codigo: 'ORIGEN_NO_PERMITIDO',
            mensaje: 'Solicitud bloqueada por política de seguridad de origen (CSRF).',
          },
        },
        { status: 403 }
      );
    }
    return NextResponse.next();
  }

  const token = solicitud.cookies.get(NOMBRE_COOKIE_SESION)?.value;
  const sesion = token ? await verificarTokenSesion(token) : null;

  if (pathname === '/ingresar') {
    if (sesion) {
      return NextResponse.redirect(new URL(obtenerRutaBaseRol(sesion.rol), solicitud.url));
    }
    return NextResponse.next();
  }

  if (pathname === '/api-docs' || pathname.startsWith('/api-docs/')) {
    if (!sesion) {
      const urlIngreso = new URL('/ingresar', solicitud.url);
      urlIngreso.searchParams.set('siguiente', `${pathname}${search}`);
      return NextResponse.redirect(urlIngreso);
    }

    if (sesion.rol !== 'SUPERVISOR') {
      return NextResponse.rewrite(new URL('/acceso-denegado', solicitud.url), { status: 403 });
    }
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
  matcher: ['/api/:path*', '/api-docs', '/api-docs/:path*', '/panel', '/panel/:path*', '/ingresar'],
};
