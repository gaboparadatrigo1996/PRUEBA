'use client';

import { AlertCircle, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';

import { combinarClases } from '@/librerias/clases';
import type { RespuestaApi, RolUsuario } from '@/tipos/dominio';
import { esquemaIngreso } from '@/validaciones/autenticacion';

interface PropiedadesFormularioIngreso {
  rutaSiguiente?: string;
}

interface RespuestaIngresoDatos {
  usuario: {
    id: string;
    nombreCompleto: string;
    correo: string;
    rol: RolUsuario;
  };
  rutaDestino: string;
}

interface ErroresCampos {
  correo?: string;
  contrasena?: string;
}

function resolverDestinoSeguro(
  rutaSiguiente: string | undefined,
  rol: RolUsuario,
  rutaPorDefecto: string
): string {
  if (!rutaSiguiente || !rutaSiguiente.startsWith('/panel/') || rutaSiguiente.startsWith('//')) {
    return rutaPorDefecto;
  }

  const prefijoPermitido = rol === 'SUPERVISOR' ? '/panel/supervisor' : '/panel/agente';
  if (rutaSiguiente === prefijoPermitido || rutaSiguiente.startsWith(`${prefijoPermitido}/`)) {
    return rutaSiguiente;
  }

  return rutaPorDefecto;
}

export function FormularioIngreso({ rutaSiguiente }: PropiedadesFormularioIngreso) {
  const router = useRouter();
  const referenciaCorreo = useRef<HTMLInputElement>(null);
  const referenciaContrasena = useRef<HTMLInputElement>(null);

  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const [camposTocados, setCamposTocados] = useState<{ correo: boolean; contrasena: boolean }>({
    correo: false,
    contrasena: false,
  });
  const [erroresCampos, setErroresCampos] = useState<ErroresCampos>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function validarCampoIndividual(campo: 'correo' | 'contrasena', valorActual: string): void {
    const parcial = esquemaIngreso.shape[campo].safeParse(valorActual);
    setErroresCampos((previo) => ({
      ...previo,
      [campo]: parcial.success ? undefined : parcial.error.issues[0]?.message,
    }));
  }

  function manejarBlur(campo: 'correo' | 'contrasena'): void {
    setCamposTocados((previo) => ({ ...previo, [campo]: true }));
    validarCampoIndividual(campo, campo === 'correo' ? correo : contrasena);
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    if (enviando) {
      return;
    }

    setErrorGeneral(null);
    setCamposTocados({ correo: true, contrasena: true });

    const validacion = esquemaIngreso.safeParse({ correo, contrasena });
    if (!validacion.success) {
      const nuevosErrores: ErroresCampos = {};
      for (const problema of validacion.error.issues) {
        const clave = problema.path[0];
        if (clave === 'correo' && !nuevosErrores.correo) {
          nuevosErrores.correo = problema.message;
        }
        if (clave === 'contrasena' && !nuevosErrores.contrasena) {
          nuevosErrores.contrasena = problema.message;
        }
      }
      setErroresCampos(nuevosErrores);

      if (nuevosErrores.correo) {
        referenciaCorreo.current?.focus();
      } else if (nuevosErrores.contrasena) {
        referenciaContrasena.current?.focus();
      }
      return;
    }

    setErroresCampos({});
    setEnviando(true);

    try {
      const respuesta = await fetch('/api/autenticacion/ingresar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validacion.data),
      });

      const cuerpo = (await respuesta.json()) as RespuestaApi<RespuestaIngresoDatos>;

      if (!respuesta.ok || !cuerpo.exito) {
        const mensajeError = !cuerpo.exito
          ? cuerpo.error.mensaje
          : 'No pudimos verificar tus credenciales. Intenta nuevamente.';
        setErrorGeneral(mensajeError);

        if (!cuerpo.exito && cuerpo.error.detalles) {
          setErroresCampos({
            correo: cuerpo.error.detalles.correo?.[0],
            contrasena: cuerpo.error.detalles.contrasena?.[0],
          });
        }
        return;
      }

      const destino = resolverDestinoSeguro(
        rutaSiguiente,
        cuerpo.datos.usuario.rol,
        cuerpo.datos.rutaDestino
      );
      router.push(destino);
      router.refresh();
    } catch {
      setErrorGeneral(
        'No se pudo conectar con el servidor. Verifica tu conexión e intenta otra vez.'
      );
    } finally {
      setEnviando(false);
    }
  }

  const errorCorreoVisible = camposTocados.correo ? erroresCampos.correo : undefined;
  const errorContrasenaVisible = camposTocados.contrasena ? erroresCampos.contrasena : undefined;

  return (
    <form onSubmit={manejarEnvio} noValidate className="space-y-5">
      <p className="text-sm text-[#57534e]">
        Los campos marcados con{' '}
        <span aria-hidden="true" className="font-semibold text-[#9a4a1c]">
          *
        </span>{' '}
        son obligatorios.
      </p>

      {errorGeneral ? (
        <div
          role="alert"
          aria-live="assertive"
          className="flex items-start gap-3 rounded-xl border border-[#b91c1c] bg-[#fef2f2] px-4 py-3.5 text-sm text-[#991b1b]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#b91c1c]" aria-hidden="true" />
          <div>
            <p className="font-semibold">Error de inicio de sesión</p>
            <p className="mt-0.5">{errorGeneral}</p>
          </div>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label htmlFor="correo" className="block text-sm font-semibold text-[#1c1917]">
          Correo electrónico{' '}
          <span aria-hidden="true" className="text-[#9a4a1c]">
            *
          </span>
        </label>
        <input
          ref={referenciaCorreo}
          id="correo"
          name="correo"
          type="email"
          autoComplete="username"
          spellCheck={false}
          enterKeyHint="next"
          required
          value={correo}
          onChange={(evento) => {
            const valor = evento.target.value;
            setCorreo(valor);
            if (camposTocados.correo) {
              validarCampoIndividual('correo', valor);
            }
          }}
          onBlur={() => manejarBlur('correo')}
          aria-invalid={errorCorreoVisible ? 'true' : 'false'}
          aria-describedby={errorCorreoVisible ? 'error-correo' : undefined}
          placeholder="agente@inmobiliaria.bo"
          className={combinarClases(
            'block w-full min-h-[2.875rem] rounded-xl border bg-white px-3.5 py-2.5 text-base text-[#1c1917] placeholder:text-[#78716c] transition-colors',
            errorCorreoVisible
              ? 'border-[#b91c1c] bg-[#fef2f2]/40'
              : 'border-[#78716c] hover:border-[#163832]'
          )}
        />
        {errorCorreoVisible ? (
          <p id="error-correo" className="flex items-center gap-1.5 text-sm text-[#b91c1c]">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Error: {errorCorreoVisible}</span>
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="contrasena" className="block text-sm font-semibold text-[#1c1917]">
          Contraseña{' '}
          <span aria-hidden="true" className="text-[#9a4a1c]">
            *
          </span>
        </label>
        <div className="relative">
          <input
            ref={referenciaContrasena}
            id="contrasena"
            name="contrasena"
            type={mostrarContrasena ? 'text' : 'password'}
            autoComplete="current-password"
            enterKeyHint="done"
            required
            value={contrasena}
            onChange={(evento) => {
              const valor = evento.target.value;
              setContrasena(valor);
              if (camposTocados.contrasena) {
                validarCampoIndividual('contrasena', valor);
              }
            }}
            onBlur={() => manejarBlur('contrasena')}
            aria-invalid={errorContrasenaVisible ? 'true' : 'false'}
            aria-describedby={errorContrasenaVisible ? 'error-contrasena' : undefined}
            placeholder="Ingresa tu contraseña"
            className={combinarClases(
              'block w-full min-h-[2.875rem] rounded-xl border bg-white py-2.5 pr-12 pl-3.5 text-base text-[#1c1917] placeholder:text-[#78716c] transition-colors',
              errorContrasenaVisible
                ? 'border-[#b91c1c] bg-[#fef2f2]/40'
                : 'border-[#78716c] hover:border-[#163832]'
            )}
          />
          <button
            type="button"
            onClick={() => setMostrarContrasena((actual) => !actual)}
            aria-pressed={mostrarContrasena}
            aria-label={mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute inset-y-1.5 right-1.5 inline-flex min-w-[2.5rem] items-center justify-center rounded-lg text-[#57534e] transition hover:bg-[#f1ede4] hover:text-[#1c1917]"
          >
            {mostrarContrasena ? (
              <EyeOff className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Eye className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
        {errorContrasenaVisible ? (
          <p id="error-contrasena" className="flex items-center gap-1.5 text-sm text-[#b91c1c]">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Error: {errorContrasenaVisible}</span>
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={enviando}
        className="inline-flex w-full min-h-[3rem] items-center justify-center gap-2 rounded-xl bg-[#163832] px-5 py-3 text-base font-semibold text-white transition hover:bg-[#0f2924] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {enviando ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            <span>Verificando credenciales...</span>
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>Iniciar sesión</span>
          </>
        )}
      </button>
    </form>
  );
}
