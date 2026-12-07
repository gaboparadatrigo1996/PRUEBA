'use client';

import {
  Building2,
  ClipboardCheck,
  ExternalLink,
  History,
  LayoutList,
  PlusCircle,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

import { BotonCerrarSesion } from '@/componentes/autenticacion/boton-cerrar-sesion';
import { combinarClases } from '@/librerias/clases';
import type { UsuarioSesion } from '@/librerias/sesion';

interface PropiedadesBarraNavegacionPanel {
  sesion: UsuarioSesion;
}

export function BarraNavegacionPanel({ sesion }: PropiedadesBarraNavegacionPanel) {
  const rutaActual = usePathname();
  const parametros = useSearchParams();
  const vistaSupervisor = parametros.get('vista');

  const esAgente = sesion.rol === 'AGENTE';
  const rutaInicioRol = esAgente ? '/panel/agente' : '/panel/supervisor';

  const enlacesRol = esAgente
    ? [
        {
          href: '/panel/agente',
          etiqueta: 'Mis propiedades',
          activo: rutaActual === '/panel/agente',
          Icono: LayoutList,
        },
        {
          href: '/panel/agente/nueva',
          etiqueta: 'Nueva propiedad',
          activo: rutaActual === '/panel/agente/nueva',
          Icono: PlusCircle,
        },
      ]
    : [
        {
          href: '/panel/supervisor',
          etiqueta: 'Pendientes de revisión',
          activo:
            (rutaActual === '/panel/supervisor' && vistaSupervisor !== 'historial') ||
            rutaActual.startsWith('/panel/supervisor/'),
          Icono: ClipboardCheck,
        },
        {
          href: '/panel/supervisor?vista=historial',
          etiqueta: 'Historial revisado',
          activo: rutaActual === '/panel/supervisor' && vistaSupervisor === 'historial',
          Icono: History,
        },
      ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#d6d3cd] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link href={rutaInicioRol} className="inline-flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#163832] text-white">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-serif text-lg leading-tight font-semibold text-[#1c1917]">
                  InmoAndes
                </span>
                <span className="block truncate text-xs font-semibold text-[#9a4a1c]">
                  {esAgente ? 'Panel de Agente' : 'Panel de Supervisor'}
                </span>
              </span>
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-4">
            <Link
              href="/propiedades"
              className="hidden items-center gap-1.5 rounded-xl border border-[#d6d3cd] bg-[#f8f6f1] px-3 py-2 text-xs font-semibold text-[#44403c] transition hover:border-[#163832] hover:text-[#163832] md:inline-flex"
            >
              <span>Ver portal público</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <div className="hidden text-right sm:block">
              <p className="text-sm leading-tight font-semibold text-[#1c1917]">
                {sesion.nombreCompleto}
              </p>
              <p className="text-xs text-[#57534e]">{sesion.correo}</p>
            </div>

            <BotonCerrarSesion className="px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm" />
          </div>
        </div>

        {/* Barra secundaria de navegación del rol en una sola fila desplazable en móvil */}
        <nav
          aria-label="Navegación del panel"
          className="-mb-px flex items-center gap-2 overflow-x-auto border-t border-[#ece7de] pt-2"
        >
          {enlacesRol.map(({ href, etiqueta, activo, Icono }) => (
            <Link
              key={href}
              href={href}
              aria-current={activo ? 'page' : undefined}
              className={combinarClases(
                'relative inline-flex shrink-0 items-center gap-2 px-3 py-2.5 text-sm font-semibold transition',
                activo
                  ? 'border-b-2 border-[#163832] text-[#163832]'
                  : 'border-b-2 border-transparent text-[#57534e] hover:text-[#1c1917]'
              )}
            >
              <Icono className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{etiqueta}</span>
            </Link>
          ))}

          <Link
            href="/propiedades"
            className="ml-auto inline-flex shrink-0 items-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#57534e] transition hover:text-[#163832] md:hidden"
          >
            <span>Portal público</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </nav>
      </div>
    </header>
  );
}
