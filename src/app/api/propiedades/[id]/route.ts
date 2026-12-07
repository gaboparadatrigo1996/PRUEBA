import type { NextRequest } from 'next/server';

import { leerCuerpoJson, responderError, responderExito } from '@/librerias/respuesta-api';
import { exigirRol } from '@/librerias/sesion';
import {
  actualizarPropiedadDeAgente,
  eliminarPropiedadDeAgente,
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
 * Agente autenticado: edita una propiedad propia solo si está en BORRADOR o DEVUELTA.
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
 * Agente autenticado: elimina una propiedad propia solo si está en BORRADOR o DEVUELTA.
 */
export async function DELETE(_solicitud: NextRequest, contexto: ContextoRutaId) {
  try {
    const agente = await exigirRol('AGENTE');
    const { id } = await contexto.params;
    const idValidado = esquemaIdUuid.parse(id);

    await eliminarPropiedadDeAgente(idValidado, agente.id);
    return responderExito({ mensaje: 'Propiedad eliminada correctamente.' });
  } catch (error) {
    return responderError(error);
  }
}
