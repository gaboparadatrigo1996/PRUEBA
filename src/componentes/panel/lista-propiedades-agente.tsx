'use client';

import {
  Building2,
  Calendar,
  ExternalLink,
  Loader2,
  MapPin,
  MessageSquareWarning,
  Pencil,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { EstadoVacio } from '@/componentes/compartidos/estado-vacio';
import { DialogoConfirmacion } from '@/componentes/ui/dialogo-confirmacion';
import { ImagenPropiedad } from '@/componentes/ui/imagen-propiedad';
import { InsigniaCategoria, InsigniaEstado } from '@/componentes/ui/insignia-estado';
import { NotificacionEstado } from '@/componentes/ui/notificacion-estado';
import { PestanasCapsula } from '@/componentes/ui/pestanas-capsula';
import { combinarClases } from '@/librerias/clases';
import {
  formatearFechaPublicacion,
  formatearPrecioBob,
  formatearPrecioUsd,
} from '@/librerias/formato';
import type { EstadoPropiedad, PropiedadGestionDto, RespuestaApi } from '@/tipos/dominio';

interface ConteoPorEstado {
  total: number;
  BORRADOR: number;
  EN_REVISION: number;
  DEVUELTA: number;
  APROBADA: number;
}

interface PropiedadesListaAgente {
  propiedades: PropiedadGestionDto[];
  estadoFiltro?: EstadoPropiedad;
  conteo: ConteoPorEstado;
  avisoInicial?: string;
}

const MENSAJES_AVISO: Record<string, string> = {
  creada: 'Propiedad creada correctamente en estado Borrador con su equivalente oficial en Bs.',
  actualizada: 'Los cambios de la propiedad se guardaron correctamente.',
  reeditada:
    'Cambios guardados. Como la propiedad estaba publicada, pasó a Borrador para pasar nuevamente por revisión antes de republicarse.',
  enviada: 'La propiedad fue enviada a revisión de supervisión.',
};

const FILTROS_ESTADO: Array<{ clave?: EstadoPropiedad; etiqueta: string }> = [
  { clave: undefined, etiqueta: 'Todas' },
  { clave: 'BORRADOR', etiqueta: 'Borradores' },
  { clave: 'EN_REVISION', etiqueta: 'En revisión' },
  { clave: 'DEVUELTA', etiqueta: 'Devueltas' },
  { clave: 'APROBADA', etiqueta: 'Aprobadas' },
];

export function ListaPropiedadesAgente({
  propiedades,
  estadoFiltro,
  conteo,
  avisoInicial,
}: PropiedadesListaAgente) {
  const router = useRouter();
  const [notificacion, setNotificacion] = useState<{
    tipo: 'exito' | 'error';
    mensaje: string;
  } | null>(
    avisoInicial && MENSAJES_AVISO[avisoInicial]
      ? { tipo: 'exito', mensaje: MENSAJES_AVISO[avisoInicial] }
      : null
  );
  const [enviandoId, setEnviandoId] = useState<string | null>(null);
  const [propiedadAEliminar, setPropiedadAEliminar] = useState<PropiedadGestionDto | null>(null);
  const [eliminando, setEliminando] = useState(false);

  async function manejarEnviarRevision(propiedad: PropiedadGestionDto): Promise<void> {
    if (enviandoId) {
      return;
    }

    setNotificacion(null);
    setEnviandoId(propiedad.id);

    try {
      const respuesta = await fetch(`/api/propiedades/${propiedad.id}/enviar-revision`, {
        method: 'POST',
      });
      const cuerpo = (await respuesta.json()) as RespuestaApi<PropiedadGestionDto>;

      if (!respuesta.ok || !cuerpo.exito) {
        setNotificacion({
          tipo: 'error',
          mensaje: !cuerpo.exito
            ? cuerpo.error.mensaje
            : 'No se pudo enviar la propiedad a revisión.',
        });
        return;
      }

      setNotificacion({
        tipo: 'exito',
        mensaje: `«${propiedad.titulo}» fue enviada a revisión de supervisión.`,
      });
      router.refresh();
    } catch {
      setNotificacion({
        tipo: 'error',
        mensaje: 'Error de conexión al intentar enviar la propiedad a revisión.',
      });
    } finally {
      setEnviandoId(null);
    }
  }

  async function confirmarEliminacion(): Promise<void> {
    if (!propiedadAEliminar || eliminando) {
      return;
    }

    setNotificacion(null);
    setEliminando(true);

    try {
      const respuesta = await fetch(`/api/propiedades/${propiedadAEliminar.id}`, {
        method: 'DELETE',
      });
      const cuerpo = (await respuesta.json()) as RespuestaApi<{ mensaje: string }>;

      if (!respuesta.ok || !cuerpo.exito) {
        setNotificacion({
          tipo: 'error',
          mensaje: !cuerpo.exito
            ? cuerpo.error.mensaje
            : 'No se pudo eliminar la propiedad seleccionada.',
        });
        return;
      }

      const tituloEliminado = propiedadAEliminar.titulo;
      setPropiedadAEliminar(null);
      setNotificacion({
        tipo: 'exito',
        mensaje: `«${tituloEliminado}» fue eliminada permanentemente.`,
      });
      router.refresh();
    } catch {
      setNotificacion({
        tipo: 'error',
        mensaje: 'Error de conexión al intentar eliminar la propiedad.',
      });
    } finally {
      setEliminando(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Encabezado y CTA principal */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#9a4a1c] uppercase">
            Cartera asignada
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1c1917]">Mis propiedades</h1>
          <p className="mt-1 text-sm text-[#57534e]">
            Registra tus propiedades, atiende observaciones de supervisión y haz seguimiento hasta
            su publicación en el portal público.
          </p>
        </div>

        <Link
          href="/panel/agente/nueva"
          className="inline-flex min-h-[2.875rem] items-center gap-2 rounded-xl bg-[#163832] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0f2924]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Nueva propiedad</span>
        </Link>
      </div>

      {/* Tarjetas resumen por estado */}
      <section aria-label="Resumen por estado" className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { etiqueta: 'Total propias', valor: conteo.total, tono: 'text-[#1c1917]' },
          { etiqueta: 'Borradores', valor: conteo.BORRADOR, tono: 'text-[#44403c]' },
          { etiqueta: 'En revisión', valor: conteo.EN_REVISION, tono: 'text-[#1d4ed8]' },
          { etiqueta: 'Devueltas', valor: conteo.DEVUELTA, tono: 'text-[#9a3412]' },
          { etiqueta: 'Aprobadas', valor: conteo.APROBADA, tono: 'text-[#166534]' },
        ].map((metrica) => (
          <div
            key={metrica.etiqueta}
            className="rounded-2xl border border-[#d6d3cd] bg-white px-4 py-3.5 shadow-xs"
          >
            <p className="text-xs font-medium text-[#57534e]">{metrica.etiqueta}</p>
            <p
              className={combinarClases(
                'mt-1 font-serif text-2xl font-bold tabular-nums',
                metrica.tono
              )}
            >
              {metrica.valor}
            </p>
          </div>
        ))}
      </section>

      {notificacion ? (
        <NotificacionEstado
          tipo={notificacion.tipo}
          mensaje={notificacion.mensaje}
          onCerrar={() => setNotificacion(null)}
        />
      ) : null}

      {/* Filtros por estado en URL con cápsula deslizante flotante */}
      <PestanasCapsula
        etiquetaAccesible="Filtrar propiedades por estado"
        flotanteAlDeslizar
        nivelFlotante="secundario"
        elementos={FILTROS_ESTADO.map((item) => ({
          clave: item.clave ?? 'TODAS',
          href: item.clave ? `/panel/agente?estado=${item.clave}` : '/panel/agente',
          etiqueta: item.etiqueta,
          activo: estadoFiltro === item.clave,
          insignia: item.clave ? conteo[item.clave] : conteo.total,
        }))}
      />

      {/* Listado de propiedades propias */}
      {propiedades.length === 0 ? (
        <EstadoVacio
          titulo={
            estadoFiltro
              ? 'No tienes propiedades en este estado'
              : 'Aún no registraste ninguna propiedad'
          }
          descripcion={
            estadoFiltro
              ? 'Cambia de filtro para consultar el resto de tus propiedades o registra una nueva.'
              : 'Crea tu primera propiedad en borrador para calcular automáticamente su equivalente en bolivianos y enviarla a revisión.'
          }
          icono={<Building2 className="h-7 w-7" aria-hidden="true" />}
          accion={
            estadoFiltro ? (
              <Link
                href="/panel/agente"
                className="inline-flex min-h-[2.625rem] items-center rounded-xl border border-[#78716c] bg-white px-5 py-2 text-sm font-semibold text-[#1c1917] transition hover:bg-[#f1ede4]"
              >
                Ver todas mis propiedades
              </Link>
            ) : (
              <Link
                href="/panel/agente/nueva"
                className="inline-flex min-h-[2.625rem] items-center gap-2 rounded-xl bg-[#163832] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#0f2924]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Registrar primera propiedad</span>
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {propiedades.map((propiedad, indice) => {
            const esEditable = propiedad.estado === 'BORRADOR' || propiedad.estado === 'DEVUELTA';
            const observacionDevuelta =
              propiedad.estado === 'DEVUELTA'
                ? propiedad.revisiones.find((rev) => rev.decision === 'DEVUELTA')
                : undefined;
            const estaEnviando = enviandoId === propiedad.id;

            return (
              <article
                key={propiedad.id}
                className={combinarClases(
                  'overflow-hidden rounded-2xl border border-[#d6d3cd] bg-white shadow-xs transition-colors hover:border-[#b9b2a7]',
                  indice > 1 ? 'fila-panel-optimizada' : ''
                )}
              >
                <div className="grid grid-cols-1 md:grid-cols-12">
                  <div className="md:col-span-4 lg:col-span-3">
                    <ImagenPropiedad
                      src={propiedad.imagenPrincipal}
                      alt={`${propiedad.titulo} en ${propiedad.zona}, ${propiedad.ciudad}`}
                      sizes="(max-width: 768px) 100vw, 28vw"
                      prioritaria={indice === 0}
                      className="h-full"
                    />
                  </div>

                  <div className="flex flex-col justify-between p-5 md:col-span-8 lg:col-span-9">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <InsigniaEstado estado={propiedad.estado} />
                        <InsigniaCategoria nombre={propiedad.categoria.nombre} />
                        {propiedad.fechaPublicacion ? (
                          <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-[#57534e]">
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            Publicada: {formatearFechaPublicacion(propiedad.fechaPublicacion)}
                          </span>
                        ) : null}
                      </div>

                      <h2 className="mt-3 font-serif text-xl font-semibold text-[#1c1917]">
                        {propiedad.titulo}
                      </h2>

                      <p className="mt-1 flex items-center gap-1.5 text-sm text-[#57534e]">
                        <MapPin className="h-4 w-4 shrink-0 text-[#9a4a1c]" aria-hidden="true" />
                        <span>
                          {propiedad.ciudad} · {propiedad.zona}
                        </span>
                      </p>

                      <div className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm">
                        <span className="font-bold text-[#163832] tabular-nums">
                          {formatearPrecioUsd(propiedad.precioUsd)}
                        </span>
                        <span className="font-semibold text-[#9a4a1c] tabular-nums">
                          {formatearPrecioBob(propiedad.precioBob)}
                        </span>
                        <span className="text-xs text-[#57534e] tabular-nums">
                          (TC: Bs {propiedad.tipoCambioAplicado.toFixed(4)})
                        </span>
                      </div>

                      {/* Observaciones destacadas cuando la propiedad fue DEVUELTA */}
                      {observacionDevuelta ? (
                        <div className="mt-4 rounded-xl border border-[#fdba74] bg-[#fff7ed] px-4 py-3 text-sm text-[#7c2d12]">
                          <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#9a3412] uppercase">
                            <MessageSquareWarning className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>
                              Observaciones de {observacionDevuelta.supervisor.nombreCompleto}
                            </span>
                          </p>
                          <p className="mt-1 leading-relaxed">
                            {observacionDevuelta.observaciones}
                          </p>
                        </div>
                      ) : null}
                    </div>

                    {/* Acciones según estado */}
                    <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#ece7de] pt-4">
                      {esEditable ? (
                        <>
                          <Link
                            href={`/panel/agente/${propiedad.id}/editar`}
                            aria-label={`${propiedad.estado === 'DEVUELTA' ? 'Corregir propiedad' : 'Editar'}: ${propiedad.titulo}`}
                            className="inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl border border-[#78716c] bg-white px-4 py-2 text-xs font-semibold text-[#1c1917] transition hover:border-[#163832] hover:bg-[#f1ede4]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {propiedad.estado === 'DEVUELTA' ? 'Corregir propiedad' : 'Editar'}
                            </span>
                          </Link>

                          <button
                            type="button"
                            disabled={estaEnviando || enviandoId !== null}
                            onClick={() => void manejarEnviarRevision(propiedad)}
                            aria-label={`${propiedad.estado === 'DEVUELTA' ? 'Reenviar a revisión' : 'Enviar a revisión'}: ${propiedad.titulo}`}
                            className="inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl bg-[#163832] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0f2924] disabled:cursor-not-allowed disabled:opacity-65"
                          >
                            {estaEnviando ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                <span>Enviando...</span>
                              </>
                            ) : (
                              <>
                                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>
                                  {propiedad.estado === 'DEVUELTA'
                                    ? 'Reenviar a revisión'
                                    : 'Enviar a revisión'}
                                </span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={estaEnviando || eliminando}
                            onClick={() => setPropiedadAEliminar(propiedad)}
                            aria-label={`Eliminar: ${propiedad.titulo}`}
                            className="ml-auto inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl border border-[#b91c1c]/40 bg-white px-3.5 py-2 text-xs font-semibold text-[#b91c1c] transition hover:bg-[#fef2f2] disabled:opacity-60"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Eliminar</span>
                          </button>
                        </>
                      ) : null}

                      {propiedad.estado === 'EN_REVISION' ? (
                        <p className="text-xs font-medium text-[#1d4ed8]">
                          En espera de revisión por un supervisor. No puede editarse mientras se
                          evalúa.
                        </p>
                      ) : null}

                      {propiedad.estado === 'APROBADA' ? (
                        <>
                          <Link
                            href={`/propiedades/${propiedad.id}`}
                            aria-label={`Ver publicada en el portal: ${propiedad.titulo}`}
                            className="inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl border border-[#166534]/40 bg-[#f0fdf4] px-4 py-2 text-xs font-semibold text-[#166534] transition hover:bg-[#dcfce7]"
                          >
                            <span>Ver publicada en el portal</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>

                          <Link
                            href={`/panel/agente/${propiedad.id}/editar`}
                            aria-label={`Editar propiedad publicada: ${propiedad.titulo}`}
                            className="inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl border border-[#78716c] bg-white px-4 py-2 text-xs font-semibold text-[#1c1917] transition hover:border-[#163832] hover:bg-[#f1ede4]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Editar propiedad</span>
                          </Link>
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal nativo <dialog> de confirmación de eliminación */}
      <DialogoConfirmacion
        abierto={propiedadAEliminar !== null}
        titulo="¿Eliminar esta propiedad?"
        descripcion={
          propiedadAEliminar
            ? `Se eliminará permanentemente «${propiedadAEliminar.titulo}» junto con su historial de revisión. Esta acción no se puede deshacer.`
            : ''
        }
        etiquetaConfirmar="Sí, eliminar propiedad"
        etiquetaCancelar="Cancelar"
        procesando={eliminando}
        onCancelar={() => setPropiedadAEliminar(null)}
        onConfirmar={() => void confirmarEliminacion()}
      />
    </div>
  );
}
