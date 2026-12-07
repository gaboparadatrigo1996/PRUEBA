/**
 * Hook oficial de inicialización de Next.js.
 * Valida las variables de entorno en cuanto arranca el servidor Node.js.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { obtenerEntorno } = await import('@/configuracion/entorno');
    obtenerEntorno();
  }
}
