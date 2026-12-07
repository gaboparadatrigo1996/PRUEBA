import type { Prisma } from '@prisma/client';

import { clientePrisma } from '@/repositorios/cliente-prisma';

export interface RegistroTipoCambioBd {
  id: string;
  valorVenta: Prisma.Decimal;
  valorCompra: Prisma.Decimal | null;
  fechaReferencia: Date;
  fuente: string;
  consultadoEn: Date;
}

export async function obtenerUltimoTipoCambioOficialBd(): Promise<RegistroTipoCambioBd | null> {
  return clientePrisma.tipoCambioOficial.findFirst({
    orderBy: { consultadoEn: 'desc' },
  });
}

export async function registrarTipoCambioOficialBd(datos: {
  valorVenta: Prisma.Decimal;
  valorCompra: Prisma.Decimal | null;
  fechaReferencia: Date;
  fuente: string;
}): Promise<RegistroTipoCambioBd> {
  return clientePrisma.tipoCambioOficial.create({
    data: {
      valorVenta: datos.valorVenta,
      valorCompra: datos.valorCompra,
      fechaReferencia: datos.fechaReferencia,
      fuente: datos.fuente,
    },
  });
}
