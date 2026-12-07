/**
 * Utilidades de formateo en español (Bolivia) para precios y fechas.
 */

const formateadorUsd = new Intl.NumberFormat('es-BO', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formateadorNumero = new Intl.NumberFormat('es-BO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formateadorFechaCorta = new Intl.DateTimeFormat('es-BO', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
  timeZone: 'America/La_Paz',
});

export function formatearPrecioUsd(monto: number | string): string {
  const valorNumerico = typeof monto === 'string' ? Number(monto) : monto;
  return formateadorUsd.format(Number.isFinite(valorNumerico) ? valorNumerico : 0);
}

export function formatearPrecioBob(monto: number | string): string {
  const valorNumerico = typeof monto === 'string' ? Number(monto) : monto;
  const seguro = Number.isFinite(valorNumerico) ? valorNumerico : 0;
  return `Bs ${formateadorNumero.format(seguro)}`;
}

export function formatearFechaPublicacion(fecha: Date | string): string {
  const instancia = typeof fecha === 'string' ? new Date(fecha) : fecha;
  if (Number.isNaN(instancia.getTime())) {
    return 'Fecha no disponible';
  }
  return formateadorFechaCorta.format(instancia);
}

const PREFIJOS_ZONA_EXPLICITOS = /^(zona|barrio|urbanizaci[oó]n|sector|av\.?|avenida|distrito)\b/i;

/**
 * Formatea ciudad y zona evitando duplicaciones como "Sucre — Zona Zona Central".
 */
export function formatearUbicacion(ciudad: string, zona: string): string {
  const ciudadLimpia = ciudad.trim();
  const zonaLimpia = zona.trim();
  if (!zonaLimpia) {
    return ciudadLimpia;
  }
  if (PREFIJOS_ZONA_EXPLICITOS.test(zonaLimpia)) {
    return `${ciudadLimpia} — ${zonaLimpia}`;
  }
  return `${ciudadLimpia} — Zona ${zonaLimpia}`;
}
