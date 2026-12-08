/**
 * Tipos compartidos y DTOs serializables del dominio inmobiliario.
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

export interface CategoriaDto {
  id: string;
  nombre: string;
  descripcion: string | null;
}

export interface CategoriaConConteoDto extends CategoriaDto {
  totalPropiedades: number;
}

export interface UsuarioGestionDto {
  id: string;
  nombreCompleto: string;
  correo: string;
  telefono: string | null;
  rol: RolUsuario;
  activo: boolean;
  creadoEn: string;
  totalPropiedades: number;
  totalRevisiones: number;
}

export interface RevisionResumenDto {
  id: string;
  decision: DecisionRevision;
  observaciones: string | null;
  creadoEn: string;
  supervisor: {
    id: string;
    nombreCompleto: string;
  };
}

export interface PropiedadPublicaDto {
  id: string;
  titulo: string;
  imagenPrincipal: string | null;
  imagenesGaleria: string[];
  fechaPublicacion: string;
  ciudad: string;
  zona: string;
  descripcion: string;
  precioUsd: number;
  tipoCambioAplicado: number;
  precioBob: number;
  fechaTipoCambio: string;
  categoria: {
    id: string;
    nombre: string;
  };
  agente: {
    id: string;
    nombreCompleto: string;
    correo: string;
    telefono: string | null;
  };
}

export interface PropiedadGestionDto {
  id: string;
  titulo: string;
  imagenPrincipal: string | null;
  imagenesGaleria: string[];
  fechaPublicacion: string | null;
  ciudad: string;
  zona: string;
  descripcion: string;
  precioUsd: number;
  tipoCambioAplicado: number;
  precioBob: number;
  fechaTipoCambio: string;
  estado: EstadoPropiedad;
  creadoEn: string;
  actualizadoEn: string;
  categoria: {
    id: string;
    nombre: string;
  };
  agente: {
    id: string;
    nombreCompleto: string;
    correo: string;
    telefono: string | null;
  };
  revisiones: RevisionResumenDto[];
}

export interface RevisionHistorialDto {
  id: string;
  decision: DecisionRevision;
  observaciones: string | null;
  creadoEn: string;
  supervisor: {
    id: string;
    nombreCompleto: string;
  };
  propiedad: {
    id: string;
    titulo: string;
    ciudad: string;
    zona: string;
    estado: EstadoPropiedad;
    precioUsd: number;
    precioBob: number;
    fechaPublicacion: string | null;
    categoria: {
      id: string;
      nombre: string;
    };
    agente: {
      id: string;
      nombreCompleto: string;
    };
  };
}

export interface ResultadoPaginado<T> {
  elementos: T[];
  paginacion: MetadatosPaginacion;
}

export interface VistaPreviaTipoCambioDto {
  valorVenta: number;
  fechaReferencia: string;
  fuente: string;
  origen: 'api_externa' | 'respaldo_bd';
  aviso: string | null;
}
