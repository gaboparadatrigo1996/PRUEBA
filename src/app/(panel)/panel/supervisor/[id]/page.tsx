import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  History,
  MapPin,
  RotateCcw,
  TrendingUp,
  User,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';

import { AccionesRevisionSupervisor } from '@/componentes/panel/acciones-revision-supervisor';
import { GaleriaPropiedad } from '@/componentes/propiedades/galeria-propiedad';
import { InsigniaCategoria, InsigniaEstado } from '@/componentes/ui/insignia-estado';
import { ErrorNoEncontrado } from '@/librerias/errores';
import {
  formatearFechaPublicacion,
  formatearPrecioBob,
  formatearPrecioUsd,
  formatearTelefonoMostrar,
  formatearUbicacion,
} from '@/librerias/formato';
import { obtenerPrimerParametroUrl } from '@/librerias/parametros-url';
import { obtenerSesion } from '@/librerias/sesion';
import { obtenerDetallePropiedadParaSupervisor } from '@/servicios/servicio-revisiones';
import { esquemaIdUuid } from '@/validaciones/comunes';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Revisión de propiedad',
  description: 'Inspección completa de propiedad para aprobar o devolver con observaciones.',
};

interface PropiedadesDetalleSupervisor {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    vista?: string | string[];
    decision?: string | string[];
  }>;
}

export default async function PaginaDetalleRevisionSupervisor({
  params,
  searchParams,
}: PropiedadesDetalleSupervisor) {
  const sesion = await obtenerSesion();
  if (!sesion) {
    redirect('/ingresar');
  }
  if (sesion.rol !== 'SUPERVISOR') {
    redirect('/acceso-denegado');
  }

  const [{ id }, parametrosBusqueda] = await Promise.all([params, searchParams]);
  const idValidado = esquemaIdUuid.safeParse(id);
  if (!idValidado.success) {
    notFound();
  }

  const desdeHistorial = obtenerPrimerParametroUrl(parametrosBusqueda.vista) === 'historial';
  const decisionCruda = obtenerPrimerParametroUrl(parametrosBusqueda.decision);
  const decisionValida =
    decisionCruda === 'APROBADA' || decisionCruda === 'DEVUELTA' ? decisionCruda : undefined;

  const rutaVolver = desdeHistorial
    ? decisionValida
      ? `/panel/supervisor?vista=historial&decision=${decisionValida}`
      : '/panel/supervisor?vista=historial'
    : '/panel/supervisor';

  const etiquetaVolver = desdeHistorial
    ? decisionValida === 'APROBADA'
      ? 'Volver al historial de aprobadas'
      : decisionValida === 'DEVUELTA'
        ? 'Volver al historial de devueltas'
        : 'Volver al historial revisado'
    : 'Volver a la bandeja de supervisión';

  const rutaDespuesEliminar = desdeHistorial
    ? `${rutaVolver}&aviso=eliminada`
    : '/panel/supervisor?aviso=eliminada';

  let propiedad;
  try {
    propiedad = await obtenerDetallePropiedadParaSupervisor(idValidado.data);
  } catch (error) {
    if (error instanceof ErrorNoEncontrado) {
      notFound();
    }
    throw error;
  }

  return (
    <main id="contenido-principal" tabIndex={-1} className="space-y-6 focus:outline-none">
      <div>
        <Link
          href={rutaVolver}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534e] transition hover:text-[#163832]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{etiquetaVolver}</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Columna izquierda: galería + ficha completa + historial de revisiones */}
        <div className="transicion-entrada space-y-6 lg:col-span-8">
          <GaleriaPropiedad
            imagenPrincipal={propiedad.imagenPrincipal}
            imagenesGaleria={propiedad.imagenesGaleria}
            altBase={`${propiedad.titulo} en ${propiedad.zona}, ${propiedad.ciudad}`}
            etiquetaSinImagen="Propiedad registrada sin fotografía principal"
          />

          <section className="rounded-3xl border border-[#d6d3cd] bg-white p-6 shadow-xs sm:p-8">
            <div className="flex flex-wrap items-center gap-2.5">
              <InsigniaEstado estado={propiedad.estado} />
              <InsigniaCategoria nombre={propiedad.categoria.nombre} />
            </div>

            <h1 className="mt-4 font-serif text-3xl font-semibold text-[#1c1917]">
              {propiedad.titulo}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[#ece7de] pb-5 text-sm text-[#57534e]">
              <p className="flex items-center gap-1.5 font-medium text-[#1c1917]">
                <MapPin className="h-4 w-4 text-[#9a4a1c]" aria-hidden="true" />
                <span>{formatearUbicacion(propiedad.ciudad, propiedad.zona)}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <User className="h-4 w-4 text-[#163832]" aria-hidden="true" />
                <span>
                  Agente:{' '}
                  <strong className="text-[#1c1917]">{propiedad.agente.nombreCompleto}</strong> (
                  {propiedad.agente.correo}
                  {propiedad.agente.telefono
                    ? ` · ${formatearTelefonoMostrar(propiedad.agente.telefono)}`
                    : ''}
                  )
                </span>
              </p>
              {propiedad.fechaPublicacion ? (
                <p className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#166534]" aria-hidden="true" />
                  <span>Publicada: {formatearFechaPublicacion(propiedad.fechaPublicacion)}</span>
                </p>
              ) : null}
            </div>

            {/* Desglose financiero */}
            <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#e7e2d9] bg-[#faf8f4] p-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-[#57534e]">Precio en dólares (USD)</p>
                <p className="mt-0.5 font-serif text-2xl font-bold text-[#163832] tabular-nums">
                  {formatearPrecioUsd(propiedad.precioUsd)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#57534e]">Equivalente oficial (BOB)</p>
                <p className="mt-0.5 text-2xl font-bold text-[#9a4a1c] tabular-nums">
                  {formatearPrecioBob(propiedad.precioBob)}
                </p>
              </div>
              <div className="flex items-center gap-2 border-t border-[#e7e2d9] pt-3 text-xs text-[#57534e] sm:col-span-2">
                <TrendingUp className="h-4 w-4 text-[#163832]" aria-hidden="true" />
                <span>
                  Tipo de cambio aplicado:{' '}
                  <strong className="text-[#1c1917] tabular-nums">
                    1 USD = Bs {propiedad.tipoCambioAplicado.toFixed(4)}
                  </strong>{' '}
                  (fecha de referencia: {formatearFechaPublicacion(propiedad.fechaTipoCambio)})
                </span>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="font-serif text-xl font-semibold text-[#1c1917]">
                Descripción completa
              </h2>
              <p className="mt-3 max-w-[65ch] text-base leading-relaxed whitespace-pre-line text-[#44403c]">
                {propiedad.descripcion}
              </p>
            </div>
          </section>

          {/* Historial cronológico de revisiones de esta propiedad */}
          <section className="rounded-3xl border border-[#d6d3cd] bg-white p-6 shadow-xs sm:p-8">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-[#163832]" aria-hidden="true" />
              <h2 className="font-serif text-xl font-semibold text-[#1c1917]">
                Historial de revisiones ({propiedad.revisiones.length})
              </h2>
            </div>

            {propiedad.revisiones.length === 0 ? (
              <p className="mt-3 text-sm text-[#57534e]">
                Esta propiedad aún no tiene dictámenes previos. Es su primera revisión.
              </p>
            ) : (
              <ol className="mt-4 space-y-3">
                {propiedad.revisiones.map((rev) => {
                  const aprobada = rev.decision === 'APROBADA';
                  return (
                    <li
                      key={rev.id}
                      className="rounded-2xl border border-[#e7e2d9] bg-[#faf8f4] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#1c1917]">
                          {aprobada ? (
                            <CheckCircle2 className="h-4 w-4 text-[#166534]" aria-hidden="true" />
                          ) : (
                            <RotateCcw className="h-4 w-4 text-[#9a3412]" aria-hidden="true" />
                          )}
                          <span>{aprobada ? 'Aprobada' : 'Devuelta'}</span> ·{' '}
                          <span>{rev.supervisor.nombreCompleto}</span>
                        </span>
                        <time dateTime={rev.creadoEn} className="text-[#57534e]">
                          {formatearFechaPublicacion(rev.creadoEn)}
                        </time>
                      </div>
                      {rev.observaciones ? (
                        <p className="mt-2 text-sm text-[#44403c]">{rev.observaciones}</p>
                      ) : (
                        <p className="mt-2 text-xs text-[#57534e] italic">Sin observaciones.</p>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        {/* Columna derecha fija: dictamen del supervisor */}
        <aside className="lg:sticky lg:top-32 lg:col-span-4">
          <AccionesRevisionSupervisor
            propiedadId={propiedad.id}
            tituloPropiedad={propiedad.titulo}
            estadoInicial={propiedad.estado}
            rutaVolver={rutaVolver}
            etiquetaVolver={etiquetaVolver}
            rutaDespuesEliminar={rutaDespuesEliminar}
          />
        </aside>
      </div>
    </main>
  );
}
