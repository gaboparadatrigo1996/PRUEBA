/**
 * Jerarquía centralizada de errores de dominio y HTTP en español.
 * Permite que servicios y repositorios lancen errores semánticos sin acoplarse
 * directamente a detalles de Next.js ni filtrar información interna al cliente.
 */

export type DetallesErrorValidacion = Record<string, string[]>;

export class ErrorAplicacion extends Error {
  public readonly mensaje: string;
  public readonly codigoEstado: number;
  public readonly codigo: string;
  public readonly detalles?: DetallesErrorValidacion;

  constructor(
    mensaje: string,
    codigoEstado: number,
    codigo: string,
    detalles?: DetallesErrorValidacion
  ) {
    super(mensaje);
    this.name = new.target.name;
    this.mensaje = mensaje;
    this.codigoEstado = codigoEstado;
    this.codigo = codigo;
    this.detalles = detalles;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ErrorValidacion extends ErrorAplicacion {
  constructor(
    mensaje = 'Los datos enviados no son válidos.',
    detalles?: DetallesErrorValidacion,
    codigoEstado = 400
  ) {
    super(mensaje, codigoEstado, 'ERROR_VALIDACION', detalles);
  }
}

export class ErrorNoAutenticado extends ErrorAplicacion {
  constructor(mensaje = 'Debes iniciar sesión para realizar esta acción.') {
    super(mensaje, 401, 'NO_AUTENTICADO');
  }
}

export class ErrorNoAutorizado extends ErrorAplicacion {
  constructor(mensaje = 'No tienes permisos para acceder a este recurso.') {
    super(mensaje, 403, 'NO_AUTORIZADO');
  }
}

export class ErrorNoEncontrado extends ErrorAplicacion {
  constructor(mensaje = 'El recurso solicitado no fue encontrado.') {
    super(mensaje, 404, 'NO_ENCONTRADO');
  }
}

export class ErrorConflictoEstado extends ErrorAplicacion {
  constructor(mensaje = 'La operación no es válida para el estado actual del recurso.') {
    super(mensaje, 409, 'CONFLICTO_ESTADO');
  }
}

export class ErrorDemasiadosIntentos extends ErrorAplicacion {
  constructor(mensaje = 'Demasiados intentos. Intenta nuevamente en unos minutos.') {
    super(mensaje, 429, 'DEMASIADOS_INTENTOS');
  }
}

export class ErrorServicioExterno extends ErrorAplicacion {
  constructor(
    mensaje = 'No se pudo completar la consulta con el servicio externo en este momento.'
  ) {
    super(mensaje, 503, 'ERROR_SERVICIO_EXTERNO');
  }
}
