import { ArrowUpRight, Calendar, MapPin, User } from 'lucide-react';
import Link from 'next/link';

import { ImagenPropiedad } from '@/componentes/ui/imagen-propiedad';
import { InsigniaCategoria } from '@/componentes/ui/insignia-estado';
import { combinarClases } from '@/librerias/clases';
import {
  formatearFechaPublicacion,
  formatearPrecioBob,
  formatearPrecioUsd,
} from '@/librerias/formato';
import type { PropiedadPublicaDto } from '@/tipos/dominio';

interface PropiedadesTarjetaPropiedad {
  propiedad: PropiedadPublicaDto;
  prioritaria?: boolean;
}

/**
 * Tarjeta editorial de propiedad pública.
 * Sigue la guía de tarjetas accesibles: `<article>` semántico y enlace expandido únicamente en el título.
 */
export function TarjetaPropiedad({ propiedad, prioritaria = false }: PropiedadesTarjetaPropiedad) {
  const hrefDetalle = `/propiedades/${propiedad.id}`;

  return (
    <article
      className={combinarClases(
        'tarjeta-interactiva group flex flex-col overflow-hidden rounded-2xl border border-[#d6d3cd] bg-white shadow-xs transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#163832]/50 hover:shadow-md',
        !prioritaria ? 'tarjeta-optimizada' : ''
      )}
    >
      <div className="relative">
        <ImagenPropiedad
          src={propiedad.imagenPrincipal}
          alt={`${propiedad.titulo} en ${propiedad.zona}, ${propiedad.ciudad}`}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          prioritaria={prioritaria}
        />
        <div className="pointer-events-none absolute top-3 left-3">
          <InsigniaCategoria
            nombre={propiedad.categoria.nombre}
            className="bg-white/95 shadow-xs"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-1.5 text-xs font-medium text-[#57534e]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#9a4a1c]" aria-hidden="true" />
          <span>
            {propiedad.ciudad} · {propiedad.zona}
          </span>
        </p>

        <h2 className="mt-2 font-serif text-xl leading-snug font-semibold text-[#1c1917] transition-colors group-hover:text-[#163832]">
          <Link href={hrefDetalle} className="tarjeta-enlace">
            {propiedad.titulo}
          </Link>
        </h2>

        <div className="mt-4 rounded-xl border border-[#e7e2d9] bg-[#faf8f4] px-3.5 py-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold tracking-wide text-[#57534e] uppercase">
              Precio USD
            </span>
            <span className="text-lg font-bold text-[#163832] tabular-nums">
              {formatearPrecioUsd(propiedad.precioUsd)}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2 border-t border-[#e7e2d9] pt-1.5 text-sm">
            <span className="text-xs text-[#57534e]">Equivalente oficial</span>
            <span className="font-semibold text-[#9a4a1c] tabular-nums">
              {formatearPrecioBob(propiedad.precioBob)}
            </span>
          </div>
        </div>

        <footer className="mt-auto flex items-center justify-between gap-3 pt-4 text-xs text-[#57534e]">
          <div className="min-w-0 space-y-1">
            <p className="flex items-center gap-1.5 truncate font-medium text-[#1c1917]">
              <User className="h-3.5 w-3.5 shrink-0 text-[#163832]" aria-hidden="true" />
              <span className="truncate">{propiedad.agente.nombreCompleto}</span>
            </p>
            <p className="flex items-center gap-1.5 text-[#57534e]">
              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <time dateTime={propiedad.fechaPublicacion}>
                {formatearFechaPublicacion(propiedad.fechaPublicacion)}
              </time>
            </p>
          </div>

          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#d6d3cd] bg-[#f8f6f1] text-[#163832] transition group-hover:border-[#163832] group-hover:bg-[#163832] group-hover:text-white"
          >
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </footer>
      </div>
    </article>
  );
}
