/**
 * Extrae de forma segura el primer valor de texto de un parámetro `searchParams` de Next.js.
 */
export function obtenerPrimerParametroUrl(
  valor: string | string[] | undefined
): string | undefined {
  if (typeof valor === 'string') {
    return valor;
  }
  return Array.isArray(valor) ? valor[0] : undefined;
}
