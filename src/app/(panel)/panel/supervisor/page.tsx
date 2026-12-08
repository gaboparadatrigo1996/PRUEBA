import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  History,
  MapPin,
  RotateCcw,
  User,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { EstadoVacio } from '@/componentes/compartidos/estado-vacio';
import { Paginacion } from '@/componentes/compartidos/paginacion';
import { BotonEliminarPropiedadSupervisor } from '@/componentes/panel/boton-eliminar-propiedad-supervisor';
import { ImagenPropiedad } from '@/componentes/ui/imagen-propiedad';
import { InsigniaCategoria, InsigniaEstado } from '@/componentes/ui/insignia-estado';
import { PestanasCapsula } from '@/componentes/ui/pestanas-capsula';
import { combinarClases } from '@/librerias/clases';
import {
  formatearFechaPublicacion,
  formatearPrecioBob,
  formatearPrecioUsd,
} from '@/librerias/formato';
import { obtenerPrimerParametroUrl } from '@/librerias/parametros-url';
import { obtenerSesion } from '@/librerias/sesion';
import {
  obtenerHistorialRevisiones,
  obtenerPropiedadesPendientesRevision,
  obtenerResumenSupervisor,
} from '@/servicios/servicio-revisiones';
import { esquemaFiltrosRevisiones } from '@/validaciones/revisiones';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Panel del Supervisor',
  description: 'Bandeja de propiedades en revisión e historial de dictámenes.',
};

interface PropiedadesPaginaSupervisor {
  searchParams: Promise<{
    vista?: string | string[];
    decision?: string | string[];
    pagina?: string | string[];
    aviso?: string | string[];
  }>;
}

export default async function PaginaPanelSupervisor({ searchParams }: PropiedadesPaginaSupervisor) {
  const sesion = await obtenerSesion();
  if (!sesion) {
    redirect('/ingresar?siguiente=/panel/supervisor');
  }
  if (sesion.rol !== 'SUPERVISOR') {
    redirect('/acceso-denegado');
  }

  const parametros = await searchParams;
  const vista =
    obtenerPrimerParametroUrl(parametros.vista) === 'historial' ? 'historial' : 'pendientes';
  const decisionCruda = obtenerPrimerParametroUrl(parametros.decision);
  const paginaCruda = obtenerPrimerParametroUrl(parametros.pagina);
  const aviso = obtenerPrimerParametroUrl(parametros.aviso);

  const validacion = esquemaFiltrosRevisiones.safeParse({
    decision: decisionCruda,
    pagina: paginaCruda,
    limite: 12,
  });

  const filtros = validacion.success
    ? validacion.data
    : { decision: undefined, pagina: 1, limite: 12 };

  const resumen = await obtenerResumenSupervisor();

  if (vista === 'historial') {
    const historial = await obtenerHistorialRevisiones(filtros);
    const parametrosDetalleHistorial = new URLSearchParams({ vista: 'historial' });
    if (filtros.decision) {
      parametrosDetalleHistorial.set('decision', filtros.decision);
    }
    const sufijoDetalleHistorial = `?${parametrosDetalleHistorial.toString()}`;

    return (
      <main id="contenido-principal" tabIndex={-1} className="space-y-6 focus:outline-none">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#9a4a1c] uppercase">
              Auditoría editorial
            </p>
            <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1c1917]">
              Historial de revisiones
            </h1>
            <p className="mt-1 text-sm text-[#57534e]">
              Consulta el registro completo de aprobaciones y devoluciones emitidas sobre las
              propiedades.
            </p>
          </div>
          <Link
            href="/panel/supervisor"
            className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-xl border border-[#78716c] bg-white px-4 py-2 text-sm font-semibold text-[#1c1917] transition hover:border-[#163832] hover:bg-[#f1ede4]"
          >
            <ClipboardCheck className="h-4 w-4 text-[#163832]" aria-hidden="true" />
            <span>Ver pendientes ({resumen.pendientes})</span>
          </Link>
        </div>

        {aviso === 'eliminada' ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-[#86efac] bg-[#f0fdf4] px-4 py-3 text-sm font-medium text-[#166534]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>La propiedad y sus fotografías asociadas fueron eliminadas correctamente.</span>
          </div>
        ) : null}

        {/* Resumen */}
        <section
          aria-label="Resumen de supervisión"
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <div className="rounded-2xl border border-[#d6d3cd] bg-white px-5 py-4 shadow-xs">
            <p className="text-xs font-medium text-[#57534e]">Pendientes en bandeja</p>
            <p className="mt-1 font-serif text-2xl font-bold text-[#1d4ed8] tabular-nums">
              {resumen.pendientes}
            </p>
          </div>
          <div className="rounded-2xl border border-[#d6d3cd] bg-white px-5 py-4 shadow-xs">
            <p className="text-xs font-medium text-[#57534e]">Dictámenes aprobados</p>
            <p className="mt-1 font-serif text-2xl font-bold text-[#166534] tabular-nums">
              {resumen.aprobadasHistorial}
            </p>
          </div>
          <div className="rounded-2xl border border-[#d6d3cd] bg-white px-5 py-4 shadow-xs">
            <p className="text-xs font-medium text-[#57534e]">Dictámenes devueltos</p>
            <p className="mt-1 font-serif text-2xl font-bold text-[#9a3412] tabular-nums">
              {resumen.devueltasHistorial}
            </p>
          </div>
        </section>

        {/* Filtros por decisión con cápsula deslizante flotante */}
        <PestanasCapsula
          etiquetaAccesible="Filtrar historial por decisión"
          flotanteAlDeslizar
          nivelFlotante="secundario"
          elementos={[
            {
              clave: 'TODAS',
              href: '/panel/supervisor?vista=historial',
              etiqueta: 'Todas las decisiones',
              activo: filtros.decision === undefined,
            },
            {
              clave: 'APROBADA',
              href: '/panel/supervisor?vista=historial&decision=APROBADA',
              etiqueta: 'Aprobadas',
              activo: filtros.decision === 'APROBADA',
              insignia: resumen.aprobadasHistorial,
            },
            {
              clave: 'DEVUELTA',
              href: '/panel/supervisor?vista=historial&decision=DEVUELTA',
              etiqueta: 'Devueltas',
              activo: filtros.decision === 'DEVUELTA',
              insignia: resumen.devueltasHistorial,
            },
          ]}
        />

        {historial.elementos.length === 0 ? (
          <EstadoVacio
            titulo="No existen revisiones registradas"
            descripcion="Cuando apruebes o devuelvas propiedades aparecerán aquí con sus observaciones y fecha exacta."
            icono={<History className="h-7 w-7" aria-hidden="true" />}
          />
        ) : (
          <div className="space-y-3">
            {historial.elementos.map((registro, indice) => {
              const fueAprobada = registro.decision === 'APROBADA';
              return (
                <article
                  key={registro.id}
                  className={combinarClases(
                    'rounded-2xl border border-[#d6d3cd] bg-white p-5 shadow-xs',
                    indice > 2 ? 'fila-panel-optimizada' : ''
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={combinarClases(
                            'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold',
                            fueAprobada
                              ? 'border-[#86efac] bg-[#f0fdf4] text-[#166534]'
                              : 'border-[#fdba74] bg-[#fff7ed] text-[#9a3412]'
                          )}
                        >
                          {fueAprobada ? (
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>Dictamen: {fueAprobada ? 'Aprobada' : 'Devuelta'}</span>
                        </span>
                        <InsigniaEstado estado={registro.propiedad.estado} />
                        <InsigniaCategoria nombre={registro.propiedad.categoria.nombre} />
                      </div>

                      <h2 className="font-serif text-lg font-semibold text-[#1c1917]">
                        <Link
                          href={`/panel/supervisor/${registro.propiedad.id}${sufijoDetalleHistorial}`}
                          className="underline-offset-4 hover:text-[#163832] hover:underline"
                        >
                          {registro.propiedad.titulo}
                        </Link>
                      </h2>

                      <p className="text-xs text-[#57534e]">
                        Agente:{' '}
                        <strong className="text-[#1c1917]">
                          {registro.propiedad.agente.nombreCompleto}
                        </strong>{' '}
                        · {registro.propiedad.ciudad}, {registro.propiedad.zona} ·{' '}
                        <strong className="text-[#163832] tabular-nums">
                          {formatearPrecioUsd(registro.propiedad.precioUsd)}
                        </strong>{' '}
                        ({formatearPrecioBob(registro.propiedad.precioBob)})
                      </p>
                    </div>

                    <div className="text-right text-xs text-[#57534e]">
                      <p className="font-semibold text-[#1c1917]">
                        {registro.supervisor.nombreCompleto}
                      </p>
                      <time dateTime={registro.creadoEn}>
                        {formatearFechaPublicacion(registro.creadoEn)}
                      </time>
                    </div>
                  </div>

                  {registro.observaciones ? (
                    <p className="mt-3 rounded-xl border border-[#ece7de] bg-[#faf8f4] px-4 py-2.5 text-sm text-[#44403c]">
                      <strong className="text-xs font-semibold text-[#57534e] uppercase">
                        Observaciones:{' '}
                      </strong>
                      {registro.observaciones}
                    </p>
                  ) : null}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        href={`/panel/supervisor/${registro.propiedad.id}${sufijoDetalleHistorial}`}
                        aria-label={`Ver ficha completa: ${registro.propiedad.titulo}`}
                        className="font-semibold text-[#163832] underline-offset-4 hover:underline"
                      >
                        Ver ficha completa
                      </Link>
                      {registro.propiedad.estado === 'APROBADA' ? (
                        <Link
                          href={`/propiedades/${registro.propiedad.id}`}
                          aria-label={`Ver en portal público: ${registro.propiedad.titulo}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#9a4a1c] underline-offset-4 hover:underline"
                        >
                          <span>Ver en portal público</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      ) : null}
                    </div>

                    <BotonEliminarPropiedadSupervisor
                      propiedadId={registro.propiedad.id}
                      tituloPropiedad={registro.propiedad.titulo}
                      estadoPropiedad={registro.propiedad.estado}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <Paginacion
          paginacion={historial.paginacion}
          rutaBase="/panel/supervisor"
          parametrosActuales={{
            vista: 'historial',
            decision: filtros.decision,
          }}
        />
      </main>
    );
  }

  // Vista principal: Bandeja de pendientes EN_REVISION
  const pendientes = await obtenerPropiedadesPendientesRevision(filtros.pagina, filtros.limite);

  return (
    <main id="contenido-principal" tabIndex={-1} className="space-y-6 focus:outline-none">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#9a4a1c] uppercase">
            Control de calidad editorial
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1c1917]">
            Bandeja de propiedades en revisión
          </h1>
          <p className="mt-1 text-sm text-[#57534e]">
            Revisa cada propiedad enviada por los agentes para aprobar su publicación o devolverla
            con observaciones.
          </p>
        </div>

        <Link
          href="/panel/supervisor?vista=historial"
          className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-xl border border-[#78716c] bg-white px-4 py-2 text-sm font-semibold text-[#1c1917] transition hover:border-[#163832] hover:bg-[#f1ede4]"
        >
          <History className="h-4 w-4 text-[#163832]" aria-hidden="true" />
          <span>Ver historial ({resumen.aprobadasHistorial + resumen.devueltasHistorial})</span>
        </Link>
      </div>

      {aviso === 'eliminada' ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-[#86efac] bg-[#f0fdf4] px-4 py-3 text-sm font-medium text-[#166534]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>La propiedad y sus fotografías asociadas fueron eliminadas correctamente.</span>
        </div>
      ) : null}

      {/* Resumen de supervisión */}
      <section
        aria-label="Resumen de supervisión"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        <div className="rounded-2xl border border-[#93c5fd] bg-white px-5 py-4 shadow-xs">
          <p className="text-xs font-medium text-[#57534e]">Pendientes de dictamen</p>
          <p className="mt-1 font-serif text-2xl font-bold text-[#1d4ed8] tabular-nums">
            {resumen.pendientes}
          </p>
        </div>
        <div className="rounded-2xl border border-[#d6d3cd] bg-white px-5 py-4 shadow-xs">
          <p className="text-xs font-medium text-[#57534e]">Total aprobadas</p>
          <p className="mt-1 font-serif text-2xl font-bold text-[#166534] tabular-nums">
            {resumen.aprobadasHistorial}
          </p>
        </div>
        <div className="rounded-2xl border border-[#d6d3cd] bg-white px-5 py-4 shadow-xs">
          <p className="text-xs font-medium text-[#57534e]">Total devueltas</p>
          <p className="mt-1 font-serif text-2xl font-bold text-[#9a3412] tabular-nums">
            {resumen.devueltasHistorial}
          </p>
        </div>
      </section>

      {pendientes.elementos.length === 0 ? (
        <EstadoVacio
          titulo="Bandeja al día: sin propiedades pendientes"
          descripcion="No hay propiedades esperando revisión en este momento. Puedes consultar el historial de dictámenes ya emitidos."
          icono={<CheckCircle2 className="h-7 w-7 text-[#166534]" aria-hidden="true" />}
          accion={
            <Link
              href="/panel/supervisor?vista=historial"
              className="inline-flex min-h-[2.625rem] items-center gap-2 rounded-xl bg-[#163832] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#0f2924]"
            >
              <History className="h-4 w-4" aria-hidden="true" />
              <span>Consultar historial</span>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {pendientes.elementos.map((propiedad, indice) => {
            const fueReenviada = propiedad.revisiones.length > 0;
            return (
              <article
                key={propiedad.id}
                className={combinarClases(
                  'overflow-hidden rounded-2xl border border-[#d6d3cd] bg-white shadow-xs transition-colors hover:border-[#163832]/50',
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
                        {fueReenviada ? (
                          <span className="rounded-full border border-[#fdba74] bg-[#fff7ed] px-2.5 py-1 text-xs font-semibold text-[#9a3412]">
                            Reenviada tras correcciones ({propiedad.revisiones.length})
                          </span>
                        ) : null}
                      </div>

                      <h2 className="mt-3 font-serif text-xl font-semibold text-[#1c1917]">
                        {propiedad.titulo}
                      </h2>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-[#57534e]">
                        <span className="flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-[#9a4a1c]" aria-hidden="true" />
                          {propiedad.ciudad} · {propiedad.zona}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <User className="h-4 w-4 text-[#163832]" aria-hidden="true" />
                          Agente:{' '}
                          <strong className="text-[#1c1917]">
                            {propiedad.agente.nombreCompleto}
                          </strong>
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-4 w-4" aria-hidden="true" />
                          Actualizada: {formatearFechaPublicacion(propiedad.actualizadoEn)}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
                        <span className="font-bold text-[#163832] tabular-nums">
                          {formatearPrecioUsd(propiedad.precioUsd)}
                        </span>
                        <span className="font-semibold text-[#9a4a1c] tabular-nums">
                          {formatearPrecioBob(propiedad.precioBob)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#ece7de] pt-4">
                      <BotonEliminarPropiedadSupervisor
                        propiedadId={propiedad.id}
                        tituloPropiedad={propiedad.titulo}
                        estadoPropiedad={propiedad.estado}
                      />

                      <Link
                        href={`/panel/supervisor/${propiedad.id}`}
                        aria-label={`Revisar propiedad: ${propiedad.titulo}`}
                        className="inline-flex min-h-[2.625rem] items-center gap-2 rounded-xl bg-[#163832] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#0f2924]"
                      >
                        <span>Revisar propiedad</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Paginacion
        paginacion={pendientes.paginacion}
        rutaBase="/panel/supervisor"
        parametrosActuales={{}}
      />
    </main>
  );
}
