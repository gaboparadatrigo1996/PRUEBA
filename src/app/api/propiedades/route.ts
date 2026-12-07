import type { NextRequest } from 'next/server';

import { leerCuerpoJson, responderError, responderExito } from '@/librerias/respuesta-api';
import { exigirRol } from '@/librerias/sesion';
import {
  crearPropiedadDeAgente,
  obtenerPropiedadesDelAgente,
} from '@/servicios/servicio-propiedades';
import { esquemaCrearPropiedad, esquemaFiltrosAgente } from '@/validaciones/propiedades';

/**
 * GET /api/propiedades
 * Agente autenticado: lista exclusivamente sus propias propiedades.
 */
export async function GET(solicitud: NextRequest) {
  try {
    const agente = await exigirRol('AGENTE');
    const parametros = solicitud.nextUrl.searchParams;
    const filtros = esquemaFiltrosAgente.parse({
      estado: parametros.get('estado') ?? undefined,
      busqueda: parametros.get('busqueda') ?? undefined,
      pagina: parametros.get('pagina') ?? undefined,
      limite: parametros.get('limite') ?? undefined,
    });

    const resultado = await obtenerPropiedadesDelAgente(agente.id, filtros);
    return responderExito(resultado.elementos, 200, {
      paginacion: resultado.paginacion,
    });
  } catch (error) {
    return responderError(error);
  }
}

/**
 * POST /api/propiedades
 * Agente autenticado: crea una nueva propiedad en estado BORRADOR y calcula precio en Bs en servidor.
 */
export async function POST(solicitud: NextRequest) {
  try {
    const agente = await exigirRol('AGENTE');
    const cuerpo = await leerCuerpoJson(solicitud);
    const datos = esquemaCrearPropiedad.parse(cuerpo);

    const propiedad = await crearPropiedadDeAgente(agente.id, datos);
    return responderExito(propiedad, 201);
  } catch (error) {
    return responderError(error);
  }
}
