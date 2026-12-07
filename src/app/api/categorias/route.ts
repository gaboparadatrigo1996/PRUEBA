import { responderError, responderExito } from '@/librerias/respuesta-api';
import { obtenerCatalogoCategorias } from '@/servicios/servicio-categorias';

/**
 * GET /api/categorias
 * Público: devuelve el catálogo de categorías inmobiliarias ordenadas alfabéticamente.
 */
export async function GET() {
  try {
    const categorias = await obtenerCatalogoCategorias();
    return responderExito(categorias);
  } catch (error) {
    return responderError(error);
  }
}
