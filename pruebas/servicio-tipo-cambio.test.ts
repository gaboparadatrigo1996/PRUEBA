import { Prisma } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { reiniciarCacheEntorno } from '@/configuracion/entorno';
import { ErrorServicioExterno } from '@/librerias/errores';
import { mapearPropiedadPublica } from '@/servicios/servicio-propiedades';
import {
  calcularPrecioBolivianos,
  obtenerTipoCambioOficial,
  reiniciarCacheTipoCambio,
} from '@/servicios/servicio-tipo-cambio';

const RESPUESTA_BCB_REAL = {
  tc_oficial: {
    regimen: 'flexible',
    valor: 12.09,
    base: 12.09,
    compra: 12.09,
    venta: 12.09,
    moneda: 'USD/BOB',
    fecha: '2026-12-07',
    fuente: 'Banco Central de Bolivia (bcb.gob.bo)',
    actualizado: '2026-12-07T19:34:03.847799+00:00',
    desactualizado: false,
  },
  fuente: 'Banco Central de Bolivia (bcb.gob.bo)',
};

describe('Servicio de tipo de cambio oficial (servidor)', () => {
  beforeEach(() => {
    process.env.DATABASE_URL = 'postgresql://inmobiliaria:local@localhost:5432/portal_inmobiliario';
    process.env.SECRETO_SESION = 'secreto-de-pruebas-automatizadas-con-mas-de-32-caracteres';
    process.env.URL_API_TIPO_CAMBIO = 'https://apibcb.cucu.bo/api/v1/tc/oficial';
    process.env.TIMEOUT_API_TIPO_CAMBIO_MS = '2000';
    reiniciarCacheEntorno();
    reiniciarCacheTipoCambio();
  });

  it('calcula el equivalente en bolivianos con precisión Decimal y redondeo mitad arriba', () => {
    const precioUsd = new Prisma.Decimal('125450.55');
    const tc = new Prisma.Decimal('12.0900');

    // 125450.55 * 12.09 = 1516697.1495 -> 1516697.15
    const resultado = calcularPrecioBolivianos(precioUsd, tc);
    expect(resultado.toFixed(2)).toBe('1516697.15');
  });

  it('consume la API externa simulada y valida la estructura real del BCB con Zod', async () => {
    const fetchSimulado = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify(RESPUESTA_BCB_REAL), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const cotizacion = await obtenerTipoCambioOficial({
      forzarConsulta: true,
      omitirCache: true,
      omitirPersistencia: true,
      fetchPersonalizado: fetchSimulado,
    });

    expect(fetchSimulado).toHaveBeenCalledTimes(1);
    expect(cotizacion.origen).toBe('api_externa');
    expect(cotizacion.valorVenta.toFixed(4)).toBe('12.0900');
    expect(cotizacion.moneda).toBe('USD/BOB');
    expect(cotizacion.aviso).toBeNull();
  });

  it('reintenta una vez ante fallo transitorio y tiene éxito en el segundo intento', async () => {
    const fetchSimulado = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new Error('Fallo temporal de red'))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(RESPUESTA_BCB_REAL), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    const cotizacion = await obtenerTipoCambioOficial({
      forzarConsulta: true,
      omitirCache: true,
      omitirPersistencia: true,
      fetchPersonalizado: fetchSimulado,
    });

    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    expect(cotizacion.origen).toBe('api_externa');
    expect(cotizacion.valorVenta.toFixed(2)).toBe('12.09');
  });

  it('respalda con el último tipo de cambio oficial guardado en BD si la API externa falla', async () => {
    const fechaHistorica = new Date('2026-12-06T12:00:00.000Z');
    const fetchFallido = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => new Response('Servicio no disponible', { status: 503 }));

    const cotizacion = await obtenerTipoCambioOficial({
      forzarConsulta: true,
      omitirCache: true,
      omitirPersistencia: true,
      fetchPersonalizado: fetchFallido,
      obtenerRespaldoPersonalizado: async () => ({
        valorVenta: new Prisma.Decimal('12.0500'),
        valorCompra: new Prisma.Decimal('12.0500'),
        fechaReferencia: fechaHistorica,
        fuente: 'Banco Central de Bolivia (bcb.gob.bo)',
      }),
    });

    expect(fetchFallido).toHaveBeenCalledTimes(2);
    expect(cotizacion.origen).toBe('respaldo_bd');
    expect(cotizacion.valorVenta.toFixed(4)).toBe('12.0500');
    expect(cotizacion.fechaReferencia.toISOString()).toBe(fechaHistorica.toISOString());
    expect(cotizacion.aviso).toContain('no respondió temporalmente');
  });

  it('lanza ErrorServicioExterno (503) cuando la API falla y no existe respaldo en BD', async () => {
    const fetchMalFormado = vi.fn<typeof fetch>().mockImplementation(
      async () =>
        new Response(JSON.stringify({ inesperado: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
    );

    await expect(
      obtenerTipoCambioOficial({
        forzarConsulta: true,
        omitirCache: true,
        omitirPersistencia: true,
        fetchPersonalizado: fetchMalFormado,
        obtenerRespaldoPersonalizado: async () => null,
      })
    ).rejects.toMatchObject({
      codigoEstado: 503,
      codigo: 'ERROR_SERVICIO_EXTERNO',
    });

    await expect(
      obtenerTipoCambioOficial({
        forzarConsulta: true,
        omitirCache: true,
        omitirPersistencia: true,
        fetchPersonalizado: fetchMalFormado,
        obtenerRespaldoPersonalizado: async () => null,
      })
    ).rejects.toBeInstanceOf(ErrorServicioExterno);
  });

  it('recalcula precioBob y fechaTipoCambio al vuelo con el TC oficial vigente y respeta respaldo si falta', () => {
    const registroHistorico = {
      id: '40000000-0000-4000-8000-000000000099',
      titulo: 'Terreno en Alto Irpavi',
      imagenPrincipal: null,
      imagenes: [],
      fechaPublicacion: new Date('2026-12-07T22:01:00.000Z'),
      ciudad: 'La Paz',
      zona: 'Irpavi',
      descripcion: 'Terreno amplio con servicios básicos completos y documentación al día.',
      precioUsd: new Prisma.Decimal('20000.00'),
      tipoCambioAplicado: new Prisma.Decimal('12.0900'),
      precioBob: new Prisma.Decimal('241800.00'),
      fechaTipoCambio: new Date('2026-12-07T12:00:00.000Z'),
      categoria: { id: '20000000-0000-4000-8000-000000000003', nombre: 'Terreno' },
      agente: {
        id: '10000000-0000-4000-8000-000000000002',
        nombreCompleto: 'Carlos Mendoza Rojas',
        correo: 'agente.carlos@inmobiliaria.bo',
        telefono: '+591 72045618',
      },
    };

    const recalculado = mapearPropiedadPublica(registroHistorico, {
      valorVenta: new Prisma.Decimal('12.1000'),
      valorCompra: new Prisma.Decimal('12.1000'),
      moneda: 'USD/BOB',
      fechaReferencia: new Date('2026-12-08T12:00:00.000Z'),
      fuente: 'Banco Central de Bolivia (bcb.gob.bo)',
      origen: 'api_externa',
      aviso: null,
    });

    expect(recalculado.tipoCambioAplicado).toBe(12.1);
    expect(recalculado.precioBob).toBe(242000);
    expect(recalculado.fechaTipoCambio).toBe('2026-12-08T12:00:00.000Z');

    const respaldo = mapearPropiedadPublica(registroHistorico, null);
    expect(respaldo.tipoCambioAplicado).toBe(12.09);
    expect(respaldo.precioBob).toBe(241800);
    expect(respaldo.fechaTipoCambio).toBe('2026-12-07T12:00:00.000Z');
  });
});
