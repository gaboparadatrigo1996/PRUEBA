'use client';

import { ChevronDown, Loader2, Search, SlidersHorizontal, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition, type FormEvent } from 'react';

import { combinarClases } from '@/librerias/clases';
import type { CategoriaDto } from '@/tipos/dominio';

interface PropiedadesFiltrosCatalogoPublico {
  categorias: CategoriaDto[];
  busquedaInicial: string;
  categoriaIdInicial: string;
}

export function FiltrosCatalogoPublico({
  categorias,
  busquedaInicial,
  categoriaIdInicial,
}: PropiedadesFiltrosCatalogoPublico) {
  const router = useRouter();
  const [enTransicion, iniciarTransicion] = useTransition();

  const [busqueda, setBusqueda] = useState(busquedaInicial);
  const [categoriaId, setCategoriaId] = useState(categoriaIdInicial);

  useEffect(() => {
    setBusqueda(busquedaInicial);
  }, [busquedaInicial]);

  useEffect(() => {
    setCategoriaId(categoriaIdInicial);
  }, [categoriaIdInicial]);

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
    <section
      aria-label="Buscador y filtros de propiedades"
      className="rounded-2xl border border-[#d6d3cd] bg-white p-4 shadow-xs sm:p-5"
    >
      <form
        role="search"
        onSubmit={manejarEnvio}
        className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end"
      >
        <div className="md:col-span-6">
          <label
            htmlFor="busqueda-propiedades"
            className="mb-1.5 block text-xs font-semibold tracking-wide text-[#44403c] uppercase"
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
              className="block w-full min-h-[2.875rem] rounded-xl border border-[#78716c] bg-white py-2.5 pr-10 pl-10 text-sm text-[#1c1917] placeholder:text-[#78716c] transition hover:border-[#163832]"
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
            className="mb-1.5 block text-xs font-semibold tracking-wide text-[#44403c] uppercase"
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
              className="block w-full min-h-[2.875rem] appearance-none rounded-xl border border-[#78716c] bg-white py-2.5 pr-10 pl-10 text-sm text-[#1c1917] transition hover:border-[#163832]"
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
            className="inline-flex w-full min-h-[2.875rem] items-center justify-center gap-2 rounded-xl bg-[#163832] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f2924] disabled:opacity-70"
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

      {/* Accesos rápidos por categoría */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#ece7de] pt-3.5">
        <span className="text-xs font-medium text-[#57534e]">Explorar:</span>
        <button
          type="button"
          onClick={() => manejarCambioCategoria('')}
          aria-pressed={categoriaId === ''}
          className={combinarClases(
            'rounded-full border px-3 py-1 text-xs font-semibold transition',
            categoriaId === ''
              ? 'border-[#163832] bg-[#163832] text-white'
              : 'border-[#d6d3cd] bg-[#f8f6f1] text-[#44403c] hover:border-[#163832]'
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
                'rounded-full border px-3 py-1 text-xs font-semibold transition',
                activa
                  ? 'border-[#163832] bg-[#163832] text-white'
                  : 'border-[#d6d3cd] bg-[#f8f6f1] text-[#44403c] hover:border-[#163832]'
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
            className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#9a4a1c] underline-offset-4 hover:underline"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Limpiar filtros</span>
          </button>
        ) : null}
      </div>
    </section>
  );
}
