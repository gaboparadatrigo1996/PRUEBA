import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';

import { combinarClases } from '@/librerias/clases';
import type { MetadatosPaginacion } from '@/tipos/dominio';

interface PropiedadesPaginacion {
  paginacion: MetadatosPaginacion;
  rutaBase: string;
  parametrosActuales: Record<string, string | undefined>;
}

function construirHrefPagina(
  rutaBase: string,
  parametrosActuales: Record<string, string | undefined>,
  paginaDestino: number
): string {
  const consulta = new URLSearchParams();
  for (const [clave, valor] of Object.entries(parametrosActuales)) {
    if (valor && clave !== 'pagina') {
      consulta.set(clave, valor);
    }
  }
  if (paginaDestino > 1) {
    consulta.set('pagina', String(paginaDestino));
  }
  const cadena = consulta.toString();
  return cadena ? `${rutaBase}?${cadena}` : rutaBase;
}

export function Paginacion({ paginacion, rutaBase, parametrosActuales }: PropiedadesPaginacion) {
  if (paginacion.totalPaginas <= 1) {
    return null;
  }

  const paginas = Array.from({ length: paginacion.totalPaginas }, (_, indice) => indice + 1);
  const tieneAnterior = paginacion.pagina > 1;
  const tieneSiguiente = paginacion.pagina < paginacion.totalPaginas;

  return (
    <nav
      aria-label="Paginación de resultados"
      className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#d6d3cd] pt-6"
    >
      <p className="text-sm text-[#57534e]">
        Página <strong className="font-semibold text-[#1c1917]">{paginacion.pagina}</strong> de{' '}
        <strong className="font-semibold text-[#1c1917]">{paginacion.totalPaginas}</strong> ·{' '}
        <span className="tabular-nums">{paginacion.total}</span> resultado(s)
      </p>

      <div className="flex items-center gap-1.5">
        {tieneAnterior ? (
          <Link
            href={construirHrefPagina(rutaBase, parametrosActuales, paginacion.pagina - 1)}
            className="inline-flex min-h-[2.5rem] items-center gap-1 rounded-xl border border-[#78716c] bg-white px-3.5 py-2 text-sm font-semibold text-[#1c1917] transition hover:border-[#163832] hover:bg-[#f1ede4]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Anterior</span>
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex min-h-[2.5rem] cursor-not-allowed items-center gap-1 rounded-xl border border-[#d6d3cd] bg-[#f5f3ee] px-3.5 py-2 text-sm font-medium text-[#78716c]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Anterior</span>
          </span>
        )}

        <ul className="hidden items-center gap-1 sm:flex">
          {paginas.map((numero) => {
            const esActual = numero === paginacion.pagina;
            return (
              <li key={numero}>
                <Link
                  href={construirHrefPagina(rutaBase, parametrosActuales, numero)}
                  aria-current={esActual ? 'page' : undefined}
                  className={combinarClases(
                    'inline-flex min-h-[2.5rem] min-w-[2.5rem] items-center justify-center rounded-xl px-3 text-sm font-semibold tabular-nums transition',
                    esActual
                      ? 'bg-[#163832] text-white'
                      : 'border border-[#d6d3cd] bg-white text-[#1c1917] hover:border-[#163832] hover:bg-[#f1ede4]'
                  )}
                >
                  {numero}
                </Link>
              </li>
            );
          })}
        </ul>

        {tieneSiguiente ? (
          <Link
            href={construirHrefPagina(rutaBase, parametrosActuales, paginacion.pagina + 1)}
            className="inline-flex min-h-[2.5rem] items-center gap-1 rounded-xl border border-[#78716c] bg-white px-3.5 py-2 text-sm font-semibold text-[#1c1917] transition hover:border-[#163832] hover:bg-[#f1ede4]"
          >
            <span>Siguiente</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex min-h-[2.5rem] cursor-not-allowed items-center gap-1 rounded-xl border border-[#d6d3cd] bg-[#f5f3ee] px-3.5 py-2 text-sm font-medium text-[#78716c]"
          >
            <span>Siguiente</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  );
}
