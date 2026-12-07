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
 * - APROBADA     -> (estado terminal; no admite transiciones)
 */
const TRANSICIONES_PERMITIDAS: Record<EstadoPropiedad, readonly EstadoPropiedad[]> = {
  BORRADOR: ['EN_REVISION'],
  EN_REVISION: ['APROBADA', 'DEVUELTA'],
  DEVUELTA: ['EN_REVISION'],
  APROBADA: [],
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

export function puedeEditarOEliminarPropiedad(estado: EstadoPropiedad): boolean {
  return estado === 'BORRADOR' || estado === 'DEVUELTA';
}

export function exigirPropiedadEditable(
  estado: EstadoPropiedad,
  accion: 'editar' | 'eliminar'
): void {
  if (!puedeEditarOEliminarPropiedad(estado)) {
    throw new ErrorConflictoEstado(
      `No se puede ${accion} una propiedad en estado «${obtenerEtiquetaEstado(estado)}». Solo es posible en estado Borrador o Devuelta.`
    );
  }
}
