import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { del, put } from '@vercel/blob';

import { obtenerEntorno } from '@/configuracion/entorno';
import { ErrorNoEncontrado, ErrorValidacion } from '@/librerias/errores';
import { esquemaNombreArchivoSeguro } from '@/validaciones/comunes';

interface FormatoImagenDetectado {
  extension: 'jpg' | 'png' | 'webp';
  tipoMime: 'image/jpeg' | 'image/png' | 'image/webp';
}

export interface ResultadoSubidaImagen {
  url: string;
  nombreArchivo: string;
  tipoMime: string;
  tamanoBytes: number;
}

const PREFIJO_URL_ARCHIVOS = '/api/archivos/';

/**
 * Inspecciona los bytes mágicos reales del archivo para evitar falsificación de extensión o MIME.
 * Solo permite JPEG, PNG y WebP (rechaza SVG para prevenir XSS almacenado).
 */
export function detectarFormatoImagenPorBytes(
  contenido: Uint8Array
): FormatoImagenDetectado | null {
  if (contenido.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (contenido[0] === 0xff && contenido[1] === 0xd8 && contenido[2] === 0xff) {
    return { extension: 'jpg', tipoMime: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    contenido[0] === 0x89 &&
    contenido[1] === 0x50 &&
    contenido[2] === 0x4e &&
    contenido[3] === 0x47 &&
    contenido[4] === 0x0d &&
    contenido[5] === 0x0a &&
    contenido[6] === 0x1a &&
    contenido[7] === 0x0a
  ) {
    return { extension: 'png', tipoMime: 'image/png' };
  }

  // WebP: "RIFF" en 0..3 y "WEBP" en 8..11
  const esRiff =
    contenido[0] === 0x52 &&
    contenido[1] === 0x49 &&
    contenido[2] === 0x46 &&
    contenido[3] === 0x46;
  const esWebp =
    contenido[8] === 0x57 &&
    contenido[9] === 0x45 &&
    contenido[10] === 0x42 &&
    contenido[11] === 0x50;

  if (esRiff && esWebp) {
    return { extension: 'webp', tipoMime: 'image/webp' };
  }

  return null;
}

function obtenerDirectorioSubidasAbsoluto(): string {
  const { DIRECTORIO_SUBIDAS } = obtenerEntorno();
  return path.resolve(process.cwd(), DIRECTORIO_SUBIDAS);
}

function obtenerTipoMimeDesdeNombre(nombreSeguro: string): string {
  const extension = path.extname(nombreSeguro).toLowerCase();
  if (extension === '.jpg') return 'image/jpeg';
  if (extension === '.png') return 'image/png';
  return 'image/webp';
}

/**
 * Valida tamaño y contenido binario real de la imagen y la guarda con nombre UUID seguro:
 * - Si existe `BLOB_READ_WRITE_TOKEN` (producción en Vercel), persiste en Vercel Blob (CDN HTTPS).
 * - Caso contrario (desarrollo local / Docker), persiste en `DIRECTORIO_SUBIDAS`.
 */
export async function guardarImagenSubida(archivo: File): Promise<ResultadoSubidaImagen> {
  const { TAMANO_MAXIMO_IMAGEN_MB, BLOB_READ_WRITE_TOKEN } = obtenerEntorno();
  const maximoBytes = TAMANO_MAXIMO_IMAGEN_MB * 1024 * 1024;

  if (archivo.size === 0) {
    throw new ErrorValidacion('El archivo seleccionado está vacío.', {
      archivo: ['Selecciona una imagen válida con contenido.'],
    });
  }

  if (archivo.size > maximoBytes) {
    throw new ErrorValidacion(
      `La imagen supera el tamaño máximo permitido de ${TAMANO_MAXIMO_IMAGEN_MB} MB.`,
      {
        archivo: [`El tamaño máximo permitido es ${TAMANO_MAXIMO_IMAGEN_MB} MB.`],
      }
    );
  }

  const bytes = new Uint8Array(await archivo.arrayBuffer());
  const formato = detectarFormatoImagenPorBytes(bytes);

  if (!formato) {
    throw new ErrorValidacion(
      'Formato de imagen no permitido. Solo se aceptan imágenes reales JPEG, PNG o WebP.',
      {
        archivo: ['Solo se admiten archivos reales en formato JPG, PNG o WebP.'],
      }
    );
  }

  const nombreArchivo = `${randomUUID()}.${formato.extension}`;

  if (BLOB_READ_WRITE_TOKEN) {
    const objeto = await put(`imagenes/${nombreArchivo}`, Buffer.from(bytes), {
      access: 'public',
      contentType: formato.tipoMime,
      addRandomSuffix: false,
      token: BLOB_READ_WRITE_TOKEN,
    });

    return {
      url: objeto.url,
      nombreArchivo,
      tipoMime: formato.tipoMime,
      tamanoBytes: bytes.byteLength,
    };
  }

  const directorio = obtenerDirectorioSubidasAbsoluto();
  await mkdir(directorio, { recursive: true });

  const rutaFinal = path.join(directorio, nombreArchivo);

  await writeFile(rutaFinal, bytes);

  return {
    url: `${PREFIJO_URL_ARCHIVOS}${nombreArchivo}`,
    nombreArchivo,
    tipoMime: formato.tipoMime,
    tamanoBytes: bytes.byteLength,
  };
}

/**
 * Lee de forma segura una imagen almacenada localmente impidiendo ataques de Path Traversal.
 */
export async function leerImagenAlmacenada(
  nombreArchivoCrudo: string
): Promise<{ contenido: Buffer; tipoMime: string }> {
  const validacion = esquemaNombreArchivoSeguro.safeParse(nombreArchivoCrudo);
  if (!validacion.success) {
    throw new ErrorNoEncontrado('La imagen solicitada no existe.');
  }

  const nombreSeguro = validacion.data;
  const directorioBase = obtenerDirectorioSubidasAbsoluto();
  const rutaArchivo = path.resolve(directorioBase, nombreSeguro);

  if (!rutaArchivo.startsWith(`${directorioBase}${path.sep}`)) {
    throw new ErrorNoEncontrado('La imagen solicitada no existe.');
  }

  try {
    const contenido = await readFile(rutaArchivo);
    return {
      contenido,
      tipoMime: obtenerTipoMimeDesdeNombre(nombreSeguro),
    };
  } catch {
    throw new ErrorNoEncontrado('La imagen solicitada no fue encontrada.');
  }
}

/**
 * Elimina un archivo local o en Vercel Blob huérfano cuando se elimina una propiedad.
 */
export async function eliminarImagenLocalSiAplica(rutaImagen: string | null): Promise<void> {
  if (!rutaImagen) {
    return;
  }

  const { BLOB_READ_WRITE_TOKEN } = obtenerEntorno();
  if (BLOB_READ_WRITE_TOKEN && rutaImagen.includes('.blob.vercel-storage.com/')) {
    try {
      await del(rutaImagen, { token: BLOB_READ_WRITE_TOKEN });
    } catch {
      // Si el objeto ya no existe en Vercel Blob, no bloqueamos la operación principal.
    }
    return;
  }

  if (!rutaImagen.startsWith(PREFIJO_URL_ARCHIVOS)) {
    return;
  }

  const nombre = rutaImagen.slice(PREFIJO_URL_ARCHIVOS.length);
  const validacion = esquemaNombreArchivoSeguro.safeParse(nombre);
  if (!validacion.success) {
    return;
  }

  const directorioBase = obtenerDirectorioSubidasAbsoluto();
  const rutaArchivo = path.resolve(directorioBase, validacion.data);
  if (!rutaArchivo.startsWith(`${directorioBase}${path.sep}`)) {
    return;
  }

  try {
    await unlink(rutaArchivo);
  } catch {
    // Si el archivo ya no existe en disco, no bloqueamos la operación principal.
  }
}
