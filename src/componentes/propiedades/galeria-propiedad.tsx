'use client';

import { ChevronLeft, ChevronRight, Images } from 'lucide-react';
import Image from 'next/image';
import { useState, type KeyboardEvent } from 'react';

import { ImagenPropiedad } from '@/componentes/ui/imagen-propiedad';
import { combinarClases } from '@/librerias/clases';

interface PropiedadesGaleriaPropiedad {
  imagenPrincipal: string | null;
  imagenesGaleria: string[];
  altBase: string;
  etiquetaSinImagen?: string;
}

/**
 * Visor editorial de fotografías para la ficha de propiedad (pública y supervisión).
 * Si existe 0 o 1 imagen se renderiza como imagen simple; con 2+ imágenes habilita
 * navegación por flechas, teclado y tira de miniaturas con transición suave.
 */
export function GaleriaPropiedad({
  imagenPrincipal,
  imagenesGaleria,
  altBase,
  etiquetaSinImagen = 'Propiedad sin fotografía principal',
}: PropiedadesGaleriaPropiedad) {
  const todasLasFotos = [
    ...(imagenPrincipal ? [imagenPrincipal] : []),
    ...imagenesGaleria.filter((url) => url !== imagenPrincipal),
  ];

  const [indiceActivo, setIndiceActivo] = useState(0);

  if (todasLasFotos.length <= 1) {
    return (
      <div className="overflow-hidden rounded-3xl border border-[#d6d3cd] bg-white shadow-sm">
        <ImagenPropiedad
          src={todasLasFotos[0] ?? null}
          alt={altBase}
          sizes="(max-width: 1024px) 100vw, 66vw"
          prioritaria
          etiquetaSinImagen={etiquetaSinImagen}
        />
      </div>
    );
  }

  const indiceSeguro = Math.min(indiceActivo, todasLasFotos.length - 1);
  const fotoActual = todasLasFotos[indiceSeguro] ?? null;

  function irAnterior(): void {
    setIndiceActivo((prev) => (prev === 0 ? todasLasFotos.length - 1 : prev - 1));
  }

  function irSiguiente(): void {
    setIndiceActivo((prev) => (prev === todasLasFotos.length - 1 ? 0 : prev + 1));
  }

  function manejarTeclado(evento: KeyboardEvent<HTMLDivElement>): void {
    if (evento.key === 'ArrowLeft') {
      evento.preventDefault();
      irAnterior();
    } else if (evento.key === 'ArrowRight') {
      evento.preventDefault();
      irSiguiente();
    }
  }

  return (
    <div
      onKeyDown={manejarTeclado}
      className="space-y-3"
      aria-label={`Galería de ${todasLasFotos.length} fotografías`}
    >
      <div className="group relative overflow-hidden rounded-3xl border border-[#d6d3cd] bg-white shadow-sm">
        <ImagenPropiedad
          key={fotoActual ?? 'vacia'}
          src={fotoActual}
          alt={`${altBase} — vista ${indiceSeguro + 1} de ${todasLasFotos.length}`}
          sizes="(max-width: 1024px) 100vw, 66vw"
          prioritaria={indiceSeguro === 0}
          etiquetaSinImagen={etiquetaSinImagen}
        />

        {/* Controles anterior / siguiente */}
        <button
          type="button"
          onClick={irAnterior}
          aria-label="Fotografía anterior"
          className="absolute top-1/2 left-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-[#1c1917]/65 text-white shadow-md backdrop-blur-xs transition hover:bg-[#163832]"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={irSiguiente}
          aria-label="Siguiente fotografía"
          className="absolute top-1/2 right-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-[#1c1917]/65 text-white shadow-md backdrop-blur-xs transition hover:bg-[#163832]"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Indicador numérico */}
        <div className="pointer-events-none absolute right-3.5 bottom-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#1c1917]/75 px-3 py-1 text-xs font-semibold text-white tabular-nums backdrop-blur-xs">
          <Images className="h-3.5 w-3.5 text-[#f3b58c]" aria-hidden="true" />
          <span>
            {indiceSeguro + 1} / {todasLasFotos.length}
          </span>
        </div>
      </div>

      {/* Tira de miniaturas seleccionables */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
        {todasLasFotos.map((url, indice) => {
          const activa = indice === indiceSeguro;
          const esLocal = url.startsWith('/api/archivos/');
          return (
            <button
              key={`${url}-${indice}`}
              type="button"
              onClick={() => setIndiceActivo(indice)}
              aria-label={`Ver fotografía ${indice + 1} de ${todasLasFotos.length}`}
              aria-pressed={activa}
              className={combinarClases(
                'relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 bg-[#ebe6dc] transition-all duration-200 sm:h-20 sm:w-28',
                activa
                  ? 'border-[#163832] ring-2 ring-[#163832]/25'
                  : 'border-transparent opacity-75 hover:opacity-100'
              )}
            >
              <Image
                src={url}
                alt=""
                fill
                sizes="120px"
                unoptimized={esLocal}
                className="object-cover"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
