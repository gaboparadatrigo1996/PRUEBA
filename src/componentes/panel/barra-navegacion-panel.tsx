'use client';

import {
  Building2,
  ClipboardCheck,
  ExternalLink,
  History,
  LayoutList,
  PlusCircle,
  Tag,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

import { BotonCerrarSesion } from '@/componentes/autenticacion/boton-cerrar-sesion';
import { PestanasCapsula, type ElementoPestanaCapsula } from '@/componentes/ui/pestanas-capsula';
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

  const enlacesRol: ElementoPestanaCapsula[] = esAgente
    ? [
        {
          clave: 'agente-lista',
          href: '/panel/agente',
          etiqueta: 'Mis propiedades',
          activo:
            rutaActual === '/panel/agente' ||
            (rutaActual.startsWith('/panel/agente/') && rutaActual !== '/panel/agente/nueva'),
          icono: <LayoutList className="h-4 w-4 shrink-0" aria-hidden="true" />,
        },
        {
          clave: 'agente-nueva',
          href: '/panel/agente/nueva',
          etiqueta: 'Nueva propiedad',
          activo: rutaActual === '/panel/agente/nueva',
          icono: <PlusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />,
        },
      ]
    : [
        {
          clave: 'supervisor-pendientes',
          href: '/panel/supervisor',
          etiqueta: 'Pendientes de revisión',
          activo:
            (rutaActual === '/panel/supervisor' && vistaSupervisor !== 'historial') ||
            (rutaActual.startsWith('/panel/supervisor/') &&
              !rutaActual.startsWith('/panel/supervisor/categorias')),
          icono: <ClipboardCheck className="h-4 w-4 shrink-0" aria-hidden="true" />,
        },
        {
          clave: 'supervisor-historial',
          href: '/panel/supervisor?vista=historial',
          etiqueta: 'Historial revisado',
          activo: rutaActual === '/panel/supervisor' && vistaSupervisor === 'historial',
          icono: <History className="h-4 w-4 shrink-0" aria-hidden="true" />,
        },
        {
          clave: 'supervisor-categorias',
          href: '/panel/supervisor/categorias',
          etiqueta: 'Categorías',
          activo: rutaActual.startsWith('/panel/supervisor/categorias'),
          icono: <Tag className="h-4 w-4 shrink-0" aria-hidden="true" />,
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

        {/* Barra secundaria de navegación con cápsula deslizante suave */}
        <div className="flex items-center justify-between gap-3 border-t border-[#ece7de] py-2.5">
          <PestanasCapsula elementos={enlacesRol} etiquetaAccesible="Panel de gestión" />

          <Link
            href="/propiedades"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#d6d3cd] bg-[#f8f6f1] px-3 py-2 text-xs font-semibold text-[#57534e] transition hover:border-[#163832] hover:text-[#163832] md:hidden"
          >
            <span>Portal</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
