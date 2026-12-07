'use client';

import { ChevronDown, Loader2, Search, SlidersHorizontal, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition, type FormEvent } from 'react';

import { combinarClases } from '@/librerias/clases';
import type { CategoriaDto } from '@/tipos/dominio';

interface PropiedadesFiltrosCatalogoPublico {
  categorias: CategoriaDto[];
  busquedaInicial: string;
  categoriaIdInicial: string;
}

/**
 * Buscador completo del portal público con comportamiento pegajoso (sticky):
 * al desplazarse hacia abajo se compacta sutilmente y flota como tarjeta semitransparente
 * (`backdrop-blur-md`) gracias a IntersectionObserver + contenedor `scroll-state`.
 */
export function FiltrosCatalogoPublico({
  categorias,
  busquedaInicial,
  categoriaIdInicial,
}: PropiedadesFiltrosCatalogoPublico) {
  const router = useRouter();
  const [enTransicion, iniciarTransicion] = useTransition();

  const [busqueda, setBusqueda] = useState(busquedaInicial);
  const [categoriaId, setCategoriaId] = useState(categoriaIdInicial);
  const [estaFlotando, setEstaFlotando] = useState(false);

  const centinelaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setBusqueda(busquedaInicial);
  }, [busquedaInicial]);

  useEffect(() => {
    setCategoriaId(categoriaIdInicial);
  }, [categoriaIdInicial]);

  useEffect(() => {
    const centinela = centinelaRef.current;
    if (!centinela || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observador = new IntersectionObserver(
      (entradas) => {
        const entrada = entradas[0];
        if (!entrada) {
          return;
        }
        // Activa estado flotante únicamente cuando el centinela superó el borde superior bajo la cabecera
        setEstaFlotando(!entrada.isIntersecting && entrada.boundingClientRect.top < 84);
      },
      {
        rootMargin: '-76px 0px 0px 0px',
        threshold: [0, 1],
      }
    );

    observador.observe(centinela);
    return () => {
      observador.disconnect();
    };
  }, []);

  function navegarConFiltros(nuevaBusqueda: string, nuevaCategoriaId: string): void {
    const parametros = new URLSearchParams();
    const textoLimpio = nuevaBusqueda.trim();

    if (textoLimpio) {
      parametros.set('busqueda', textoLimpio);
    }
    if (nuevaCategoriaId) {
      parametros.set('categoriaId', nuevaCategoriaId);
    }

    const cadena = parametros.toString();
    const destino = cadena ? `/propiedades?${cadena}` : '/propiedades';

    iniciarTransicion(() => {
      router.push(destino);
    });
  }

  function manejarEnvio(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault();
    navegarConFiltros(busqueda, categoriaId);
  }

  function manejarCambioCategoria(nuevaCategoria: string): void {
    setCategoriaId(nuevaCategoria);
    navegarConFiltros(busqueda, nuevaCategoria);
  }

  function limpiarFiltros(): void {
    setBusqueda('');
    setCategoriaId('');
    navegarConFiltros('', '');
  }

  const tieneFiltrosActivos = busquedaInicial.trim().length > 0 || categoriaIdInicial.length > 0;

  return (
    <>
      {/* Centinela invisible para detectar el instante exacto en que el buscador queda fijo */}
      <div ref={centinelaRef} aria-hidden="true" className="pointer-events-none h-px w-full" />

      <div
        className={combinarClases(
          'contenedor-buscador-pegajoso sticky top-[4.4rem] z-20 transition-all duration-300 ease-out sm:top-[4.75rem]',
          estaFlotando ? 'py-1' : 'py-0'
        )}
      >
        <section
          aria-label="Buscador y filtros de propiedades"
          className={combinarClases(
            'mx-auto transition-all duration-300 ease-out will-change-transform',
            estaFlotando
              ? 'max-w-[98%] rounded-2xl border border-[#d6d3cd]/85 bg-white/82 px-3.5 py-2.5 shadow-[0_14px_34px_-12px_rgba(22,56,50,0.22)] ring-1 ring-white/60 backdrop-blur-md sm:max-w-[96%] sm:px-4 sm:py-3 lg:max-w-[94%]'
              : 'max-w-full rounded-2xl border border-[#d6d3cd] bg-white p-4 shadow-xs sm:p-5'
          )}
        >
          <form
            role="search"
            onSubmit={manejarEnvio}
            className={combinarClases(
              'grid grid-cols-1 md:grid-cols-12 md:items-end',
              estaFlotando ? 'gap-2 sm:gap-2.5' : 'gap-3'
            )}
          >
            <div className="md:col-span-6">
              <label
                htmlFor="busqueda-propiedades"
                className={combinarClases(
                  'block text-xs font-semibold tracking-wide text-[#44403c] uppercase transition-all duration-200',
                  estaFlotando ? 'sr-only' : 'mb-1.5'
                )}
              >
                Buscar por título, ciudad o zona
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#57534e]"
                  aria-hidden="true"
                />
                <input
                  id="busqueda-propiedades"
                  name="busqueda"
                  type="search"
                  enterKeyHint="search"
                  value={busqueda}
                  onChange={(evento) => setBusqueda(evento.target.value)}
                  placeholder="Ej. Calacoto, Equipetrol, departamento dúplex..."
                  className={combinarClases(
                    'block w-full rounded-xl border border-[#78716c]/80 bg-white/95 pr-10 pl-10 text-sm text-[#1c1917] placeholder:text-[#78716c] transition-all duration-200 hover:border-[#163832]',
                    estaFlotando ? 'min-h-[2.45rem] py-1.5' : 'min-h-[2.875rem] py-2.5'
                  )}
                />
                {busqueda.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setBusqueda('');
                      navegarConFiltros('', categoriaId);
                    }}
                    aria-label="Limpiar texto de búsqueda"
                    className="absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#57534e] transition hover:bg-[#f1ede4] hover:text-[#1c1917]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="filtro-categoria"
                className={combinarClases(
                  'block text-xs font-semibold tracking-wide text-[#44403c] uppercase transition-all duration-200',
                  estaFlotando ? 'sr-only' : 'mb-1.5'
                )}
              >
                Categoría
              </label>
              <div className="relative">
                <SlidersHorizontal
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#57534e]"
                  aria-hidden="true"
                />
                <select
                  id="filtro-categoria"
                  name="categoriaId"
                  value={categoriaId}
                  onChange={(evento) => manejarCambioCategoria(evento.target.value)}
                  className={combinarClases(
                    'block w-full appearance-none rounded-xl border border-[#78716c]/80 bg-white/95 pr-10 pl-10 text-sm text-[#1c1917] transition-all duration-200 hover:border-[#163832]',
                    estaFlotando ? 'min-h-[2.45rem] py-1.5' : 'min-h-[2.875rem] py-2.5'
                  )}
                >
                  <option value="">Todas las categorías</option>
                  {categorias.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.nombre}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#57534e]"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 md:col-span-2">
              <button
                type="submit"
                disabled={enTransicion}
                className={combinarClases(
                  'inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#163832] px-4 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#0f2924] disabled:opacity-70',
                  estaFlotando ? 'min-h-[2.45rem] py-1.5' : 'min-h-[2.875rem] py-2.5'
                )}
              >
                {enTransicion ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Buscando</span>
                  </>
                ) : (
                  <span>Buscar</span>
                )}
              </button>
            </div>
          </form>

          {/* Accesos rápidos por categoría: siempre visibles, compactados en una línea al flotar */}
          <div
            className={combinarClases(
              'flex items-center gap-1.5 border-t border-[#ece7de]/80 transition-all duration-300',
              estaFlotando ? 'mt-2 flex-nowrap overflow-x-auto pt-2' : 'mt-4 flex-wrap gap-2 pt-3.5'
            )}
          >
            <span className="shrink-0 text-xs font-medium text-[#57534e]">Explorar:</span>
            <button
              type="button"
              onClick={() => manejarCambioCategoria('')}
              aria-pressed={categoriaId === ''}
              className={combinarClases(
                'shrink-0 rounded-full border text-xs font-semibold transition-all duration-200',
                estaFlotando ? 'px-2.5 py-0.5' : 'px-3 py-1',
                categoriaId === ''
                  ? 'border-[#163832] bg-[#163832] text-white shadow-xs'
                  : 'border-[#d6d3cd] bg-[#f8f6f1]/90 text-[#44403c] hover:border-[#163832]'
              )}
            >
              Todas
            </button>
            {categorias.map((categoria) => {
              const activa = categoriaId === categoria.id;
              return (
                <button
                  key={categoria.id}
                  type="button"
                  onClick={() => manejarCambioCategoria(categoria.id)}
                  aria-pressed={activa}
                  className={combinarClases(
                    'shrink-0 rounded-full border text-xs font-semibold transition-all duration-200',
                    estaFlotando ? 'px-2.5 py-0.5' : 'px-3 py-1',
                    activa
                      ? 'border-[#163832] bg-[#163832] text-white shadow-xs'
                      : 'border-[#d6d3cd] bg-[#f8f6f1]/90 text-[#44403c] hover:border-[#163832]'
                  )}
                >
                  {categoria.nombre}
                </button>
              );
            })}

            {tieneFiltrosActivos ? (
              <button
                type="button"
                onClick={limpiarFiltros}
                className="ml-auto inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#9a4a1c] underline-offset-4 hover:underline"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Limpiar filtros</span>
              </button>
            ) : null}
          </div>
        </section>
      </div>
    </>
  );
}
