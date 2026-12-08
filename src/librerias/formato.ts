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

/**
 * Normaliza un número telefónico a dígitos internacionales (sin '+'),
 * asumiendo prefijo de Bolivia (+591) cuando se ingresan 8 dígitos locales.
 */
export function normalizarTelefonoParaEnlace(telefono: string | null | undefined): string | null {
  if (!telefono) {
    return null;
  }

  let digitos = telefono.replace(/\D/g, '');
  if (digitos.startsWith('00')) {
    digitos = digitos.slice(2);
  }
  if (digitos.length === 8) {
    digitos = `591${digitos}`;
  }
  if (digitos.length < 7 || digitos.length > 15) {
    return null;
  }

  return digitos;
}

/**
 * Formatea un número telefónico para visualización legible en fichas y panel.
 */
export function formatearTelefonoMostrar(telefono: string | null | undefined): string | null {
  const limpio = telefono?.trim();
  if (!limpio) {
    return null;
  }

  const digitos = normalizarTelefonoParaEnlace(limpio);
  if (digitos && digitos.startsWith('591') && digitos.length === 11) {
    return `+591 ${digitos.slice(3, 7)} ${digitos.slice(7)}`;
  }

  return limpio;
}

export function construirEnlaceTelefono(telefono: string | null | undefined): string | null {
  const digitos = normalizarTelefonoParaEnlace(telefono);
  return digitos ? `tel:+${digitos}` : null;
}

export function construirEnlaceWhatsapp(
  telefono: string | null | undefined,
  mensaje: string
): string | null {
  const digitos = normalizarTelefonoParaEnlace(telefono);
  if (!digitos) {
    return null;
  }
  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensaje)}`;
}

export function construirEnlaceCorreoContacto(
  correo: string,
  asunto: string,
  cuerpo: string
): string {
  return `mailto:${correo.trim()}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
}
