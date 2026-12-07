import { Prisma } from '@prisma/client';

import { ErrorServicioExterno } from '@/librerias/errores';
import { obtenerUltimoTipoCambioOficialBd } from '@/repositorios/repositorio-tipo-cambio';

export interface ResultadoTipoCambioOficial {
  valorVenta: Prisma.Decimal;
  valorCompra: Prisma.Decimal | null;
  fechaReferencia: Date;
  fuente: string;
  origen: 'api_externa' | 'respaldo_bd';
}

/**
 * Calcula el equivalente en bolivianos con precisión decimal exacta (redondeo mitad arriba a 2 decimales).
 */
export function calcularPrecioBolivianos(
  precioUsd: Prisma.Decimal,
  tipoCambioVenta: Prisma.Decimal
): Prisma.Decimal {
  return precioUsd.mul(tipoCambioVenta).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/**
 * Interfaz del servicio de tipo de cambio oficial del BCB (consumo exclusivo en servidor).
 * En Fase 4 utiliza el último registro oficial persistido en BD;
 * en Fase 5 se conectará en vivo con `apibcb.cucu.bo` con timeout, validación Zod, reintento y respaldo en BD.
 */
export async function obtenerTipoCambioOficial(): Promise<ResultadoTipoCambioOficial> {
  const ultimoRegistro = await obtenerUltimoTipoCambioOficialBd();

  if (!ultimoRegistro) {
    throw new ErrorServicioExterno(
      'No se pudo obtener el tipo de cambio oficial del BCB y no existe un respaldo histórico disponible.'
    );
  }

  return {
    valorVenta: ultimoRegistro.valorVenta,
    valorCompra: ultimoRegistro.valorCompra,
    fechaReferencia: ultimoRegistro.fechaReferencia,
    fuente: ultimoRegistro.fuente,
    origen: 'respaldo_bd',
  };
}
