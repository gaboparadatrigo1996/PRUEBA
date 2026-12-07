import { responderError, responderExito } from '@/librerias/respuesta-api';
import { exigirRol } from '@/librerias/sesion';
import {
  crearCategoriaPorSupervisor,
  obtenerCatalogoCategorias,
} from '@/servicios/servicio-categorias';
import { esquemaCrearCategoria } from '@/validaciones/categorias';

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

/**
 * POST /api/categorias
 * Exclusivo para SUPERVISOR: registra una nueva categoría inmobiliaria.
 */
export async function POST(solicitud: Request) {
  try {
    await exigirRol('SUPERVISOR');

    const cuerpoCrudo: unknown = await solicitud.json();
    const datos = esquemaCrearCategoria.parse(cuerpoCrudo);
    const creada = await crearCategoriaPorSupervisor(datos);

    return responderExito(creada, 201);
  } catch (error) {
    return responderError(error);
  }
}
