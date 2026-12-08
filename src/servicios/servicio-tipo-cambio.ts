import { Prisma } from '@prisma/client';

import { obtenerEntorno } from '@/configuracion/entorno';
import { ErrorServicioExterno } from '@/librerias/errores';
import {
  obtenerUltimoTipoCambioOficialBd,
  registrarTipoCambioOficialBd,
} from '@/repositorios/repositorio-tipo-cambio';
import type { VistaPreviaTipoCambioDto } from '@/tipos/dominio';
import { esquemaRespuestaApiBcb } from '@/validaciones/tipo-cambio';

export interface ResultadoTipoCambioOficial {
  valorVenta: Prisma.Decimal;
  valorCompra: Prisma.Decimal | null;
  moneda: string;
  fechaReferencia: Date;
  fuente: string;
  origen: 'api_externa' | 'respaldo_bd';
  aviso: string | null;
}

export interface OpcionesConsultaTipoCambio {
  /** Si es true, omite la caché breve en memoria y consulta directamente a la API externa. */
  forzarConsulta?: boolean;
  /** Inyección opcional para pruebas automatizadas o simulación controlada de fallos. */
  fetchPersonalizado?: typeof fetch;
  /** Sobrescritura opcional de URL exclusivamente para pruebas. */
  urlPersonalizada?: string;
  /** Sobrescritura opcional de timeout (ms) exclusivamente para pruebas. */
  timeoutMsPersonalizado?: number;
  /** Evita usar caché en memoria (útil en pruebas). */
  omitirCache?: boolean;
  /** Evita escribir en BD (útil en pruebas unitarias aisladas). */
  omitirPersistencia?: boolean;
  /** Consulta personalizada del último respaldo en BD (inyección para pruebas). */
  obtenerRespaldoPersonalizado?: () => Promise<{
    valorVenta: Prisma.Decimal;
    valorCompra: Prisma.Decimal | null;
    fechaReferencia: Date;
    fuente: string;
  } | null>;
}

const TTL_CACHE_MEMORIA_MS = 5 * 60 * 1000; // 5 minutos (respeta límite de 120 req/h de la API)
const REINTENTOS_API = 2;
const ESPERA_REINTENTO_MS = 350;
const INTERVALO_PERSISTENCIA_MS = 60 * 60 * 1000; // 1 hora si valor y fecha no cambian

let cacheEnMemoria: { resultado: ResultadoTipoCambioOficial; expiraEnMs: number } | null = null;
let consultaEnVuelo: Promise<ResultadoTipoCambioOficial> | null = null;

function asegurarEntornoServidor(): void {
  if (typeof window !== 'undefined') {
    throw new Error(
      'servicio-tipo-cambio solo puede ejecutarse en el servidor, nunca desde el navegador.'
    );
  }
}

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => {
    setTimeout(resolver, milisegundos);
  });
}

function interpretarFechaOficial(fechaIsoCorta: string, actualizadoIso?: string | null): Date {
  const fechaVigencia = new Date(`${fechaIsoCorta}T12:00:00.000Z`);
  if (!Number.isNaN(fechaVigencia.getTime())) {
    return fechaVigencia;
  }
  if (actualizadoIso) {
    const fechaActualizado = new Date(actualizadoIso);
    if (!Number.isNaN(fechaActualizado.getTime())) {
      return fechaActualizado;
    }
  }
  return new Date();
}

/**
 * Calcula el equivalente en bolivianos con precisión decimal exacta
 * (redondeo comercial mitad arriba a 2 decimales).
 */
export function calcularPrecioBolivianos(
  precioUsd: Prisma.Decimal,
  tipoCambioVenta: Prisma.Decimal
): Prisma.Decimal {
  return precioUsd.mul(tipoCambioVenta).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/**
 * Limpia la caché en memoria del servicio (útil en pruebas automatizadas).
 */
export function reiniciarCacheTipoCambio(): void {
  cacheEnMemoria = null;
  consultaEnVuelo = null;
}

async function consultarApiBcbUnaVez(
  url: string,
  timeoutMs: number,
  funcionFetch: typeof fetch
): Promise<ResultadoTipoCambioOficial> {
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), timeoutMs);

  try {
    const respuesta = await funcionFetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: controlador.signal,
    });

    if (!respuesta.ok) {
      throw new Error(`Respuesta HTTP inesperada del servicio BCB: ${respuesta.status}`);
    }

    const cuerpoJson: unknown = await respuesta.json();
    const validacion = esquemaRespuestaApiBcb.safeParse(cuerpoJson);

    if (!validacion.success) {
      throw new Error(
        'La estructura JSON de la API oficial de tipo de cambio no coincide con el esquema esperado.'
      );
    }

    const { tc_oficial: detalle, fuente } = validacion.data;
    const valorVenta = new Prisma.Decimal(detalle.venta.toFixed(4));
    const valorCompra =
      detalle.compra !== null && detalle.compra !== undefined
        ? new Prisma.Decimal(detalle.compra.toFixed(4))
        : valorVenta;
    const fechaReferencia = interpretarFechaOficial(detalle.fecha, detalle.actualizado);

    return {
      valorVenta,
      valorCompra,
      moneda: detalle.moneda,
      fechaReferencia,
      fuente: detalle.fuente || fuente,
      origen: 'api_externa',
      aviso: null,
    };
  } finally {
    clearTimeout(temporizador);
  }
}

async function persistirCotizacionSiCorresponde(
  cotizacion: ResultadoTipoCambioOficial
): Promise<void> {
  try {
    const ultimo = await obtenerUltimoTipoCambioOficialBd();
    const yaRegistradoRecientemente =
      ultimo !== null &&
      ultimo.valorVenta.equals(cotizacion.valorVenta) &&
      ultimo.fechaReferencia.getTime() === cotizacion.fechaReferencia.getTime() &&
      Date.now() - ultimo.consultadoEn.getTime() < INTERVALO_PERSISTENCIA_MS;

    if (yaRegistradoRecientemente) {
      return;
    }

    await registrarTipoCambioOficialBd({
      valorVenta: cotizacion.valorVenta,
      valorCompra: cotizacion.valorCompra,
      fechaReferencia: cotizacion.fechaReferencia,
      fuente: cotizacion.fuente,
    });
  } catch (error) {
    console.warn(
      '[ServicioTipoCambio] No se pudo persistir el histórico de tipo de cambio:',
      error instanceof Error ? error.message : 'Error desconocido'
    );
  }
}

/**
 * Obtiene el tipo de cambio oficial USD/BOB consumiendo `apibcb.cucu.bo` exclusivamente
 * desde el servidor, con timeout, validación Zod y reintento breve.
 *
 * Política de resiliencia aprobada:
 * - Si la API externa falla tras reintentar, respalda con el último tipo de cambio oficial
 *   guardado en PostgreSQL conservando su fecha real y devolviendo un aviso informativo.
 * - Si tampoco existe respaldo histórico en BD, lanza `ErrorServicioExterno` (HTTP 503).
 */
async function resolverTipoCambioSinCache(
  opciones: OpcionesConsultaTipoCambio
): Promise<ResultadoTipoCambioOficial> {
  const entorno = obtenerEntorno();
  const urlObjetivo = opciones.urlPersonalizada ?? entorno.URL_API_TIPO_CAMBIO;
  const timeoutMs = opciones.timeoutMsPersonalizado ?? entorno.TIMEOUT_API_TIPO_CAMBIO_MS;
  const fetchFn = opciones.fetchPersonalizado ?? fetch;

  let ultimoError: unknown = null;

  for (let intento = 1; intento <= REINTENTOS_API; intento += 1) {
    try {
      const resultado = await consultarApiBcbUnaVez(urlObjetivo, timeoutMs, fetchFn);

      if (!opciones.omitirPersistencia) {
        await persistirCotizacionSiCorresponde(resultado);
      }

      if (!opciones.omitirCache) {
        cacheEnMemoria = {
          resultado,
          expiraEnMs: Date.now() + TTL_CACHE_MEMORIA_MS,
        };
      }

      return resultado;
    } catch (error) {
      ultimoError = error;
      if (intento < REINTENTOS_API) {
        await esperar(ESPERA_REINTENTO_MS);
      }
    }
  }

  console.warn(
    '[ServicioTipoCambio] Fallo al consultar la API oficial del BCB tras reintentos:',
    ultimoError instanceof Error ? ultimoError.message : 'Error desconocido'
  );

  const respaldo = opciones.obtenerRespaldoPersonalizado
    ? await opciones.obtenerRespaldoPersonalizado()
    : await obtenerUltimoTipoCambioOficialBd();

  if (respaldo) {
    return {
      valorVenta: respaldo.valorVenta,
      valorCompra: respaldo.valorCompra,
      moneda: 'USD/BOB',
      fechaReferencia: respaldo.fechaReferencia,
      fuente: respaldo.fuente,
      origen: 'respaldo_bd',
      aviso:
        'El servicio del BCB no respondió temporalmente; se aplicó el último tipo de cambio oficial registrado.',
    };
  }

  throw new ErrorServicioExterno(
    'No se pudo obtener el tipo de cambio oficial del BCB en este momento y no existe una cotización previa registrada. Intenta nuevamente en unos minutos.'
  );
}

export async function obtenerTipoCambioOficial(
  opciones: OpcionesConsultaTipoCambio = {}
): Promise<ResultadoTipoCambioOficial> {
  asegurarEntornoServidor();

  const usarCache = !opciones.forzarConsulta && !opciones.omitirCache;
  if (usarCache && cacheEnMemoria && Date.now() < cacheEnMemoria.expiraEnMs) {
    return cacheEnMemoria.resultado;
  }

  const esConsultaEstandar =
    usarCache &&
    !opciones.fetchPersonalizado &&
    !opciones.urlPersonalizada &&
    !opciones.timeoutMsPersonalizado &&
    !opciones.obtenerRespaldoPersonalizado;

  if (esConsultaEstandar) {
    if (!consultaEnVuelo) {
      consultaEnVuelo = resolverTipoCambioSinCache(opciones).finally(() => {
        consultaEnVuelo = null;
      });
    }
    return consultaEnVuelo;
  }

  return resolverTipoCambioSinCache(opciones);
}

/**
 * Obtiene el tipo de cambio oficial vigente sin interrumpir la carga si tanto la API
 * externa como el respaldo histórico estuvieran temporalmente indisponibles.
 */
export async function obtenerTipoCambioOficialOpcional(): Promise<ResultadoTipoCambioOficial | null> {
  try {
    return await obtenerTipoCambioOficial();
  } catch {
    return null;
  }
}

/**
 * Obtiene un DTO serializable del tipo de cambio oficial para vistas previas en Server Components,
 * devolviendo `null` si temporalmente no está disponible (evita bloquear la renderización del formulario).
 */
export async function obtenerVistaPreviaTipoCambioServidor(): Promise<VistaPreviaTipoCambioDto | null> {
  try {
    const cotizacion = await obtenerTipoCambioOficial();
    return {
      valorVenta: Number(cotizacion.valorVenta.toFixed(4)),
      fechaReferencia: cotizacion.fechaReferencia.toISOString(),
      fuente: cotizacion.fuente,
      origen: cotizacion.origen,
      aviso: cotizacion.aviso,
    };
  } catch {
    return null;
  }
}
