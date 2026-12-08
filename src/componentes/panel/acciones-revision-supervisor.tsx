'use client';

import { AlertCircle, CheckCircle2, ExternalLink, Loader2, RotateCcw, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';

import { BotonEliminarPropiedadSupervisor } from '@/componentes/panel/boton-eliminar-propiedad-supervisor';
import { InsigniaEstado } from '@/componentes/ui/insignia-estado';
import { NotificacionEstado } from '@/componentes/ui/notificacion-estado';
import { combinarClases } from '@/librerias/clases';
import type { EstadoPropiedad, PropiedadGestionDto, RespuestaApi } from '@/tipos/dominio';
import { esquemaAprobarPropiedad, esquemaDevolverPropiedad } from '@/validaciones/revisiones';

interface PropiedadesAccionesRevisionSupervisor {
  propiedadId: string;
  tituloPropiedad: string;
  estadoInicial: EstadoPropiedad;
  rutaVolver?: string;
  etiquetaVolver?: string;
  rutaDespuesEliminar?: string;
}

export function AccionesRevisionSupervisor({
  propiedadId,
  tituloPropiedad,
  estadoInicial,
  rutaVolver = '/panel/supervisor',
  etiquetaVolver = 'Volver a la bandeja de revisión',
  rutaDespuesEliminar = '/panel/supervisor?aviso=eliminada',
}: PropiedadesAccionesRevisionSupervisor) {
  const router = useRouter();
  const refObservacionesDevolver = useRef<HTMLTextAreaElement>(null);

  const [estadoActual, setEstadoActual] = useState<EstadoPropiedad>(estadoInicial);
  const [observacionesAprobar, setObservacionesAprobar] = useState('');
  const [observacionesDevolver, setObservacionesDevolver] = useState('');
  const [tocadoDevolver, setTocadoDevolver] = useState(false);
  const [errorDevolver, setErrorDevolver] = useState<string | null>(null);

  const [procesandoAccion, setProcesandoAccion] = useState<'aprobar' | 'devolver' | null>(null);
  const [notificacion, setNotificacion] = useState<{
    tipo: 'exito' | 'error';
    mensaje: string;
  } | null>(null);

  function validarObservacionesDevolver(valor: string): string | null {
    const validacion = esquemaDevolverPropiedad.safeParse({ observaciones: valor });
    return validacion.success
      ? null
      : (validacion.error.issues[0]?.message ?? 'Observaciones inválidas.');
  }

  async function manejarAprobar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    if (procesandoAccion) {
      return;
    }

    setNotificacion(null);
    const validacion = esquemaAprobarPropiedad.safeParse({
      observaciones: observacionesAprobar,
    });
    if (!validacion.success) {
      setNotificacion({
        tipo: 'error',
        mensaje: validacion.error.issues[0]?.message ?? 'Revisa el comentario de aprobación.',
      });
      return;
    }

    setProcesandoAccion('aprobar');
    try {
      const respuesta = await fetch(`/api/revisiones/${propiedadId}/aprobar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validacion.data),
      });
      const cuerpo = (await respuesta.json()) as RespuestaApi<PropiedadGestionDto>;

      if (!respuesta.ok || !cuerpo.exito) {
        setNotificacion({
          tipo: 'error',
          mensaje: !cuerpo.exito ? cuerpo.error.mensaje : 'No se pudo aprobar la propiedad.',
        });
        return;
      }

      setEstadoActual('APROBADA');
      setNotificacion({
        tipo: 'exito',
        mensaje:
          'Propiedad aprobada correctamente. Se registró la fecha de publicación y ya es visible en el portal público.',
      });
      router.refresh();
    } catch {
      setNotificacion({
        tipo: 'error',
        mensaje: 'No se pudo conectar con el servidor para aprobar la propiedad.',
      });
    } finally {
      setProcesandoAccion(null);
    }
  }

  async function manejarDevolver(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    if (procesandoAccion) {
      return;
    }

    setNotificacion(null);
    setTocadoDevolver(true);

    const mensajeError = validarObservacionesDevolver(observacionesDevolver);
    if (mensajeError) {
      setErrorDevolver(mensajeError);
      refObservacionesDevolver.current?.focus();
      return;
    }

    setErrorDevolver(null);
    setProcesandoAccion('devolver');

    try {
      const respuesta = await fetch(`/api/revisiones/${propiedadId}/devolver`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ observaciones: observacionesDevolver.trim() }),
      });
      const cuerpo = (await respuesta.json()) as RespuestaApi<PropiedadGestionDto>;

      if (!respuesta.ok || !cuerpo.exito) {
        setNotificacion({
          tipo: 'error',
          mensaje: !cuerpo.exito ? cuerpo.error.mensaje : 'No se pudo devolver la propiedad.',
        });
        if (!cuerpo.exito && cuerpo.error.detalles?.observaciones?.[0]) {
          setErrorDevolver(cuerpo.error.detalles.observaciones[0]);
        }
        return;
      }

      setEstadoActual('DEVUELTA');
      setObservacionesDevolver('');
      setNotificacion({
        tipo: 'exito',
        mensaje:
          'Propiedad devuelta al agente con tus observaciones. Podrá corregirla y reenviarla a revisión.',
      });
      router.refresh();
    } catch {
      setNotificacion({
        tipo: 'error',
        mensaje: 'No se pudo conectar con el servidor para devolver la propiedad.',
      });
    } finally {
      setProcesandoAccion(null);
    }
  }

  return (
    <div className="space-y-5">
      {notificacion ? (
        <NotificacionEstado
          tipo={notificacion.tipo}
          mensaje={notificacion.mensaje}
          onCerrar={() => setNotificacion(null)}
        />
      ) : null}

      {estadoActual !== 'EN_REVISION' ? (
        <section className="rounded-3xl border border-[#d6d3cd] bg-white p-6 shadow-xs">
          <p className="text-xs font-semibold tracking-wider text-[#57534e] uppercase">
            Estado actual de la propiedad
          </p>
          <div className="mt-3">
            <InsigniaEstado estado={estadoActual} />
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#57534e]">
            {estadoActual === 'APROBADA'
              ? 'Esta propiedad ya fue aprobada y publicada en el portal público.'
              : estadoActual === 'DEVUELTA'
                ? 'Esta propiedad fue devuelta al agente con observaciones y está pendiente de corrección.'
                : 'Esta propiedad se encuentra en borrador y aún no fue enviada a revisión.'}
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            {estadoActual === 'APROBADA' ? (
              <Link
                href={`/propiedades/${propiedadId}`}
                className="inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-xl bg-[#163832] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0f2924]"
              >
                <span>Ver en el portal público</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : null}
            <Link
              href={rutaVolver}
              className="inline-flex min-h-[2.625rem] items-center justify-center rounded-xl border border-[#78716c] bg-white px-4 py-2 text-sm font-semibold text-[#1c1917] transition hover:bg-[#f1ede4]"
            >
              {etiquetaVolver}
            </Link>
          </div>
        </section>
      ) : (
        <>
          {/* Panel de aprobación */}
          <form
            onSubmit={manejarAprobar}
            noValidate
            className="rounded-3xl border border-[#86efac] bg-white p-6 shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-[#166534]" aria-hidden="true" />
              <h2 className="font-serif text-lg font-semibold text-[#1c1917]">
                Aprobar y publicar
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#57534e]">
              Al aprobar, el servidor registrará automáticamente la fecha de publicación y la
              propiedad aparecerá de inmediato en el portal público.
            </p>

            <div className="mt-4 space-y-1.5">
              <label
                htmlFor="observaciones-aprobar"
                className="block text-xs font-semibold text-[#44403c]"
              >
                Nota de aprobación (opcional)
              </label>
              <textarea
                id="observaciones-aprobar"
                name="observacionesAprobar"
                rows={2}
                maxLength={1000}
                value={observacionesAprobar}
                onChange={(evento) => setObservacionesAprobar(evento.target.value)}
                placeholder="Ej. Datos completos y fotografías verificadas."
                className="block w-full rounded-xl border border-[#78716c] bg-white px-3 py-2 text-sm text-[#1c1917] placeholder:text-[#78716c] hover:border-[#163832]"
              />
            </div>

            <button
              type="submit"
              disabled={procesandoAccion !== null}
              className="mt-4 inline-flex w-full min-h-[2.875rem] items-center justify-center gap-2 rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#14532d] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {procesandoAccion === 'aprobar' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Aprobando propiedad...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Aprobar y publicar</span>
                </>
              )}
            </button>
          </form>

          {/* Panel de devolución con observaciones obligatorias */}
          <form
            onSubmit={manejarDevolver}
            noValidate
            className="rounded-3xl border border-[#fdba74] bg-white p-6 shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <RotateCcw className="h-5 w-5 text-[#9a3412]" aria-hidden="true" />
              <h2 className="font-serif text-lg font-semibold text-[#1c1917]">
                Devolver con observaciones
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#57534e]">
              Indica con precisión qué debe corregir o completar el agente antes de reenviar la
              propiedad.
            </p>

            <div className="mt-4 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="observaciones-devolver"
                  className="block text-xs font-semibold text-[#1c1917]"
                >
                  Observaciones para el agente{' '}
                  <span aria-hidden="true" className="text-[#9a4a1c]">
                    *
                  </span>
                </label>
                <span className="text-xs text-[#57534e] tabular-nums">
                  {observacionesDevolver.trim().length} / 2000
                </span>
              </div>
              <textarea
                ref={refObservacionesDevolver}
                id="observaciones-devolver"
                name="observaciones"
                rows={4}
                required
                maxLength={2000}
                value={observacionesDevolver}
                onChange={(evento) => {
                  const valor = evento.target.value;
                  setObservacionesDevolver(valor);
                  if (tocadoDevolver) {
                    setErrorDevolver(validarObservacionesDevolver(valor));
                  }
                }}
                onBlur={() => {
                  setTocadoDevolver(true);
                  setErrorDevolver(validarObservacionesDevolver(observacionesDevolver));
                }}
                aria-invalid={tocadoDevolver && errorDevolver ? 'true' : 'false'}
                aria-describedby={
                  tocadoDevolver && errorDevolver ? 'error-observaciones-devolver' : undefined
                }
                placeholder="Ej. Especifica el metraje total construido y adjunta fotografía nítida del interior."
                className={combinarClases(
                  'block w-full rounded-xl border bg-white px-3 py-2 text-sm text-[#1c1917] placeholder:text-[#78716c]',
                  tocadoDevolver && errorDevolver
                    ? 'border-[#b91c1c] bg-[#fef2f2]/40'
                    : 'border-[#78716c] hover:border-[#9a3412]'
                )}
              />
              {tocadoDevolver && errorDevolver ? (
                <p
                  id="error-observaciones-devolver"
                  className="flex items-start gap-1.5 text-xs text-[#b91c1c]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Error: {errorDevolver}</span>
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={procesandoAccion !== null}
              className="mt-4 inline-flex w-full min-h-[2.875rem] items-center justify-center gap-2 rounded-xl bg-[#9a4a1c] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7c3914] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {procesandoAccion === 'devolver' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Devolviendo propiedad...</span>
                </>
              ) : (
                <>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Devolver con observaciones</span>
                </>
              )}
            </button>
          </form>
        </>
      )}

      {/* Acción administrativa exclusiva del supervisor: eliminación en cualquier estado */}
      <section className="rounded-3xl border border-[#fecaca] bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <Trash2 className="h-4 w-4 text-[#b91c1c]" aria-hidden="true" />
          <h2 className="font-serif text-base font-semibold text-[#1c1917]">Eliminar propiedad</h2>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#57534e]">
          Como supervisor puedes eliminar permanentemente esta propiedad en cualquier estado,
          incluidas sus fotografías e historial de revisión.
        </p>
        <div className="mt-4">
          <BotonEliminarPropiedadSupervisor
            propiedadId={propiedadId}
            tituloPropiedad={tituloPropiedad}
            estadoPropiedad={estadoActual}
            variante="panel"
            redirigirA={rutaDespuesEliminar}
          />
        </div>
      </section>
    </div>
  );
}
