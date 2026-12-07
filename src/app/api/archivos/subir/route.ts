import type { NextRequest } from 'next/server';

import { ErrorValidacion } from '@/librerias/errores';
import { responderError, responderExito } from '@/librerias/respuesta-api';
import { exigirRol } from '@/librerias/sesion';
import { guardarImagenSubida } from '@/servicios/servicio-almacenamiento';

/**
 * POST /api/archivos/subir
 * Agente autenticado: recibe `multipart/form-data` con campo `archivo`,
 * valida firma binaria real (JPEG/PNG/WebP) y tamaño máximo, y guarda con nombre UUID seguro.
 */
export async function POST(solicitud: NextRequest) {
  try {
    await exigirRol('AGENTE');

    let formulario: FormData;
    try {
      formulario = await solicitud.formData();
    } catch {
      throw new ErrorValidacion(
        'La solicitud debe enviarse como multipart/form-data con un archivo de imagen.'
      );
    }

    const archivo = formulario.get('archivo');
    if (!(archivo instanceof File)) {
      throw new ErrorValidacion('Debes adjuntar un archivo en el campo «archivo».', {
        archivo: ['Selecciona una imagen en formato JPG, PNG o WebP.'],
      });
    }

    const resultado = await guardarImagenSubida(archivo);
    return responderExito(resultado, 201);
  } catch (error) {
    return responderError(error);
  }
}
