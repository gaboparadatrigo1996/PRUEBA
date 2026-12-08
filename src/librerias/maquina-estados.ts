import { ErrorConflictoEstado } from '@/librerias/errores';
import type { EstadoPropiedad } from '@/tipos/dominio';

/**
 * Máquina de estados estricta del ciclo editorial de propiedades.
 *
 * Transiciones válidas:
 * - BORRADOR     -> EN_REVISION (envío inicial del agente)
 * - EN_REVISION  -> APROBADA    (aprobación del supervisor; asigna fecha_publicacion)
 * - EN_REVISION  -> DEVUELTA    (devolución del supervisor con observaciones obligatorias)
 * - DEVUELTA     -> EN_REVISION (reenvío del agente tras corregir observaciones)
 * - APROBADA     -> BORRADOR    (edición por el agente dueño; retira publicación hasta nueva revisión)
 */
const TRANSICIONES_PERMITIDAS: Record<EstadoPropiedad, readonly EstadoPropiedad[]> = {
  BORRADOR: ['EN_REVISION'],
  EN_REVISION: ['APROBADA', 'DEVUELTA'],
  DEVUELTA: ['EN_REVISION'],
  APROBADA: ['BORRADOR'],
};

const ETIQUETAS_ESTADO: Record<EstadoPropiedad, string> = {
  BORRADOR: 'Borrador',
  EN_REVISION: 'En revisión',
  DEVUELTA: 'Devuelta',
  APROBADA: 'Aprobada',
};

export function obtenerEtiquetaEstado(estado: EstadoPropiedad): string {
  return ETIQUETAS_ESTADO[estado];
}

export function puedeTransicionarEstado(
  estadoActual: EstadoPropiedad,
  estadoDestino: EstadoPropiedad
): boolean {
  return TRANSICIONES_PERMITIDAS[estadoActual].includes(estadoDestino);
}

export function exigirTransicionValida(
  estadoActual: EstadoPropiedad,
  estadoDestino: EstadoPropiedad
): void {
  if (!puedeTransicionarEstado(estadoActual, estadoDestino)) {
    throw new ErrorConflictoEstado(
      `Transición de estado no permitida: una propiedad en estado «${obtenerEtiquetaEstado(estadoActual)}» no puede pasar a «${obtenerEtiquetaEstado(estadoDestino)}».`
    );
  }
}

/**
 * Un agente dueño puede editar sus propiedades en Borrador, Devuelta o Aprobada
 * (en Aprobada vuelve automáticamente a Borrador para pasar nueva revisión editorial).
 * Solo queda bloqueada mientras está En revisión.
 */
export function puedeEditarPropiedadAgente(estado: EstadoPropiedad): boolean {
  return estado === 'BORRADOR' || estado === 'DEVUELTA' || estado === 'APROBADA';
}

/**
 * Un agente dueño solo puede eliminar propiedades que aún no están en revisión ni aprobadas.
 * La eliminación en cualquier estado (incluidas aprobadas y en revisión) corresponde al supervisor.
 */
export function puedeEliminarPropiedadAgente(estado: EstadoPropiedad): boolean {
  return estado === 'BORRADOR' || estado === 'DEVUELTA';
}

export function puedeEditarOEliminarPropiedad(estado: EstadoPropiedad): boolean {
  return puedeEliminarPropiedadAgente(estado);
}

export function exigirPropiedadEditable(
  estado: EstadoPropiedad,
  accion: 'editar' | 'eliminar'
): void {
  if (accion === 'editar') {
    if (!puedeEditarPropiedadAgente(estado)) {
      throw new ErrorConflictoEstado(
        `No se puede editar una propiedad en estado «${obtenerEtiquetaEstado(estado)}» mientras un supervisor la está evaluando.`
      );
    }
    return;
  }

  if (!puedeEliminarPropiedadAgente(estado)) {
    throw new ErrorConflictoEstado(
      `No se puede eliminar una propiedad en estado «${obtenerEtiquetaEstado(estado)}» desde el rol de agente. Solo es posible en Borrador o Devuelta; un supervisor puede eliminarla en cualquier estado.`
    );
  }
}
