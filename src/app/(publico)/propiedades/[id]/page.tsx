import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  ShieldCheck,
  TrendingUp,
  User,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { GaleriaPropiedad } from '@/componentes/propiedades/galeria-propiedad';
import { InsigniaCategoria } from '@/componentes/ui/insignia-estado';
import {
  construirEnlaceCorreoContacto,
  construirEnlaceTelefono,
  construirEnlaceWhatsapp,
  formatearFechaPublicacion,
  formatearPrecioBob,
  formatearPrecioUsd,
  formatearTelefonoMostrar,
  formatearUbicacion,
} from '@/librerias/formato';
import { obtenerSesion } from '@/librerias/sesion';
import { obtenerDetallePropiedadPublica } from '@/servicios/servicio-propiedades';
import { esquemaIdUuid } from '@/validaciones/comunes';

export const dynamic = 'force-dynamic';

interface PropiedadesPaginaDetalle {
  params: Promise<{ id: string }>;
}

async function cargarPropiedadAprobada(idCrudo: string) {
  const validacion = esquemaIdUuid.safeParse(idCrudo);
  if (!validacion.success) {
    return null;
  }

  try {
    return await obtenerDetallePropiedadPublica(validacion.data);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PropiedadesPaginaDetalle): Promise<Metadata> {
  const { id } = await params;
  const propiedad = await cargarPropiedadAprobada(id);

  if (!propiedad) {
    return {
      title: 'Propiedad no encontrada',
      description: 'La propiedad solicitada no existe o no está disponible públicamente.',
    };
  }

  const resumen = `${propiedad.categoria.nombre} en ${propiedad.zona}, ${propiedad.ciudad} · ${formatearPrecioUsd(propiedad.precioUsd)} (${formatearPrecioBob(propiedad.precioBob)}).`;

  return {
    title: propiedad.titulo,
    description: resumen,
    openGraph: {
      title: propiedad.titulo,
      description: resumen,
      type: 'article',
      ...(propiedad.imagenPrincipal ? { images: [propiedad.imagenPrincipal] } : {}),
    },
  };
}

export default async function PaginaDetallePropiedadPublica({ params }: PropiedadesPaginaDetalle) {
  const { id } = await params;
  const [propiedad, sesion] = await Promise.all([cargarPropiedadAprobada(id), obtenerSesion()]);

  if (!propiedad) {
    notFound();
  }

  const esAgentePropietario = sesion?.rol === 'AGENTE' && sesion.id === propiedad.agente.id;
  const esSupervisor = sesion?.rol === 'SUPERVISOR';

  const telefonoAgenteMostrar = formatearTelefonoMostrar(propiedad.agente.telefono);
  const mensajeWhatsapp = `Hola ${propiedad.agente.nombreCompleto}, estoy interesado en la propiedad «${propiedad.titulo}» en ${propiedad.zona}, ${propiedad.ciudad} (${formatearPrecioUsd(propiedad.precioUsd)}). ¿Podría brindarme más información?`;
  const enlaceWhatsapp = construirEnlaceWhatsapp(propiedad.agente.telefono, mensajeWhatsapp);
  const enlaceTelefono = construirEnlaceTelefono(propiedad.agente.telefono);
  const enlaceCorreo = construirEnlaceCorreoContacto(
    propiedad.agente.correo,
    `Consulta sobre propiedad: ${propiedad.titulo}`,
    `Hola ${propiedad.agente.nombreCompleto},\n\nEstoy interesado en la propiedad «${propiedad.titulo}» ubicada en ${propiedad.zona}, ${propiedad.ciudad} (${formatearPrecioUsd(propiedad.precioUsd)}).\n\n¿Podría indicarme disponibilidad para coordinar más detalles o una visita?\n\nMuchas gracias.`
  );

  return (
    <main
      id="contenido-principal"
      tabIndex={-1}
      className="mx-auto max-w-7xl px-4 py-8 focus:outline-none sm:px-6 lg:px-8 lg:pt-8 lg:pb-4"
    >
      {/* Migas de pan accesibles (Modern Web Guidance) */}
      <nav aria-label="Migas de pan" className="ruta-migas mb-5 text-sm text-[#57534e]">
        <ol className="flex flex-wrap items-center">
          <li>
            <Link
              href="/propiedades"
              className="underline-offset-4 transition hover:text-[#163832] hover:underline"
            >
              Propiedades
            </Link>
          </li>
          <li>
            <Link
              href={`/propiedades?categoriaId=${propiedad.categoria.id}`}
              className="underline-offset-4 transition hover:text-[#163832] hover:underline"
            >
              {propiedad.categoria.nombre}
            </Link>
          </li>
          <li>
            <Link
              href={`/propiedades/${propiedad.id}`}
              aria-current="page"
              className="font-semibold text-[#1c1917]"
            >
              {propiedad.titulo}
            </Link>
          </li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Columna principal: galería, título y descripción completa */}
        <article className="transicion-entrada space-y-6 lg:col-span-8">
          <GaleriaPropiedad
            imagenPrincipal={propiedad.imagenPrincipal}
            imagenesGaleria={propiedad.imagenesGaleria}
            altBase={`${propiedad.titulo} en ${propiedad.zona}, ${propiedad.ciudad}`}
            etiquetaSinImagen="Propiedad publicada sin fotografía principal"
          />

          <section className="rounded-3xl border border-[#d6d3cd] bg-white p-6 shadow-xs sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <InsigniaCategoria nombre={propiedad.categoria.nombre} />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#86efac] bg-[#f0fdf4] px-3 py-1 text-xs font-semibold text-[#166534]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Publicación aprobada</span>
              </span>
            </div>

            <h1 className="mt-4 font-serif text-3xl leading-tight font-semibold tracking-tight text-[#1c1917] sm:text-4xl">
              {propiedad.titulo}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[#ece7de] pb-5 text-sm text-[#57534e]">
              <p className="flex items-center gap-1.5 font-medium text-[#1c1917]">
                <MapPin className="h-4 w-4 shrink-0 text-[#9a4a1c]" aria-hidden="true" />
                <span>{formatearUbicacion(propiedad.ciudad, propiedad.zona)}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 shrink-0 text-[#163832]" aria-hidden="true" />
                <span>
                  Publicado el{' '}
                  <time
                    dateTime={propiedad.fechaPublicacion}
                    className="font-medium text-[#1c1917]"
                  >
                    {formatearFechaPublicacion(propiedad.fechaPublicacion)}
                  </time>
                </span>
              </p>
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

          <div>
            <Link
              href="/propiedades"
              className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-xl border border-[#78716c] bg-white px-5 py-2.5 text-sm font-semibold text-[#1c1917] transition hover:border-[#163832] hover:bg-[#f1ede4]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Volver al catálogo público</span>
            </Link>
          </div>
        </article>

        {/* Columna lateral fija: precios USD/Bs, detalle cambiario y agente a cargo */}
        <aside className="columna-lateral-propiedad space-y-3 lg:sticky lg:top-[5.25rem] lg:col-span-4 lg:-mx-2 lg:max-h-[calc(100dvh-5.75rem)] lg:overflow-y-auto lg:overscroll-contain lg:px-2 lg:pb-1.5">
          <section
            aria-label="Resumen de precio y tipo de cambio"
            className="rounded-3xl border border-[#d6d3cd] bg-white p-5 shadow-sm lg:p-4"
          >
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[11px] font-semibold tracking-wider text-[#9a4a1c] uppercase">
                Valor de la propiedad
              </p>
              <p className="text-[11px] font-medium text-[#57534e]">Precio en USD</p>
            </div>

            <p className="mt-1 font-serif text-[1.75rem] leading-tight font-bold text-[#163832] tabular-nums">
              {formatearPrecioUsd(propiedad.precioUsd)}
            </p>

            <div className="mt-2.5 rounded-2xl border border-[#e7e2d9] bg-[#faf8f4] px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-[#57534e]">
                Equivalente en bolivianos (BOB)
              </p>
              <p className="mt-0.5 text-xl leading-tight font-bold text-[#9a4a1c] tabular-nums">
                {formatearPrecioBob(propiedad.precioBob)}
              </p>
              <div className="mt-2 flex items-start gap-2 border-t border-[#e7e2d9] pt-2 text-[11px] leading-snug text-[#57534e]">
                <TrendingUp
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#163832]"
                  aria-hidden="true"
                />
                <div>
                  <p>
                    TC oficial BCB:{' '}
                    <strong className="font-semibold text-[#1c1917] tabular-nums">
                      1 USD = Bs {propiedad.tipoCambioAplicado.toFixed(4)}
                    </strong>
                  </p>
                  <p className="mt-0.5">
                    Referencia:{' '}
                    <time dateTime={propiedad.fechaTipoCambio}>
                      {formatearFechaPublicacion(propiedad.fechaTipoCambio)}
                    </time>
                  </p>
                </div>
              </div>
            </div>

            <dl className="mt-3 space-y-1 border-t border-[#ece7de] pt-2.5 text-[13px]">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#57534e]">Categoría</dt>
                <dd className="font-semibold text-[#1c1917]">{propiedad.categoria.nombre}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#57534e]">Ciudad</dt>
                <dd className="font-semibold text-[#1c1917]">{propiedad.ciudad}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[#57534e]">Zona</dt>
                <dd className="font-semibold text-[#1c1917]">{propiedad.zona}</dd>
              </div>
            </dl>
          </section>

          <section
            aria-label="Agente inmobiliario a cargo"
            className="rounded-3xl border border-[#d6d3cd] bg-[#163832] p-5 text-[#f8f6f1] shadow-sm lg:p-4"
          >
            <p className="text-[11px] font-semibold tracking-wider text-[#f3b58c] uppercase">
              Agente a cargo
            </p>
            <div className="mt-2 flex items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                <User className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-serif text-base leading-snug font-semibold text-white">
                  {propiedad.agente.nombreCompleto}
                </p>
                <p className="text-[11px] text-[#d6e4df]">Agente verificado · InmoAndes Bolivia</p>
              </div>
            </div>
            <div className="mt-2.5 space-y-1 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-[#f8f6f1]">
              {telefonoAgenteMostrar ? (
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-[#f3b58c]" aria-hidden="true" />
                  <span className="font-medium tabular-nums">{telefonoAgenteMostrar}</span>
                </p>
              ) : null}
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#f3b58c]" aria-hidden="true" />
                <span className="break-all text-[#e5efeb]">{propiedad.agente.correo}</span>
              </p>
            </div>

            <div className="mt-2.5 space-y-1.5">
              {enlaceWhatsapp ? (
                <a
                  href={enlaceWhatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[2.5rem] w-full items-center justify-center gap-2 rounded-xl bg-[#25d366] px-4 py-2 text-sm font-semibold text-[#052e16] transition hover:bg-[#1ebe5d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3b58c]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Contactar por WhatsApp</span>
                  <span className="sr-only"> (se abre en una nueva pestaña)</span>
                </a>
              ) : null}

              <div className={enlaceTelefono ? 'grid grid-cols-2 gap-2' : 'grid grid-cols-1'}>
                {enlaceTelefono ? (
                  <a
                    href={enlaceTelefono}
                    className="inline-flex min-h-[2.375rem] w-full items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3b58c]"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Llamar</span>
                  </a>
                ) : null}

                <a
                  href={enlaceCorreo}
                  className="inline-flex min-h-[2.375rem] w-full items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3b58c]"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Enviar correo</span>
                </a>
              </div>
            </div>

            <p className="mt-2.5 border-t border-white/15 pt-2 text-[11px] leading-snug text-[#d6e4df]">
              Esta ficha fue revisada y aprobada por el equipo de supervisión antes de su
              publicación en el portal.
            </p>

            {esAgentePropietario ? (
              <Link
                href={`/panel/agente/${propiedad.id}/editar`}
                className="mt-2.5 inline-flex min-h-[2.375rem] w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-1.5 text-xs font-semibold text-[#163832] transition hover:bg-[#f1ede4]"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Editar mi propiedad</span>
              </Link>
            ) : null}

            {esSupervisor ? (
              <Link
                href={`/panel/supervisor/${propiedad.id}?vista=historial`}
                className="mt-2.5 inline-flex min-h-[2.375rem] w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-1.5 text-xs font-semibold text-[#163832] transition hover:bg-[#f1ede4]"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Gestionar o eliminar en panel</span>
              </Link>
            ) : null}
          </section>
        </aside>
      </div>
    </main>
  );
}
