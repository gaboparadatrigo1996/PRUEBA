import { SignJWT } from 'jose/jwt/sign';
import { jwtVerify } from 'jose/jwt/verify';
import { z } from 'zod';

import type { RolUsuario } from '@/tipos/dominio';

/**
 * Módulo compatible con Edge Runtime y Node.js para firmar y verificar tokens JWT.
 * No importa Prisma ni módulos exclusivos de Node para poder usarse en `middleware.ts`.
 */

const EMISOR_JWT = 'portal-inmobiliario';
const AUDIENCIA_JWT = 'portal-inmobiliario-web';
const ALGORITMO_JWT = 'HS256';

const esquemaCargaUtil = z.object({
  sub: z.string().uuid(),
  correo: z.string().email(),
  nombreCompleto: z.string().min(1),
  rol: z.enum(['AGENTE', 'SUPERVISOR']),
});

export interface CargaUtilSesion {
  sub: string;
  correo: string;
  nombreCompleto: string;
  rol: RolUsuario;
}

function obtenerClaveSecretaCodificada(): Uint8Array {
  const secreto = process.env.SECRETO_SESION;
  if (!secreto || secreto.length < 32) {
    throw new Error('SECRETO_SESION no está configurado correctamente (mínimo 32 caracteres).');
  }
  return new TextEncoder().encode(secreto);
}

/**
 * Firma un JWT de sesión con expiración acotada, emisor y audiencia explícitos.
 */
export async function firmarTokenSesion(
  cargaUtil: CargaUtilSesion,
  duracionHoras: number
): Promise<string> {
  const clave = obtenerClaveSecretaCodificada();

  return new SignJWT({
    correo: cargaUtil.correo,
    nombreCompleto: cargaUtil.nombreCompleto,
    rol: cargaUtil.rol,
  })
    .setProtectedHeader({ alg: ALGORITMO_JWT })
    .setSubject(cargaUtil.sub)
    .setIssuer(EMISOR_JWT)
    .setAudience(AUDIENCIA_JWT)
    .setIssuedAt()
    .setExpirationTime(`${duracionHoras}h`)
    .sign(clave);
}

/**
 * Verifica firma, vigencia y estructura del JWT. Devuelve `null` ante cualquier anomalía.
 */
export async function verificarTokenSesion(token: string): Promise<CargaUtilSesion | null> {
  if (!token || token.trim().length === 0) {
    return null;
  }

  try {
    const clave = obtenerClaveSecretaCodificada();
    const { payload } = await jwtVerify(token, clave, {
      algorithms: [ALGORITMO_JWT],
      issuer: EMISOR_JWT,
      audience: AUDIENCIA_JWT,
    });

    const validacion = esquemaCargaUtil.safeParse({
      sub: payload.sub,
      correo: payload.correo,
      nombreCompleto: payload.nombreCompleto,
      rol: payload.rol,
    });

    if (!validacion.success) {
      return null;
    }

    return validacion.data;
  } catch {
    return null;
  }
}
