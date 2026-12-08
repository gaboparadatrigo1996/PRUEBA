'use client';

import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Phone,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { DialogoConfirmacion } from '@/componentes/ui/dialogo-confirmacion';
import { NotificacionEstado } from '@/componentes/ui/notificacion-estado';
import {
  SelectorEstilizado,
  type OpcionSelectorEstilizado,
} from '@/componentes/ui/selector-estilizado';
import { combinarClases } from '@/librerias/clases';
import { formatearFechaPublicacion, formatearTelefonoMostrar } from '@/librerias/formato';
import type { RespuestaApi, RolUsuario, UsuarioGestionDto } from '@/tipos/dominio';
import { esquemaActualizarUsuario, esquemaCrearUsuario } from '@/validaciones/usuarios';

const OPCIONES_ROL_USUARIO: OpcionSelectorEstilizado[] = [
  {
    valor: 'AGENTE',
    etiqueta: 'Agente inmobiliario',
    descripcion: 'Registra propiedades, corrige observaciones y envía a revisión',
  },
  {
    valor: 'SUPERVISOR',
    etiqueta: 'Supervisor editorial',
    descripcion: 'Evalúa propiedades, gestiona categorías y administra el equipo',
  },
];

interface PropiedadesGestorUsuarios {
  usuariosIniciales: UsuarioGestionDto[];
  supervisorActualId: string;
}

function generarContrasenaSeguraAleatoria(): string {
  const mayusculas = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const minusculas = 'abcdefghijkmnopqrstuvwxyz';
  const numeros = '23456789';
  const simbolos = '!@#$%';
  const todos = mayusculas + minusculas + numeros + simbolos;

  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);

  const caracteres = [
    mayusculas[(bytes[0] ?? 0) % mayusculas.length] ?? 'A',
    minusculas[(bytes[1] ?? 0) % minusculas.length] ?? 'a',
    numeros[(bytes[2] ?? 0) % numeros.length] ?? '2',
    simbolos[(bytes[3] ?? 0) % simbolos.length] ?? '!',
    ...Array.from({ length: 8 }, (_, i) => todos[(bytes[i + 4] ?? 0) % todos.length] ?? 'x'),
  ];

  // Mezcla determinista por entropía criptográfica
  for (let i = caracteres.length - 1; i > 0; i--) {
    const j = (bytes[i] ?? 0) % (i + 1);
    const tmp = caracteres[i];
    caracteres[i] = caracteres[j] ?? 'a';
    caracteres[j] = tmp ?? 'b';
  }

  return caracteres.join('');
}

export function GestorUsuariosSupervisor({
  usuariosIniciales,
  supervisorActualId,
}: PropiedadesGestorUsuarios) {
  const router = useRouter();

  const [nombreCompleto, setNombreCompleto] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [rol, setRol] = useState<RolUsuario>('AGENTE');
  const [contrasena, setContrasena] = useState('');
  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const [errorCrear, setErrorCrear] = useState<string | null>(null);
  const [creando, setCreando] = useState(false);

  const [credencialesRecienCreadas, setCredencialesRecienCreadas] = useState<{
    nombreCompleto: string;
    correo: string;
    telefono: string | null;
    contrasena: string;
    rol: RolUsuario;
  } | null>(null);
  const [copiado, setCopiado] = useState(false);

  const [usuarioResetClaveId, setUsuarioResetClaveId] = useState<string | null>(null);
  const [nuevaClaveReset, setNuevaClaveReset] = useState('');
  const [usuarioEditarTelefonoId, setUsuarioEditarTelefonoId] = useState<string | null>(null);
  const [telefonoEdicion, setTelefonoEdicion] = useState('');
  const [procesandoUsuarioId, setProcesandoUsuarioId] = useState<string | null>(null);

  const [usuarioCambioEstado, setUsuarioCambioEstado] = useState<UsuarioGestionDto | null>(null);
  const [notificacion, setNotificacion] = useState<{
    tipo: 'exito' | 'error';
    mensaje: string;
  } | null>(null);

  async function manejarCrearUsuario(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    if (creando) return;

    setNotificacion(null);
    setCredencialesRecienCreadas(null);

    const validacion = esquemaCrearUsuario.safeParse({
      nombreCompleto,
      correo,
      telefono,
      contrasena,
      rol,
    });

    if (!validacion.success) {
      setErrorCrear(validacion.error.issues[0]?.message ?? 'Revisa los campos del formulario.');
      return;
    }

    setErrorCrear(null);
    setCreando(true);

    try {
      const respuesta = await fetch('/api/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validacion.data),
      });
      const cuerpo = (await respuesta.json()) as RespuestaApi<UsuarioGestionDto>;

      if (!respuesta.ok || !cuerpo.exito) {
        setErrorCrear(!cuerpo.exito ? cuerpo.error.mensaje : 'No se pudo registrar la cuenta.');
        return;
      }

      setCredencialesRecienCreadas({
        nombreCompleto: cuerpo.datos.nombreCompleto,
        correo: cuerpo.datos.correo,
        telefono: cuerpo.datos.telefono,
        contrasena: validacion.data.contrasena,
        rol: cuerpo.datos.rol,
      });
      setNombreCompleto('');
      setCorreo('');
      setTelefono('');
      setContrasena('');
      setRol('AGENTE');
      setCopiado(false);

      setNotificacion({
        tipo: 'exito',
        mensaje: `Cuenta de ${cuerpo.datos.rol === 'AGENTE' ? 'Agente' : 'Supervisor'} creada para «${cuerpo.datos.nombreCompleto}».`,
      });
      router.refresh();
    } catch {
      setErrorCrear('Error de conexión al crear el usuario.');
    } finally {
      setCreando(false);
    }
  }

  async function copiarCredenciales(): Promise<void> {
    if (!credencialesRecienCreadas) return;
    const texto = `Acceso InmoAndes (${credencialesRecienCreadas.rol === 'AGENTE' ? 'Agente' : 'Supervisor'})\nCorreo: ${credencialesRecienCreadas.correo}\nContraseña: ${credencialesRecienCreadas.contrasena}`;
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }

  async function confirmarCambioEstado(): Promise<void> {
    if (!usuarioCambioEstado || procesandoUsuarioId) return;

    setProcesandoUsuarioId(usuarioCambioEstado.id);
    setNotificacion(null);

    try {
      const nuevoEstado = !usuarioCambioEstado.activo;
      const respuesta = await fetch(`/api/usuarios/${usuarioCambioEstado.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activo: nuevoEstado }),
      });
      const cuerpo = (await respuesta.json()) as RespuestaApi<UsuarioGestionDto>;

      if (!respuesta.ok || !cuerpo.exito) {
        setNotificacion({
          tipo: 'error',
          mensaje: !cuerpo.exito ? cuerpo.error.mensaje : 'No se pudo cambiar el estado.',
        });
        return;
      }

      setNotificacion({
        tipo: 'exito',
        mensaje: nuevoEstado
          ? `La cuenta de «${cuerpo.datos.nombreCompleto}» fue reactivada.`
          : `La cuenta de «${cuerpo.datos.nombreCompleto}» fue desactivada y ya no podrá ingresar.`,
      });
      router.refresh();
    } catch {
      setNotificacion({
        tipo: 'error',
        mensaje: 'Error de conexión al actualizar la cuenta.',
      });
    } finally {
      setProcesandoUsuarioId(null);
      setUsuarioCambioEstado(null);
    }
  }

  async function guardarNuevaClave(usuario: UsuarioGestionDto): Promise<void> {
    if (procesandoUsuarioId) return;

    const validacion = esquemaActualizarUsuario.safeParse({
      nuevaContrasena: nuevaClaveReset,
    });
    if (!validacion.success) {
      setNotificacion({
        tipo: 'error',
        mensaje:
          validacion.error.issues[0]?.message ?? 'La nueva contraseña no cumple los requisitos.',
      });
      return;
    }

    setProcesandoUsuarioId(usuario.id);
    setNotificacion(null);

    try {
      const respuesta = await fetch(`/api/usuarios/${usuario.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nuevaContrasena: nuevaClaveReset }),
      });
      const cuerpo = (await respuesta.json()) as RespuestaApi<UsuarioGestionDto>;

      if (!respuesta.ok || !cuerpo.exito) {
        setNotificacion({
          tipo: 'error',
          mensaje: !cuerpo.exito ? cuerpo.error.mensaje : 'No se pudo restablecer la contraseña.',
        });
        return;
      }

      setUsuarioResetClaveId(null);
      setNuevaClaveReset('');
      setNotificacion({
        tipo: 'exito',
        mensaje: `Contraseña restablecida correctamente para «${usuario.nombreCompleto}».`,
      });
    } catch {
      setNotificacion({
        tipo: 'error',
        mensaje: 'Error de conexión al restablecer la contraseña.',
      });
    } finally {
      setProcesandoUsuarioId(null);
    }
  }

  async function guardarTelefono(usuario: UsuarioGestionDto): Promise<void> {
    if (procesandoUsuarioId) return;

    const validacion = esquemaActualizarUsuario.safeParse({
      telefono: telefonoEdicion,
    });
    if (!validacion.success) {
      setNotificacion({
        tipo: 'error',
        mensaje:
          validacion.error.issues[0]?.message ??
          'El número de teléfono o WhatsApp ingresado no es válido.',
      });
      return;
    }

    setProcesandoUsuarioId(usuario.id);
    setNotificacion(null);

    try {
      const respuesta = await fetch(`/api/usuarios/${usuario.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telefono: validacion.data.telefono ?? null }),
      });
      const cuerpo = (await respuesta.json()) as RespuestaApi<UsuarioGestionDto>;

      if (!respuesta.ok || !cuerpo.exito) {
        setNotificacion({
          tipo: 'error',
          mensaje: !cuerpo.exito ? cuerpo.error.mensaje : 'No se pudo actualizar el teléfono.',
        });
        return;
      }

      setUsuarioEditarTelefonoId(null);
      setTelefonoEdicion('');
      setNotificacion({
        tipo: 'exito',
        mensaje: cuerpo.datos.telefono
          ? `Teléfono de contacto actualizado para «${usuario.nombreCompleto}».`
          : `Se quitó el teléfono de contacto de «${usuario.nombreCompleto}».`,
      });
      router.refresh();
    } catch {
      setNotificacion({
        tipo: 'error',
        mensaje: 'Error de conexión al actualizar el teléfono.',
      });
    } finally {
      setProcesandoUsuarioId(null);
    }
  }

  const totalAgentes = usuariosIniciales.filter((u) => u.rol === 'AGENTE' && u.activo).length;
  const totalSupervisores = usuariosIniciales.filter(
    (u) => u.rol === 'SUPERVISOR' && u.activo
  ).length;

  return (
    <div className="transicion-entrada space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#9a4a1c] uppercase">
            Control de acceso interno
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1c1917]">
            Equipo y creación de agentes
          </h1>
          <p className="mt-1 max-w-[65ch] text-sm text-[#57534e]">
            La plataforma no permite registro público. Desde aquí puedes dar de alta nuevos agentes
            inmobiliarios o supervisores, restablecer contraseñas y activar o revocar accesos de
            forma inmediata.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className="rounded-full border border-[#d6d3cd] bg-white px-3.5 py-1.5 text-[#163832]">
            {totalAgentes} agente(s) activo(s)
          </span>
          <span className="rounded-full border border-[#d6d3cd] bg-white px-3.5 py-1.5 text-[#9a4a1c]">
            {totalSupervisores} supervisor(es) activo(s)
          </span>
        </div>
      </div>

      {notificacion ? (
        <NotificacionEstado
          tipo={notificacion.tipo}
          mensaje={notificacion.mensaje}
          onCerrar={() => setNotificacion(null)}
        />
      ) : null}

      {credencialesRecienCreadas ? (
        <section
          role="status"
          className="rounded-2xl border border-[#86efac] bg-[#f0fdf4] p-5 text-sm text-[#14532d] shadow-xs"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-[#166534]">
                Credenciales listas para entregar a {credencialesRecienCreadas.nombreCompleto}
              </p>
              <p className="mt-1 text-xs text-[#166534]/90">
                Guarda o comparte esta contraseña ahora; por seguridad se almacena cifrada (bcrypt)
                y no volverá a mostrarse en texto plano.
              </p>
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs text-[#1c1917]">
                <span>
                  <strong>Correo:</strong> {credencialesRecienCreadas.correo}
                </span>
                {credencialesRecienCreadas.telefono ? (
                  <span>
                    <strong>Teléfono:</strong>{' '}
                    {formatearTelefonoMostrar(credencialesRecienCreadas.telefono)}
                  </span>
                ) : null}
                <span>
                  <strong>Contraseña:</strong> {credencialesRecienCreadas.contrasena}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void copiarCredenciales()}
              className="inline-flex min-h-[2.375rem] items-center gap-1.5 rounded-xl bg-[#166534] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#14532d]"
            >
              {copiado ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copiar credenciales</span>
                </>
              )}
            </button>
          </div>
        </section>
      ) : null}

      {/* Formulario de alta de Agente o Supervisor */}
      <section className="rounded-2xl border border-[#d6d3cd] bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-[#163832]" aria-hidden="true" />
          <h2 className="font-serif text-lg font-semibold text-[#1c1917]">
            Registrar nuevo agente o supervisor
          </h2>
        </div>

        <form
          onSubmit={(e) => void manejarCrearUsuario(e)}
          noValidate
          className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12"
        >
          <div className="md:col-span-4">
            <label
              htmlFor="usuario-nombre"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-[#44403c] uppercase"
            >
              Nombre completo *
            </label>
            <input
              id="usuario-nombre"
              name="nombreCompleto"
              type="text"
              autoComplete="name"
              required
              maxLength={120}
              value={nombreCompleto}
              onChange={(e) => setNombreCompleto(e.target.value)}
              placeholder="Ej. Valeria Morales Flores"
              className="block min-h-[2.75rem] w-full rounded-xl border border-[#78716c] bg-white px-3.5 py-2 text-sm text-[#1c1917] placeholder:text-[#78716c] hover:border-[#163832]"
            />
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="usuario-correo"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-[#44403c] uppercase"
            >
              Correo institucional *
            </label>
            <input
              id="usuario-correo"
              name="correo"
              type="email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              maxLength={180}
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="agente.valeria@inmobiliaria.bo"
              className="block min-h-[2.75rem] w-full rounded-xl border border-[#78716c] bg-white px-3.5 py-2 text-sm text-[#1c1917] placeholder:text-[#78716c] hover:border-[#163832]"
            />
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="usuario-telefono"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-[#44403c] uppercase"
            >
              Teléfono / WhatsApp (opcional)
            </label>
            <input
              id="usuario-telefono"
              name="telefono"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              autoCorrect="off"
              spellCheck={false}
              maxLength={30}
              aria-describedby="usuario-telefono-ayuda"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="+591 72045618"
              className="block min-h-[2.75rem] w-full rounded-xl border border-[#78716c] bg-white px-3.5 py-2 text-sm text-[#1c1917] placeholder:text-[#78716c] hover:border-[#163832]"
            />
            <span id="usuario-telefono-ayuda" className="mt-1 block text-[11px] text-[#57534e]">
              Visible en la ficha pública para contacto por WhatsApp o llamada.
            </span>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="usuario-rol"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-[#44403c] uppercase"
            >
              Rol asignado *
            </label>
            <SelectorEstilizado
              id="usuario-rol"
              name="rol"
              requerido
              valor={rol}
              alCambiar={(nuevoRol) => setRol(nuevoRol as RolUsuario)}
              opciones={OPCIONES_ROL_USUARIO}
              etiquetaAccesible="Rol asignado"
              claseDisparador="min-h-[2.75rem] bg-white"
            />
          </div>

          <div className="md:col-span-5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="usuario-contrasena"
                className="block text-xs font-semibold tracking-wide text-[#44403c] uppercase"
              >
                Contraseña inicial *
              </label>
              <button
                type="button"
                onClick={() => {
                  setContrasena(generarContrasenaSeguraAleatoria());
                  setMostrarContrasena(true);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#9a4a1c] underline-offset-4 hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Generar clave segura</span>
              </button>
            </div>
            <div className="relative">
              <input
                id="usuario-contrasena"
                name="contrasena"
                type={mostrarContrasena ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                placeholder="Mínimo 8 caracteres, mayúscula, minúscula y número"
                className="block min-h-[2.75rem] w-full rounded-xl border border-[#78716c] bg-white py-2 pr-11 pl-3.5 text-sm text-[#1c1917] placeholder:text-[#78716c] hover:border-[#163832]"
              />
              <button
                type="button"
                aria-pressed={mostrarContrasena}
                onClick={() => setMostrarContrasena((v) => !v)}
                aria-label={mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute top-1/2 right-2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#57534e] hover:bg-[#f1ede4]"
              >
                {mostrarContrasena ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-end md:col-span-3">
            <button
              type="submit"
              disabled={creando}
              className="inline-flex min-h-[2.75rem] w-full items-center justify-center gap-2 rounded-xl bg-[#163832] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#0f2924] disabled:opacity-65"
            >
              {creando ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <UserPlus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Crear cuenta</span>
            </button>
          </div>
        </form>

        {errorCrear ? (
          <p role="alert" className="mt-3 text-sm font-medium text-[#b91c1c]">
            {errorCrear}
          </p>
        ) : null}
      </section>

      {/* Listado de equipo */}
      <section className="overflow-hidden rounded-2xl border border-[#d6d3cd] bg-white shadow-xs">
        <div className="border-b border-[#ece7de] px-5 py-4 sm:px-6">
          <h2 className="font-serif text-lg font-semibold text-[#1c1917]">
            Cuentas registradas ({usuariosIniciales.length})
          </h2>
        </div>

        <ul className="divide-y divide-[#ece7de]">
          {usuariosIniciales.map((usuario) => {
            const esPropio = usuario.id === supervisorActualId;
            const enResetClave = usuarioResetClaveId === usuario.id;
            const enEditarTelefono = usuarioEditarTelefonoId === usuario.id;
            const ocupado = procesandoUsuarioId === usuario.id;
            const telefonoFormateado = formatearTelefonoMostrar(usuario.telefono);

            return (
              <li key={usuario.id} className="space-y-3 px-5 py-4 sm:px-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-serif text-base font-semibold text-[#1c1917]">
                        {usuario.nombreCompleto}
                      </p>
                      <span
                        className={combinarClases(
                          'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                          usuario.rol === 'SUPERVISOR'
                            ? 'border-[#fdba74] bg-[#fff7ed] text-[#9a3412]'
                            : 'border-[#93c5fd] bg-[#eff6ff] text-[#1d4ed8]'
                        )}
                      >
                        {usuario.rol === 'SUPERVISOR' ? (
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        ) : null}
                        <span>{usuario.rol === 'SUPERVISOR' ? 'Supervisor' : 'Agente'}</span>
                      </span>
                      <span
                        className={combinarClases(
                          'rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                          usuario.activo
                            ? 'border-[#86efac] bg-[#f0fdf4] text-[#166534]'
                            : 'border-[#d6d3cd] bg-[#f5f5f4] text-[#57534e]'
                        )}
                      >
                        {usuario.activo ? 'Activo' : 'Inactivo'}
                      </span>
                      {esPropio ? (
                        <span className="rounded-full bg-[#163832] px-2 py-0.5 text-[11px] font-semibold text-white">
                          Tú
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-1 text-xs text-[#57534e]">
                      {usuario.correo} ·{' '}
                      <span className="font-medium text-[#1c1917] tabular-nums">
                        {telefonoFormateado ?? 'Sin teléfono'}
                      </span>{' '}
                      · Alta: {formatearFechaPublicacion(usuario.creadoEn)} ·{' '}
                      {usuario.rol === 'AGENTE'
                        ? `${usuario.totalPropiedades} propiedad(es)`
                        : `${usuario.totalRevisiones} dictamen(es)`}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={ocupado}
                      aria-expanded={enEditarTelefono}
                      onClick={() => {
                        setUsuarioResetClaveId(null);
                        setUsuarioEditarTelefonoId(enEditarTelefono ? null : usuario.id);
                        setTelefonoEdicion(usuario.telefono ?? '');
                      }}
                      className="inline-flex min-h-[2.375rem] items-center gap-1.5 rounded-xl border border-[#78716c] bg-white px-3 py-1.5 text-xs font-semibold text-[#1c1917] transition hover:border-[#163832] hover:bg-[#f1ede4]"
                    >
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Teléfono</span>
                    </button>

                    <button
                      type="button"
                      disabled={ocupado}
                      aria-expanded={enResetClave}
                      onClick={() => {
                        setUsuarioEditarTelefonoId(null);
                        setUsuarioResetClaveId(enResetClave ? null : usuario.id);
                        setNuevaClaveReset('');
                      }}
                      className="inline-flex min-h-[2.375rem] items-center gap-1.5 rounded-xl border border-[#78716c] bg-white px-3 py-1.5 text-xs font-semibold text-[#1c1917] transition hover:border-[#163832] hover:bg-[#f1ede4]"
                    >
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Cambiar clave</span>
                    </button>

                    {!esPropio ? (
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => setUsuarioCambioEstado(usuario)}
                        className={combinarClases(
                          'inline-flex min-h-[2.375rem] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60',
                          usuario.activo
                            ? 'border-[#b91c1c]/40 bg-white text-[#b91c1c] hover:bg-[#fef2f2]'
                            : 'border-[#166534]/40 bg-[#f0fdf4] text-[#166534] hover:bg-[#dcfce7]'
                        )}
                      >
                        {usuario.activo ? (
                          <>
                            <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Desactivar</span>
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Reactivar</span>
                          </>
                        )}
                      </button>
                    ) : null}
                  </div>
                </div>

                {enEditarTelefono ? (
                  <div className="flex flex-col gap-2 rounded-xl border border-[#e7e2d9] bg-[#faf8f4] p-3 sm:flex-row sm:items-center">
                    <label htmlFor={`telefono-${usuario.id}`} className="sr-only">
                      Teléfono o WhatsApp de {usuario.nombreCompleto}
                    </label>
                    <input
                      id={`telefono-${usuario.id}`}
                      name="telefono"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      maxLength={30}
                      value={telefonoEdicion}
                      onChange={(e) => setTelefonoEdicion(e.target.value)}
                      placeholder="Ej. +591 72045618 (dejar vacío para quitar)"
                      className="min-h-[2.375rem] flex-1 rounded-xl border border-[#78716c] bg-white px-3 py-1.5 text-xs text-[#1c1917]"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => void guardarTelefono(usuario)}
                        className="inline-flex min-h-[2.375rem] items-center gap-1 rounded-xl bg-[#163832] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0f2924] disabled:opacity-65"
                      >
                        {ocupado ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>Guardar teléfono</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setUsuarioEditarTelefonoId(null)}
                        aria-label="Cancelar edición de teléfono"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#78716c] bg-white text-[#44403c] hover:bg-[#f1ede4]"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ) : null}

                {enResetClave ? (
                  <div className="flex flex-col gap-2 rounded-xl border border-[#e7e2d9] bg-[#faf8f4] p-3 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      aria-label={`Nueva contraseña para ${usuario.nombreCompleto}`}
                      value={nuevaClaveReset}
                      onChange={(e) => setNuevaClaveReset(e.target.value)}
                      placeholder="Nueva contraseña (mín. 8 caracteres, mayúscula, minúscula y número)"
                      className="min-h-[2.375rem] flex-1 rounded-xl border border-[#78716c] bg-white px-3 py-1.5 text-xs text-[#1c1917]"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setNuevaClaveReset(generarContrasenaSeguraAleatoria())}
                        className="inline-flex min-h-[2.375rem] items-center gap-1 rounded-xl border border-[#d6d3cd] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#9a4a1c] hover:bg-[#f1ede4]"
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Generar</span>
                      </button>
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => void guardarNuevaClave(usuario)}
                        className="inline-flex min-h-[2.375rem] items-center gap-1 rounded-xl bg-[#163832] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0f2924] disabled:opacity-65"
                      >
                        {ocupado ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>Guardar clave</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setUsuarioResetClaveId(null)}
                        aria-label="Cancelar cambio de contraseña"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#78716c] bg-white text-[#44403c] hover:bg-[#f1ede4]"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <DialogoConfirmacion
        abierto={usuarioCambioEstado !== null}
        titulo={
          usuarioCambioEstado?.activo ? '¿Desactivar esta cuenta?' : '¿Reactivar esta cuenta?'
        }
        descripcion={
          usuarioCambioEstado
            ? usuarioCambioEstado.activo
              ? `«${usuarioCambioEstado.nombreCompleto}» perderá inmediatamente el acceso a su panel. Sus propiedades registradas se conservarán intactas.`
              : `«${usuarioCambioEstado.nombreCompleto}» podrá volver a iniciar sesión con sus credenciales habituales.`
            : ''
        }
        etiquetaConfirmar={
          usuarioCambioEstado?.activo ? 'Sí, desactivar cuenta' : 'Sí, reactivar cuenta'
        }
        etiquetaCancelar="Cancelar"
        procesando={procesandoUsuarioId !== null}
        onCancelar={() => setUsuarioCambioEstado(null)}
        onConfirmar={() => void confirmarCambioEstado()}
      />
    </div>
  );
}
