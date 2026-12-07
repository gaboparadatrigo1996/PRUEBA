import { describe, expect, it } from 'vitest';

import { validarEntorno } from '@/configuracion/entorno';
import { formatearUbicacion } from '@/librerias/formato';
import { esquemaIngreso } from '@/validaciones/autenticacion';
import { esquemaIdUuid, esquemaNombreArchivoSeguro } from '@/validaciones/comunes';
import { esquemaCrearPropiedad } from '@/validaciones/propiedades';
import { esquemaDevolverPropiedad } from '@/validaciones/revisiones';

const PROPIEDAD_BASE_VALIDA = {
  titulo: 'Casa moderna de tres dormitorios en Calacoto',
  imagenPrincipal: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9',
  ciudad: 'La Paz',
  zona: 'Calacoto',
  descripcion:
    'Residencia soleada con 280 m2 construidos, cocina equipada, patio posterior y garaje para dos vehículos.',
  categoriaId: '20000000-0000-4000-8000-000000000001',
  precioUsd: 215000.5,
};

describe('Validaciones Zod compartidas', () => {
  it('normaliza correo y rechaza formatos inválidos en esquemaIngreso', () => {
    const ok = esquemaIngreso.safeParse({
      correo: '  AGENTE.Carlos@Inmobiliaria.BO ',
      contrasena: 'ClaveValida123!',
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.correo).toBe('agente.carlos@inmobiliaria.bo');
    }

    const fallo = esquemaIngreso.safeParse({ correo: 'correo-invalido', contrasena: '' });
    expect(fallo.success).toBe(false);
  });

  it('acepta propiedad válida con URL HTTPS, ruta local subida o sin imagen', () => {
    expect(esquemaCrearPropiedad.safeParse(PROPIEDAD_BASE_VALIDA).success).toBe(true);

    const conArchivoLocal = esquemaCrearPropiedad.safeParse({
      ...PROPIEDAD_BASE_VALIDA,
      imagenPrincipal: '/api/archivos/c113d74c-506f-4790-9144-df3144db6138.webp',
    });
    expect(conArchivoLocal.success).toBe(true);

    const sinImagen = esquemaCrearPropiedad.safeParse({
      ...PROPIEDAD_BASE_VALIDA,
      imagenPrincipal: '',
    });
    expect(sinImagen.success).toBe(true);
    if (sinImagen.success) {
      expect(sinImagen.data.imagenPrincipal).toBeNull();
    }
  });

  it('rechaza casos límite: precio cero/negativo, 3 decimales, título vacío e imagen insegura', () => {
    expect(
      esquemaCrearPropiedad.safeParse({ ...PROPIEDAD_BASE_VALIDA, precioUsd: 0 }).success
    ).toBe(false);
    expect(
      esquemaCrearPropiedad.safeParse({ ...PROPIEDAD_BASE_VALIDA, precioUsd: -1200 }).success
    ).toBe(false);
    expect(
      esquemaCrearPropiedad.safeParse({ ...PROPIEDAD_BASE_VALIDA, precioUsd: 100.123 }).success
    ).toBe(false);
    expect(
      esquemaCrearPropiedad.safeParse({ ...PROPIEDAD_BASE_VALIDA, titulo: '   ' }).success
    ).toBe(false);
    expect(
      esquemaCrearPropiedad.safeParse({
        ...PROPIEDAD_BASE_VALIDA,
        imagenPrincipal: 'javascript:alert(1)',
      }).success
    ).toBe(false);
    expect(
      esquemaCrearPropiedad.safeParse({
        ...PROPIEDAD_BASE_VALIDA,
        imagenPrincipal: 'http://sitio-inseguro.bo/foto.jpg',
      }).success
    ).toBe(false);
  });

  it('exige observaciones obligatorias de al menos 10 caracteres al devolver una propiedad', () => {
    expect(esquemaDevolverPropiedad.safeParse({ observaciones: '' }).success).toBe(false);
    expect(esquemaDevolverPropiedad.safeParse({ observaciones: 'Corto' }).success).toBe(false);
    expect(
      esquemaDevolverPropiedad.safeParse({
        observaciones: 'Especifica la superficie construida y adjunta foto interior.',
      }).success
    ).toBe(true);
  });

  it('bloquea rutas maliciosas en UUID y nombres de archivo (Path Traversal / SVG)', () => {
    expect(esquemaIdUuid.safeParse('no-es-uuid').success).toBe(false);
    expect(esquemaNombreArchivoSeguro.safeParse('../../.env').success).toBe(false);
    expect(
      esquemaNombreArchivoSeguro.safeParse('c113d74c-506f-4790-9144-df3144db6138.svg').success
    ).toBe(false);
    expect(
      esquemaNombreArchivoSeguro.safeParse('c113d74c-506f-4790-9144-df3144db6138.jpg').success
    ).toBe(true);
  });

  it('valida variables de entorno con mensajes en español', () => {
    expect(() => validarEntorno({ SECRETO_SESION: 'corto' })).toThrow(
      /DATABASE_URL es obligatoria/
    );
  });

  it('formatea ciudad y zona sin duplicar prefijos como Zona o Barrio', () => {
    expect(formatearUbicacion('La Paz', 'Calacoto')).toBe('La Paz — Zona Calacoto');
    expect(formatearUbicacion('Sucre', 'Zona Central')).toBe('Sucre — Zona Central');
    expect(formatearUbicacion('Tarija', 'Barrio Las Panosas')).toBe('Tarija — Barrio Las Panosas');
    expect(formatearUbicacion('Santa Cruz', '  Equipetrol Norte  ')).toBe(
      'Santa Cruz — Zona Equipetrol Norte'
    );
  });
});
