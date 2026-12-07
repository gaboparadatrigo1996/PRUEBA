import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockObtenerCookie = vi.fn<() => string | undefined>();
const mockBuscarUsuarioPorId = vi.fn();

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: () => {
      const valor = mockObtenerCookie();
      return valor ? { value: valor } : undefined;
    },
  }),
}));

vi.mock('@/repositorios/repositorio-usuarios', () => ({
  buscarUsuarioPorId: (id: string) => mockBuscarUsuarioPorId(id),
}));

import {
  ErrorDemasiadosIntentos,
  ErrorNoAutenticado,
  ErrorNoAutorizado,
} from '@/librerias/errores';
import {
  construirClaveLimiteIngreso,
  limpiarIntentosFallidos,
  registrarIntentoFallido,
  reiniciarTodosLosIntentos,
  verificarLimiteIntentos,
} from '@/librerias/limite-intentos';
import { exigirRol, exigirSesion } from '@/librerias/sesion';
import { firmarTokenSesion, verificarTokenSesion } from '@/librerias/token-sesion';
import { detectarFormatoImagenPorBytes } from '@/servicios/servicio-almacenamiento';

describe('Seguridad: JWT, autorización por rol, archivos y límite de intentos', () => {
  beforeEach(() => {
    process.env.SECRETO_SESION = 'secreto-pruebas-seguridad-jwt-con-longitud-suficiente-2026';
    mockObtenerCookie.mockReset();
    mockBuscarUsuarioPorId.mockReset();
    reiniciarTodosLosIntentos();
  });

  it('firma y verifica tokens JWT válidos y rechaza tokens alterados o con otro secreto', async () => {
    const token = await firmarTokenSesion(
      {
        sub: '10000000-0000-4000-8000-000000000002',
        correo: 'agente.carlos@inmobiliaria.bo',
        nombreCompleto: 'Carlos Mendoza Rojas',
        rol: 'AGENTE',
      },
      1
    );

    const verificado = await verificarTokenSesion(token);
    expect(verificado?.rol).toBe('AGENTE');
    expect(verificado?.sub).toBe('10000000-0000-4000-8000-000000000002');

    // Token manipulado
    expect(await verificarTokenSesion(`${token}alterado`)).toBeNull();

    // Secreto diferente
    process.env.SECRETO_SESION = 'otro-secreto-totalmente-distinto-de-al-menos-32-caracteres';
    expect(await verificarTokenSesion(token)).toBeNull();
  });

  it('exigirSesion y exigirRol devuelven 401 sin sesión, 403 con rol incorrecto y permiten el rol autorizado', async () => {
    // Sin cookie -> 401
    mockObtenerCookie.mockReturnValue(undefined);
    await expect(exigirSesion()).rejects.toBeInstanceOf(ErrorNoAutenticado);

    // Con cookie válida de AGENTE activo en BD
    const tokenAgente = await firmarTokenSesion(
      {
        sub: '10000000-0000-4000-8000-000000000002',
        correo: 'agente.carlos@inmobiliaria.bo',
        nombreCompleto: 'Carlos Mendoza Rojas',
        rol: 'AGENTE',
      },
      1
    );
    mockObtenerCookie.mockReturnValue(tokenAgente);
    mockBuscarUsuarioPorId.mockResolvedValue({
      id: '10000000-0000-4000-8000-000000000002',
      nombreCompleto: 'Carlos Mendoza Rojas',
      correo: 'agente.carlos@inmobiliaria.bo',
      rol: 'AGENTE',
      activo: true,
    });

    const sesionValida = await exigirRol('AGENTE');
    expect(sesionValida.rol).toBe('AGENTE');

    // Agente intentando entrar a rol SUPERVISOR -> 403
    await expect(exigirRol('SUPERVISOR')).rejects.toBeInstanceOf(ErrorNoAutorizado);

    // Usuario desactivado en BD -> 401 incluso con JWT no expirado
    mockBuscarUsuarioPorId.mockResolvedValue({
      id: '10000000-0000-4000-8000-000000000002',
      nombreCompleto: 'Carlos Mendoza Rojas',
      correo: 'agente.carlos@inmobiliaria.bo',
      rol: 'AGENTE',
      activo: false,
    });
    await expect(exigirSesion()).rejects.toBeInstanceOf(ErrorNoAutenticado);
  });

  it('valida magic bytes reales de JPEG/PNG/WebP y rechaza HTML/SVG disfrazado', () => {
    const pngReal = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const jpgReal = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ]);
    const webpReal = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    const svgMalicioso = new TextEncoder().encode('<svg onload="alert(1)"></svg>');

    expect(detectarFormatoImagenPorBytes(pngReal)?.tipoMime).toBe('image/png');
    expect(detectarFormatoImagenPorBytes(jpgReal)?.tipoMime).toBe('image/jpeg');
    expect(detectarFormatoImagenPorBytes(webpReal)?.tipoMime).toBe('image/webp');
    expect(detectarFormatoImagenPorBytes(svgMalicioso)).toBeNull();
  });

  it('bloquea intentos excesivos de inicio de sesión con ErrorDemasiadosIntentos (429)', () => {
    const clave = construirClaveLimiteIngreso('192.168.1.10', 'agente.carlos@inmobiliaria.bo');
    const baseMs = 1_700_000_000_000;

    for (let i = 0; i < 10; i += 1) {
      registrarIntentoFallido(clave, baseMs + i * 1000);
    }

    expect(() => verificarLimiteIntentos(clave, baseMs + 20_000)).toThrow(ErrorDemasiadosIntentos);

    limpiarIntentosFallidos(clave);
    expect(() => verificarLimiteIntentos(clave, baseMs + 20_000)).not.toThrow();
  });
});
