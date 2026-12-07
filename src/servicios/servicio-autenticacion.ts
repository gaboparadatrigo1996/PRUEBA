import bcrypt from 'bcryptjs';

import { obtenerEntorno } from '@/configuracion/entorno';
import { ErrorNoAutenticado } from '@/librerias/errores';
import {
  construirClaveLimiteIngreso,
  limpiarIntentosFallidos,
  registrarIntentoFallido,
  verificarLimiteIntentos,
} from '@/librerias/limite-intentos';
import { obtenerRutaPanelPorRol, type UsuarioSesion } from '@/librerias/sesion';
import { firmarTokenSesion } from '@/librerias/token-sesion';
import { buscarUsuarioPorCorreo } from '@/repositorios/repositorio-usuarios';
import type { DatosIngreso } from '@/validaciones/autenticacion';

/**
 * Hash bcrypt sintético de costo 12 usado cuando el correo no existe,
 * para equilibrar el tiempo de respuesta y evitar enumeración de correos.
 */
const HASH_SIMULADO_BCRYPT = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO7H4Q4l7rW8L8Y4W1n9zO5A2fY6rG9qK';

const MENSAJE_CREDENCIALES_INVALIDAS = 'Credenciales inválidas. Verifica tu correo y contraseña.';

export interface ResultadoAutenticacion {
  usuario: UsuarioSesion;
  token: string;
  duracionHoras: number;
  rutaDestino: string;
}

/**
 * Autentica un usuario contra PostgreSQL, aplica control de intentos fallidos
 * y emite un JWT firmado para almacenarse en cookie HttpOnly.
 */
export async function autenticarUsuario(
  datos: DatosIngreso,
  direccionIp: string
): Promise<ResultadoAutenticacion> {
  const claveLimite = construirClaveLimiteIngreso(direccionIp, datos.correo);
  verificarLimiteIntentos(claveLimite);

  const usuario = await buscarUsuarioPorCorreo(datos.correo);
  const hashObjetivo = usuario ? usuario.contrasenaHash : HASH_SIMULADO_BCRYPT;
  const contrasenaValida = await bcrypt.compare(datos.contrasena, hashObjetivo);

  if (!usuario || !usuario.activo || !contrasenaValida) {
    registrarIntentoFallido(claveLimite);
    throw new ErrorNoAutenticado(MENSAJE_CREDENCIALES_INVALIDAS);
  }

  limpiarIntentosFallidos(claveLimite);

  const entorno = obtenerEntorno();
  const token = await firmarTokenSesion(
    {
      sub: usuario.id,
      correo: usuario.correo,
      nombreCompleto: usuario.nombreCompleto,
      rol: usuario.rol,
    },
    entorno.DURACION_SESION_HORAS
  );

  const usuarioSesion: UsuarioSesion = {
    id: usuario.id,
    nombreCompleto: usuario.nombreCompleto,
    correo: usuario.correo,
    rol: usuario.rol,
  };

  return {
    usuario: usuarioSesion,
    token,
    duracionHoras: entorno.DURACION_SESION_HORAS,
    rutaDestino: obtenerRutaPanelPorRol(usuario.rol),
  };
}
