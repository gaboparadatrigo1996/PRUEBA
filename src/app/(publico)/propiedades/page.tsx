import { Building2, CheckCircle2 } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { EstadoVacio } from '@/componentes/compartidos/estado-vacio';
import { Paginacion } from '@/componentes/compartidos/paginacion';
import { FiltrosCatalogoPublico } from '@/componentes/propiedades/filtros-catalogo-publico';
import { TarjetaPropiedad } from '@/componentes/propiedades/tarjeta-propiedad';
import { obtenerCatalogoCategorias } from '@/servicios/servicio-categorias';
import { obtenerPropiedadesPublicas } from '@/servicios/servicio-propiedades';
import { esquemaFiltrosPublicos } from '@/validaciones/propiedades';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Propiedades en Bolivia',
  description:
    'Explora casas, departamentos, terrenos, oficinas y locales comerciales verificados en Bolivia con precios en dólares y bolivianos al tipo de cambio oficial.',
};

interface PropiedadesPaginaCatalogo {
  searchParams: Promise<{
    busqueda?: string | string[];
    categoriaId?: string | string[];
    pagina?: string | string[];
  }>;
}

function tomarPrimerValor(valor: string | string[] | undefined): string | undefined {
  return typeof valor === 'string' ? valor : Array.isArray(valor) ? valor[0] : undefined;
}

export default async function PaginaPropiedadesPublicas({
  searchParams,
}: PropiedadesPaginaCatalogo) {
  const parametrosBrutos = await searchParams;
  const busquedaCruda = tomarPrimerValor(parametrosBrutos.busqueda);
  const categoriaCruda = tomarPrimerValor(parametrosBrutos.categoriaId);
  const paginaCruda = tomarPrimerValor(parametrosBrutos.pagina);

  const validacionFiltros = esquemaFiltrosPublicos.safeParse({
    busqueda: busquedaCruda,
    categoriaId: categoriaCruda,
    pagina: paginaCruda,
    limite: 9,
  });

  const filtros = validacionFiltros.success
    ? validacionFiltros.data
    : { busqueda: undefined, categoriaId: undefined, pagina: 1, limite: 9 };

  const [categorias, resultado] = await Promise.all([
    obtenerCatalogoCategorias(),
    obtenerPropiedadesPublicas(filtros),
  ]);

  const categoriaSeleccionada = categorias.find((c) => c.id === filtros.categoriaId);
  const hayFiltros = Boolean(filtros.busqueda || filtros.categoriaId);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Encabezado editorial compacto */}
      <section className="mb-8 rounded-3xl border border-[#d6d3cd] bg-[#163832] px-6 py-8 text-[#f8f6f1] shadow-sm sm:px-10 sm:py-10">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wider text-[#f3b58c] uppercase">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Catálogo oficial verificado</span>
          </p>
          <h1 className="mt-4 font-serif text-3xl leading-tight font-semibold tracking-tight text-white sm:text-4xl lg:text-[2.75rem]">
            Propiedades inmobiliarias seleccionadas en toda Bolivia
          </h1>
          <p className="mt-3 max-w-[58ch] text-base text-[#d6e4df]">
            Consulta propiedades aprobadas en La Paz, Santa Cruz, Cochabamba, El Alto, Sucre y
            Tarija con precios transparentes en dólares estadounidenses y su equivalente oficial en
            bolivianos.
          </p>
        </div>
      </section>

      {/* Búsqueda y filtros compartibles por URL */}
      <FiltrosCatalogoPublico
        categorias={categorias}
        busquedaInicial={filtros.busqueda ?? ''}
        categoriaIdInicial={filtros.categoriaId ?? ''}
      />

      {/* Resumen de resultados */}
      <div className="mt-8 mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#57534e]">
          Mostrando{' '}
          <strong className="font-semibold text-[#1c1917] tabular-nums">
            {resultado.elementos.length}
          </strong>{' '}
          de{' '}
          <strong className="font-semibold text-[#1c1917] tabular-nums">
            {resultado.paginacion.total}
          </strong>{' '}
          propiedad(es) aprobada(s)
          {categoriaSeleccionada ? (
            <>
              {' '}
              en <strong className="text-[#163832]">{categoriaSeleccionada.nombre}</strong>
            </>
          ) : null}
          {filtros.busqueda ? (
            <>
              {' '}
              para <strong className="text-[#1c1917]">«{filtros.busqueda}»</strong>
            </>
          ) : null}
          .
        </p>
      </div>

      {/* Grilla de propiedades o estado vacío */}
      {resultado.elementos.length === 0 ? (
        <EstadoVacio
          titulo="No se encontraron propiedades"
          descripcion={
            hayFiltros
              ? 'No hay propiedades aprobadas que coincidan con tu búsqueda o categoría seleccionada. Prueba con otros términos o restablece los filtros.'
              : 'Actualmente no existen propiedades publicadas en el catálogo. Vuelve pronto para explorar nuevas opciones.'
          }
          icono={<Building2 className="h-7 w-7" aria-hidden="true" />}
          accion={
            hayFiltros ? (
              <Link
                href="/propiedades"
                className="inline-flex min-h-[2.75rem] items-center justify-center rounded-xl bg-[#163832] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f2924]"
              >
                Ver todas las propiedades
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <section
            aria-label="Listado de propiedades aprobadas"
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {resultado.elementos.map((propiedad, indice) => (
              <TarjetaPropiedad key={propiedad.id} propiedad={propiedad} prioritaria={indice < 3} />
            ))}
          </section>

          <Paginacion
            paginacion={resultado.paginacion}
            rutaBase="/propiedades"
            parametrosActuales={{
              busqueda: filtros.busqueda,
              categoriaId: filtros.categoriaId,
            }}
          />
        </>
      )}
    </main>
  );
}
