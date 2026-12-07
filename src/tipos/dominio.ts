/**
 * Tipos base compartidos del dominio inmobiliario.
 * Se ampliarán progresivamente conforme se incorporen Prisma, autenticación y propiedades.
 */

export type RolUsuario = 'AGENTE' | 'SUPERVISOR';

export type EstadoPropiedad = 'BORRADOR' | 'EN_REVISION' | 'DEVUELTA' | 'APROBADA';

export type DecisionRevision = 'APROBADA' | 'DEVUELTA';

export interface MetadatosPaginacion {
  pagina: number;
  limite: number;
  total: number;
  totalPaginas: number;
}

export interface RespuestaApiExitosa<T> {
  exito: true;
  datos: T;
  meta?: Record<string, unknown>;
}

export interface RespuestaApiError {
  exito: false;
  error: {
    codigo: string;
    mensaje: string;
    detalles?: Record<string, string[]>;
  };
}

export type RespuestaApi<T> = RespuestaApiExitosa<T> | RespuestaApiError;
