import { ErrorDemasiadosIntentos } from '@/librerias/errores';

/**
 * Limitación básica en memoria contra intentos repetidos de inicio de sesión.
 * Agrupa intentos por dirección IP y correo normalizado en una ventana deslizante.
 */

interface RegistroIntentos {
  cantidad: number;
  primeraMarcaMs: number;
  bloqueadoHastaMs: number | null;
}

const VENTANA_MS = 15 * 60 * 1000; // 15 minutos
const MAXIMO_INTENTOS_FALLIDOS = 10;
const DURACION_BLOQUEO_MS = 15 * 60 * 1000; // 15 minutos
const MAXIMO_ENTRADAS_MEMORIA = 2000;

const registrosPorClave = new Map<string, RegistroIntentos>();

function limpiarEntradasVencidas(ahoraMs: number): void {
  if (registrosPorClave.size < MAXIMO_ENTRADAS_MEMORIA) {
    return;
  }

  for (const [clave, registro] of registrosPorClave.entries()) {
    const ventanaExpirada = ahoraMs - registro.primeraMarcaMs > VENTANA_MS;
    const bloqueoExpirado =
      registro.bloqueadoHastaMs === null || ahoraMs > registro.bloqueadoHastaMs;

    if (ventanaExpirada && bloqueoExpirado) {
      registrosPorClave.delete(clave);
    }
  }
}

export function construirClaveLimiteIngreso(
  direccionIp: string,
  correoNormalizado: string
): string {
  return `${direccionIp.trim().toLowerCase()}::${correoNormalizado.trim().toLowerCase()}`;
}

export function verificarLimiteIntentos(clave: string, ahoraMs = Date.now()): void {
  const registro = registrosPorClave.get(clave);
  if (!registro) {
    return;
  }

  if (registro.bloqueadoHastaMs !== null) {
    if (ahoraMs < registro.bloqueadoHastaMs) {
      const minutosRestantes = Math.max(
        1,
        Math.ceil((registro.bloqueadoHastaMs - ahoraMs) / 60000)
      );
      throw new ErrorDemasiadosIntentos(
        `Has superado el máximo de intentos fallidos. Intenta nuevamente en ${minutosRestantes} minuto(s).`
      );
    }
    registrosPorClave.delete(clave);
    return;
  }

  if (ahoraMs - registro.primeraMarcaMs > VENTANA_MS) {
    registrosPorClave.delete(clave);
  }
}

export function registrarIntentoFallido(clave: string, ahoraMs = Date.now()): void {
  limpiarEntradasVencidas(ahoraMs);
  const existente = registrosPorClave.get(clave);

  if (!existente || ahoraMs - existente.primeraMarcaMs > VENTANA_MS) {
    registrosPorClave.set(clave, {
      cantidad: 1,
      primeraMarcaMs: ahoraMs,
      bloqueadoHastaMs: null,
    });
    return;
  }

  const nuevaCantidad = existente.cantidad + 1;
  registrosPorClave.set(clave, {
    cantidad: nuevaCantidad,
    primeraMarcaMs: existente.primeraMarcaMs,
    bloqueadoHastaMs:
      nuevaCantidad >= MAXIMO_INTENTOS_FALLIDOS ? ahoraMs + DURACION_BLOQUEO_MS : null,
  });
}

export function limpiarIntentosFallidos(clave: string): void {
  registrosPorClave.delete(clave);
}

export function reiniciarTodosLosIntentos(): void {
  registrosPorClave.clear();
}
