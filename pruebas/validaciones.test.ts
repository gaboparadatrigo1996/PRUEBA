import { describe, expect, it } from 'vitest';

import { validarEntorno } from '@/configuracion/entorno';
import {
  construirEnlaceCorreoContacto,
  construirEnlaceTelefono,
  construirEnlaceWhatsapp,
  formatearTelefonoMostrar,
  formatearUbicacion,
  normalizarTelefonoParaEnlace,
} from '@/librerias/formato';
import { esquemaIngreso } from '@/validaciones/autenticacion';
import { esquemaCrearCategoria } from '@/validaciones/categorias';
import { esquemaIdUuid, esquemaNombreArchivoSeguro } from '@/validaciones/comunes';
import { esquemaCrearPropiedad, esquemaImagenesGaleria } from '@/validaciones/propiedades';
import { esquemaDevolverPropiedad } from '@/validaciones/revisiones';
import { esquemaActualizarUsuario, esquemaCrearUsuario } from '@/validaciones/usuarios';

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

  it('valida gestión de categorías y límites de la galería múltiple de fotos', () => {
    expect(esquemaCrearCategoria.safeParse({ nombre: 'A' }).success).toBe(false);
    const catOk = esquemaCrearCategoria.safeParse({
      nombre: '  Galpón industrial  ',
      descripcion: '',
    });
    expect(catOk.success).toBe(true);
    if (catOk.success) {
      expect(catOk.data.nombre).toBe('Galpón industrial');
      expect(catOk.data.descripcion).toBeNull();
    }

    const galeriaOk = esquemaImagenesGaleria.safeParse([
      'https://images.unsplash.com/photo-1',
      'https://images.unsplash.com/photo-1',
    ]);
    expect(galeriaOk.success).toBe(true);
    if (galeriaOk.success) {
      expect(galeriaOk.data).toHaveLength(1);
    }

    expect(esquemaImagenesGaleria.safeParse(['http://insegura.bo/foto.jpg']).success).toBe(false);
    expect(
      esquemaImagenesGaleria.safeParse([
        'https://a.bo/1.jpg',
        'https://a.bo/2.jpg',
        'https://a.bo/3.jpg',
        'https://a.bo/4.jpg',
        'https://a.bo/5.jpg',
        'https://a.bo/6.jpg',
        'https://a.bo/7.jpg',
      ]).success
    ).toBe(false);
  });

  it('valida alta y actualización interna de agentes/supervisores con fortaleza de contraseña', () => {
    expect(
      esquemaCrearUsuario.safeParse({
        nombreCompleto: 'Valeria Morales',
        correo: 'valeria@inmobiliaria.bo',
        contrasena: 'debil',
        rol: 'AGENTE',
      }).success
    ).toBe(false);

    const usuarioOk = esquemaCrearUsuario.safeParse({
      nombreCompleto: '  Valeria Morales  ',
      correo: '  VALERIA@Inmobiliaria.BO ',
      contrasena: 'Agente2026!',
    });
    expect(usuarioOk.success).toBe(true);
    if (usuarioOk.success) {
      expect(usuarioOk.data.rol).toBe('AGENTE');
      expect(usuarioOk.data.correo).toBe('valeria@inmobiliaria.bo');
    }

    expect(esquemaActualizarUsuario.safeParse({}).success).toBe(false);
    expect(esquemaActualizarUsuario.safeParse({ activo: false }).success).toBe(true);
    expect(esquemaActualizarUsuario.safeParse({ telefono: '+591 72045618' }).success).toBe(true);

    const telefonoLimpio = esquemaActualizarUsuario.safeParse({ telefono: '   ' });
    expect(telefonoLimpio.success).toBe(true);
    if (telefonoLimpio.success) {
      expect(telefonoLimpio.data.telefono).toBeNull();
    }

    expect(esquemaActualizarUsuario.safeParse({ telefono: 'abc-123' }).success).toBe(false);
    expect(esquemaActualizarUsuario.safeParse({ telefono: '12345' }).success).toBe(false);
  });

  it('normaliza teléfonos de Bolivia y construye enlaces seguros de WhatsApp, llamada y correo', () => {
    expect(normalizarTelefonoParaEnlace('72045618')).toBe('59172045618');
    expect(normalizarTelefonoParaEnlace('+591 7204-5618')).toBe('59172045618');
    expect(normalizarTelefonoParaEnlace('00591 76491205')).toBe('59176491205');
    expect(normalizarTelefonoParaEnlace('123')).toBeNull();

    expect(formatearTelefonoMostrar('+591 72045618')).toBe('+591 7204 5618');
    expect(formatearTelefonoMostrar('76491205')).toBe('+591 7649 1205');
    expect(formatearTelefonoMostrar('   ')).toBeNull();

    expect(construirEnlaceTelefono('+591 72045618')).toBe('tel:+59172045618');
    expect(construirEnlaceWhatsapp('+591 72045618', 'Hola, consulta sobre casa')).toBe(
      'https://wa.me/59172045618?text=Hola%2C%20consulta%20sobre%20casa'
    );
    expect(construirEnlaceWhatsapp(null, 'Hola')).toBeNull();

    expect(
      construirEnlaceCorreoContacto(
        'agente.carlos@inmobiliaria.bo',
        'Consulta propiedad',
        'Hola Carlos'
      )
    ).toBe('mailto:agente.carlos@inmobiliaria.bo?subject=Consulta%20propiedad&body=Hola%20Carlos');
  });
});
