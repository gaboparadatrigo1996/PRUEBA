import { LayoutDashboard, Lock, TrendingUp } from 'lucide-react';
import Link from 'next/link';

import { LogoMarca } from '@/componentes/compartidos/logo-marca';
import type { UsuarioSesion } from '@/librerias/sesion';
import { obtenerRutaPanelPorRol } from '@/librerias/sesion';

interface PropiedadesCabeceraPublica {
  sesion: UsuarioSesion | null;
  tipoCambioVigente?: number | null;
}

/**
 * Cabecera editorial compartida del portal público con acceso visible a "Ingresar"
 * (o acceso directo al panel correspondiente si el usuario ya inició sesión).
 */
export function CabeceraPublica({ sesion, tipoCambioVigente }: PropiedadesCabeceraPublica) {
  const rutaPanel = sesion ? obtenerRutaPanelPorRol(sesion.rol) : '/ingresar';

  return (
    <header className="barra-flotante-gpu sticky top-0 z-30 border-b border-[#d6d3cd] bg-[#f8f6f1]/92 backdrop-blur-[8px]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-5">
          <Link
            href="/propiedades"
            aria-label="InmoAndes — Ir al catálogo público"
            className="group inline-flex min-w-0 items-center gap-3"
          >
            <LogoMarca
              prioritaria
              className="h-9 transition-transform duration-200 group-hover:scale-[1.02] sm:h-11"
            />
            <span className="hidden h-7 w-px bg-[#d6d3cd] sm:block" aria-hidden="true" />
            <span className="hidden text-xs font-medium text-[#57534e] sm:block">
              Propiedades verificadas · Bolivia
            </span>
          </Link>

          <nav aria-label="Principal" className="hidden items-center gap-1 lg:flex">
            <Link
              href="/propiedades"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-[#163832] transition hover:bg-[#ebe6dc]"
            >
              Catálogo público
            </Link>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          {typeof tipoCambioVigente === 'number' ? (
            <div
              title="Tipo de cambio oficial del Banco Central de Bolivia resuelto en servidor"
              className="hidden items-center gap-1.5 rounded-full border border-[#d6d3cd] bg-white px-3 py-1.5 text-xs font-medium text-[#44403c] md:inline-flex"
            >
              <TrendingUp className="h-3.5 w-3.5 text-[#9a4a1c]" aria-hidden="true" />
              <span>TC oficial BCB:</span>
              <strong className="font-semibold text-[#163832] tabular-nums">
                Bs {tipoCambioVigente.toFixed(2)}
              </strong>
            </div>
          ) : null}

          <Link
            href={rutaPanel}
            className="inline-flex min-h-[2.5rem] items-center justify-center gap-2 rounded-xl bg-[#163832] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#0f2924] sm:px-4"
          >
            {sesion ? (
              <>
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span>Mi panel</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>Ingresar</span>
              </>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
