import { PrismaClient } from '@prisma/client';

/**
 * Instancia singleton de PrismaClient para evitar agotamiento de conexiones
 * durante recargas en caliente (HMR) en desarrollo con Next.js.
 */
const contextoGlobal = globalThis as unknown as {
  clientePrisma?: PrismaClient;
};

export const clientePrisma =
  contextoGlobal.clientePrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  contextoGlobal.clientePrisma = clientePrisma;
}
