'use client';

import {
  ClipboardCheck,
  Code2,
  ExternalLink,
  History,
  LayoutList,
  PlusCircle,
  Tag,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

import { BotonCerrarSesion } from '@/componentes/autenticacion/boton-cerrar-sesion';
import { LogoMarca } from '@/componentes/compartidos/logo-marca';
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
  const esDetallePropiedadSupervisor =
    rutaActual.startsWith('/panel/supervisor/') &&
    !rutaActual.startsWith('/panel/supervisor/categorias') &&
    !rutaActual.startsWith('/panel/supervisor/usuarios');
  const enSeccionRevisionSupervisor =
    rutaActual === '/panel/supervisor' || esDetallePropiedadSupervisor;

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
          etiquetaCorta: 'Pendientes',
          activo: enSeccionRevisionSupervisor && vistaSupervisor !== 'historial',
          icono: <ClipboardCheck className="h-4 w-4 shrink-0" aria-hidden="true" />,
        },
        {
          clave: 'supervisor-historial',
          href: '/panel/supervisor?vista=historial',
          etiqueta: 'Historial revisado',
          etiquetaCorta: 'Historial',
          activo: enSeccionRevisionSupervisor && vistaSupervisor === 'historial',
          icono: <History className="h-4 w-4 shrink-0" aria-hidden="true" />,
        },
        {
          clave: 'supervisor-categorias',
          href: '/panel/supervisor/categorias',
          etiqueta: 'Categorías',
          activo: rutaActual.startsWith('/panel/supervisor/categorias'),
          icono: <Tag className="h-4 w-4 shrink-0" aria-hidden="true" />,
        },
        {
          clave: 'supervisor-usuarios',
          href: '/panel/supervisor/usuarios',
          etiqueta: 'Equipo',
          activo: rutaActual.startsWith('/panel/supervisor/usuarios'),
          icono: <Users className="h-4 w-4 shrink-0" aria-hidden="true" />,
        },
      ];

  return (
    <>
      <header className="border-b border-[#d6d3cd] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={rutaInicioRol}
              aria-label={`InmoAndes — ${esAgente ? 'Panel de Agente' : 'Panel de Supervisor'}`}
              className="inline-flex min-w-0 items-center gap-2.5 sm:gap-3"
            >
              <LogoMarca prioritaria className="h-9 sm:h-10" />
              <span className="hidden h-7 w-px bg-[#d6d3cd] sm:block" aria-hidden="true" />
              <span className="truncate rounded-full border border-[#f3d4be] bg-[#fef3eb] px-2.5 py-0.5 text-[11px] font-semibold text-[#9a4a1c] sm:text-xs">
                {esAgente ? 'Panel de Agente' : 'Panel de Supervisor'}
              </span>
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {!esAgente ? (
              <Link
                href="/api-docs"
                className="hidden items-center gap-1.5 rounded-xl border border-[#d6d3cd] bg-[#f8f6f1] px-3 py-2 text-xs font-semibold text-[#44403c] transition-colors hover:border-[#163832] hover:text-[#163832] md:inline-flex"
              >
                <Code2 className="h-3.5 w-3.5 text-[#163832]" aria-hidden="true" />
                <span>API Swagger</span>
              </Link>
            ) : null}

            <Link
              href="/propiedades"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6d3cd] bg-[#f8f6f1] px-2.5 py-1.5 text-xs font-semibold text-[#44403c] transition-colors hover:border-[#163832] hover:text-[#163832] sm:px-3 sm:py-2"
            >
              <span className="sm:hidden">Portal</span>
              <span className="hidden sm:inline">Ver portal público</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <div className="hidden text-right lg:block">
              <p className="text-sm leading-tight font-semibold text-[#1c1917]">
                {sesion.nombreCompleto}
              </p>
              <p className="text-xs text-[#57534e]">{sesion.correo}</p>
            </div>

            <BotonCerrarSesion className="px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm" />
          </div>
        </div>
      </header>

      {/* Barra de pestañas: botones táctiles en móvil, cápsula deslizante flotante en escritorio */}
      <div aria-hidden="true" className="h-3.5" />
      <PestanasCapsula
        elementos={enlacesRol}
        etiquetaAccesible="Panel de gestión"
        flotanteAlDeslizar
        nivelFlotante="primario"
        claseContenedorFlotante="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8"
      />
    </>
  );
}
