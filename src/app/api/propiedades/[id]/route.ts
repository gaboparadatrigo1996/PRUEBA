import type { NextRequest } from 'next/server';

import { leerCuerpoJson, responderError, responderExito } from '@/librerias/respuesta-api';
import { exigirRol, exigirSesion } from '@/librerias/sesion';
import {
  actualizarPropiedadDeAgente,
  eliminarPropiedadDeAgente,
  eliminarPropiedadPorSupervisor,
  obtenerDetallePropiedadDelAgente,
} from '@/servicios/servicio-propiedades';
import { esquemaIdUuid } from '@/validaciones/comunes';
import { esquemaActualizarPropiedad } from '@/validaciones/propiedades';

interface ContextoRutaId {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/propiedades/[id]
 * Agente autenticado: consulta una propiedad propia (403 si pertenece a otro agente).
 */
export async function GET(_solicitud: NextRequest, contexto: ContextoRutaId) {
  try {
    const agente = await exigirRol('AGENTE');
    const { id } = await contexto.params;
    const idValidado = esquemaIdUuid.parse(id);

    const propiedad = await obtenerDetallePropiedadDelAgente(idValidado, agente.id);
    return responderExito(propiedad);
  } catch (error) {
    return responderError(error);
  }
}

/**
 * PUT /api/propiedades/[id]
 * Agente autenticado: edita una propiedad propia en BORRADOR, DEVUELTA o APROBADA.
 * Si estaba APROBADA vuelve automáticamente a BORRADOR para nueva revisión editorial.
 */
export async function PUT(solicitud: NextRequest, contexto: ContextoRutaId) {
  try {
    const agente = await exigirRol('AGENTE');
    const { id } = await contexto.params;
    const idValidado = esquemaIdUuid.parse(id);

    const cuerpo = await leerCuerpoJson(solicitud);
    const datos = esquemaActualizarPropiedad.parse(cuerpo);

    const actualizada = await actualizarPropiedadDeAgente(idValidado, agente.id, datos);
    return responderExito(actualizada);
  } catch (error) {
    return responderError(error);
  }
}

/**
 * DELETE /api/propiedades/[id]
 * - Agente: elimina una propiedad propia únicamente si está en BORRADOR o DEVUELTA.
 * - Supervisor: puede eliminar cualquier propiedad independientemente de su estado.
 */
export async function DELETE(_solicitud: NextRequest, contexto: ContextoRutaId) {
  try {
    const sesion = await exigirSesion();
    const { id } = await contexto.params;
    const idValidado = esquemaIdUuid.parse(id);

    if (sesion.rol === 'SUPERVISOR') {
      await eliminarPropiedadPorSupervisor(idValidado);
    } else {
      await eliminarPropiedadDeAgente(idValidado, sesion.id);
    }

    return responderExito({ mensaje: 'Propiedad eliminada correctamente.' });
  } catch (error) {
    return responderError(error);
  }
}
