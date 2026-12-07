import { responderError, responderExito } from '@/librerias/respuesta-api';
import { exigirRol } from '@/librerias/sesion';
import {
  actualizarCategoriaPorSupervisor,
  eliminarCategoriaPorSupervisor,
} from '@/servicios/servicio-categorias';
import { esquemaActualizarCategoria } from '@/validaciones/categorias';
import { esquemaIdUuid } from '@/validaciones/comunes';

interface ContextoRutaCategoria {
  params: Promise<{ id: string }>;
}

/**
 * PUT /api/categorias/[id]
 * Exclusivo para SUPERVISOR: edita nombre o descripción de una categoría existente.
 */
export async function PUT(solicitud: Request, { params }: ContextoRutaCategoria) {
  try {
    await exigirRol('SUPERVISOR');

    const { id } = await params;
    const idValidado = esquemaIdUuid.parse(id);

    const cuerpoCrudo: unknown = await solicitud.json();
    const datos = esquemaActualizarCategoria.parse(cuerpoCrudo);

    const actualizada = await actualizarCategoriaPorSupervisor(idValidado, datos);
    return responderExito(actualizada);
  } catch (error) {
    return responderError(error);
  }
}

/**
 * DELETE /api/categorias/[id]
 * Exclusivo para SUPERVISOR: elimina una categoría sin propiedades asociadas.
 */
export async function DELETE(_solicitud: Request, { params }: ContextoRutaCategoria) {
  try {
    await exigirRol('SUPERVISOR');

    const { id } = await params;
    const idValidado = esquemaIdUuid.parse(id);

    await eliminarCategoriaPorSupervisor(idValidado);
    return responderExito({ mensaje: 'Categoría eliminada correctamente.' });
  } catch (error) {
    return responderError(error);
  }
}
