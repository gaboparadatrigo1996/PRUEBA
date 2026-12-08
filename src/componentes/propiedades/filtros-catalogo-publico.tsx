'use client';

import { Loader2, Search, SlidersHorizontal, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent } from 'react';

import {
  SelectorEstilizado,
  type OpcionSelectorEstilizado,
} from '@/componentes/ui/selector-estilizado';
import { combinarClases } from '@/librerias/clases';
import type { CategoriaDto } from '@/tipos/dominio';

interface PropiedadesFiltrosCatalogoPublico {
  categorias: CategoriaDto[];
  busquedaInicial: string;
  categoriaIdInicial: string;
}

/**
 * Buscador completo del portal público con comportamiento pegajoso (sticky) libre de reflujos:
 * al desplazarse se compacta sutilmente mediante `transform: scale(...)` en GPU y transiciona
 * únicamente la opacidad de una capa semitransparente aislada (`backdrop-blur`), manteniendo
 * constante la altura del contenedor para un desplazamiento fluido a 60 fps.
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

  const opcionesCategorias = useMemo<OpcionSelectorEstilizado[]>(
    () => [
      { valor: '', etiqueta: 'Todas las categorías' },
      ...categorias.map((categoria) => ({
        valor: categoria.id,
        etiqueta: categoria.nombre,
      })),
    ],
    [categorias]
  );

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
        const siguiente = !entrada.isIntersecting && entrada.boundingClientRect.top < 88;
        setEstaFlotando((prev) => (prev === siguiente ? prev : siguiente));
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

      <div className="contenedor-buscador-pegajoso sticky top-[4.25rem] z-20 sm:top-[4.75rem]">
        <section
          aria-label="Buscador y filtros de propiedades"
          className={combinarClases(
            'relative mx-auto origin-top rounded-2xl px-3.5 py-3 transition-transform duration-200 ease-out sm:px-5 sm:py-4',
            estaFlotando ? 'scale-[0.985]' : 'scale-100'
          )}
        >
          {/* Capa sólida en reposo */}
          <span
            aria-hidden="true"
            className={combinarClases(
              'pointer-events-none absolute inset-0 -z-10 rounded-2xl border border-[#d6d3cd] bg-white shadow-xs transition-opacity duration-200 ease-out',
              estaFlotando ? 'opacity-0' : 'opacity-100'
            )}
          />

          {/* Capa flotante semitransparente con efecto vidrio esmerilado */}
          <span
            aria-hidden="true"
            className={combinarClases(
              'pointer-events-none absolute inset-0 -z-10 rounded-2xl border border-[#d6d3cd]/85 bg-white/80 shadow-[0_16px_36px_-14px_rgba(22,56,50,0.22)] ring-1 ring-white/75 backdrop-blur-[10px] transition-opacity duration-200 ease-out',
              estaFlotando ? 'opacity-100' : 'opacity-0'
            )}
          />

          <form
            role="search"
            onSubmit={manejarEnvio}
            className="grid grid-cols-12 items-end gap-2.5 sm:gap-3"
          >
            <div className="col-span-12 md:col-span-6">
              <label
                htmlFor="busqueda-propiedades"
                className="mb-1 hidden text-[11px] font-semibold tracking-wide text-[#44403c] uppercase sm:block"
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
                  className="block min-h-[2.65rem] w-full rounded-xl border border-[#78716c]/80 bg-white/95 py-2 pr-10 pl-10 text-sm text-[#1c1917] placeholder:text-[#78716c] transition-colors duration-150 hover:border-[#163832]"
                />
                {busqueda.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setBusqueda('');
                      navegarConFiltros('', categoriaId);
                    }}
                    aria-label="Limpiar texto de búsqueda"
                    className="absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#57534e] transition-colors hover:bg-[#f1ede4] hover:text-[#1c1917]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>

            <div className="col-span-8 md:col-span-4">
              <label
                htmlFor="filtro-categoria"
                className="mb-1 hidden text-[11px] font-semibold tracking-wide text-[#44403c] uppercase sm:block"
              >
                Categoría
              </label>
              <SelectorEstilizado
                id="filtro-categoria"
                name="categoriaId"
                valor={categoriaId}
                alCambiar={manejarCambioCategoria}
                opciones={opcionesCategorias}
                placeholder="Todas las categorías"
                etiquetaAccesible="Filtrar por categoría"
                iconoIzquierdo={<SlidersHorizontal className="h-4 w-4" />}
              />
            </div>

            <div className="col-span-4 flex items-center md:col-span-2">
              <button
                type="submit"
                disabled={enTransicion}
                className="inline-flex min-h-[2.65rem] w-full items-center justify-center gap-2 rounded-xl bg-[#163832] px-3 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0f2924] disabled:opacity-70 sm:px-4"
              >
                {enTransicion ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span className="hidden sm:inline">Buscando</span>
                  </>
                ) : (
                  <span>Buscar</span>
                )}
              </button>
            </div>
          </form>

          {/* Accesos rápidos por categoría con altura constante para evitar saltos al deslizar */}
          <div className="mt-2.5 flex flex-nowrap items-center gap-1.5 overflow-x-auto border-t border-[#ece7de]/80 pt-2.5 sm:mt-3 sm:flex-wrap sm:gap-2 sm:pt-3">
            <span className="shrink-0 text-xs font-medium text-[#57534e]">Explorar:</span>
            <button
              type="button"
              onClick={() => manejarCambioCategoria('')}
              aria-pressed={categoriaId === ''}
              className={combinarClases(
                'shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors duration-150',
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
                    'shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors duration-150',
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
