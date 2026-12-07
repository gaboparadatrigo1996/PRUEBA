import { Building2, CheckCircle2 } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { EstadoVacio } from '@/componentes/compartidos/estado-vacio';
import { Paginacion } from '@/componentes/compartidos/paginacion';
import { FiltrosCatalogoPublico } from '@/componentes/propiedades/filtros-catalogo-publico';
import { TarjetaPropiedad } from '@/componentes/propiedades/tarjeta-propiedad';
import { obtenerPrimerParametroUrl } from '@/librerias/parametros-url';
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

export default async function PaginaPropiedadesPublicas({
  searchParams,
}: PropiedadesPaginaCatalogo) {
  const parametrosBrutos = await searchParams;
  const busquedaCruda = obtenerPrimerParametroUrl(parametrosBrutos.busqueda);
  const categoriaCruda = obtenerPrimerParametroUrl(parametrosBrutos.categoriaId);
  const paginaCruda = obtenerPrimerParametroUrl(parametrosBrutos.pagina);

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
    <main
      id="contenido-principal"
      tabIndex={-1}
      className="seccion-catalogo-anclaje mx-auto max-w-7xl px-4 py-8 focus:outline-none sm:px-6 lg:px-8 lg:py-12"
    >
      {/* Cabecera editorial integrada al lienzo (sin tarjeta verde encapsulada) */}
      <section className="transicion-entrada mb-7 border-b border-[#dfd9ce] pb-7 sm:mb-9 sm:pb-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#9a4a1c] uppercase">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#163832]" aria-hidden="true" />
              <span>Catálogo oficial verificado · Bolivia</span>
            </p>
            <h1 className="mt-3 font-serif text-3xl leading-[1.12] font-semibold tracking-tight text-[#1c1917] sm:text-4xl lg:text-[2.95rem]">
              Propiedades seleccionadas <span className="text-[#163832]">en toda Bolivia</span>
            </h1>
            <p className="mt-3.5 max-w-[60ch] text-base leading-relaxed text-[#57534e]">
              Explora casas, departamentos, oficinas, terrenos y quintas aprobados por supervisión
              en La Paz, Santa Cruz, Cochabamba, El Alto, Sucre y Tarija, con precios transparentes
              en dólares y su equivalente oficial en bolivianos.
            </p>
          </div>

          <dl className="grid shrink-0 grid-cols-3 gap-4 border-t border-[#e7e2d9] pt-4 text-left sm:gap-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <div>
              <dt className="text-[11px] font-semibold tracking-wider text-[#57534e] uppercase">
                Publicadas
              </dt>
              <dd className="mt-1 font-serif text-2xl font-semibold text-[#163832] tabular-nums">
                {resultado.paginacion.total}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold tracking-wider text-[#57534e] uppercase">
                Categorías
              </dt>
              <dd className="mt-1 font-serif text-2xl font-semibold text-[#1c1917] tabular-nums">
                {categorias.length}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold tracking-wider text-[#57534e] uppercase">
                Verificación
              </dt>
              <dd className="mt-1 font-serif text-2xl font-semibold text-[#9a4a1c] tabular-nums">
                100%
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Buscador y filtros completos pegajosos con transición flotante semitransparente */}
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
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {resultado.elementos.map((propiedad, indice) => (
              <TarjetaPropiedad key={propiedad.id} propiedad={propiedad} prioritaria={indice < 2} />
            ))}
          </div>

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
