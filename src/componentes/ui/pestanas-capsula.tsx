'use client';

import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import { combinarClases } from '@/librerias/clases';

export interface ElementoPestanaCapsula {
  clave: string;
  href: string;
  etiqueta: string;
  activo: boolean;
  icono?: ReactNode;
  insignia?: string | number;
}

interface PropiedadesPestanasCapsula {
  elementos: ElementoPestanaCapsula[];
  etiquetaAccesible: string;
  className?: string;
}

/**
 * Navegación segmentada con cápsula deslizante suave acelerada en GPU (`transform`),
 * respetando `prefers-reduced-motion`, `aria-current="page"` y modo alto contraste.
 */
export function PestanasCapsula({
  elementos,
  etiquetaAccesible,
  className,
}: PropiedadesPestanasCapsula) {
  const contenedorRef = useRef<HTMLDivElement>(null);
  const enlacesRef = useRef<Record<string, HTMLAnchorElement | null>>({});
  const yaMedidoRef = useRef(false);

  const [indicador, setIndicador] = useState<{
    x: number;
    ancho: number;
    visible: boolean;
    animar: boolean;
  }>({
    x: 0,
    ancho: 0,
    visible: false,
    animar: false,
  });

  const claveActiva = elementos.find((el) => el.activo)?.clave ?? null;

  const recalcularIndicador = useCallback(
    (permitirAnimacion: boolean) => {
      if (!claveActiva) {
        setIndicador((prev) => ({ ...prev, visible: false }));
        return;
      }

      const enlaceActivo = enlacesRef.current[claveActiva];
      const contenedor = contenedorRef.current;
      if (!enlaceActivo || !contenedor) {
        return;
      }

      const rectContenedor = contenedor.getBoundingClientRect();
      const rectEnlace = enlaceActivo.getBoundingClientRect();
      const desplazamientoX = rectEnlace.left - rectContenedor.left + contenedor.scrollLeft;

      setIndicador({
        x: desplazamientoX,
        ancho: rectEnlace.width,
        visible: true,
        animar: permitirAnimacion && yaMedidoRef.current,
      });

      yaMedidoRef.current = true;
    },
    [claveActiva]
  );

  useLayoutEffect(() => {
    recalcularIndicador(true);
  }, [recalcularIndicador, elementos]);

  useEffect(() => {
    const contenedor = contenedorRef.current;
    if (!contenedor || typeof ResizeObserver === 'undefined') {
      return;
    }

    const observador = new ResizeObserver(() => {
      recalcularIndicador(false);
    });
    observador.observe(contenedor);

    return () => {
      observador.disconnect();
    };
  }, [recalcularIndicador]);

  return (
    <nav aria-label={etiquetaAccesible} className={combinarClases('overflow-x-auto', className)}>
      <div
        ref={contenedorRef}
        className="relative inline-flex min-w-max items-center gap-0.5 rounded-full border border-[#ddd7cb] bg-[#f1ede4] p-1 shadow-[inset_0_1px_2px_rgba(28,25,23,0.05)]"
      >
        {/* Cápsula deslizante de fondo */}
        <span
          aria-hidden="true"
          style={{
            width: indicador.visible ? `${indicador.ancho}px` : 0,
            transform: `translate3d(${indicador.x}px, 0, 0)`,
            opacity: indicador.visible ? 1 : 0,
          }}
          className={combinarClases(
            'capsula-deslizante pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-[#163832] shadow-sm',
            indicador.animar ? 'capsula-deslizante-activa' : ''
          )}
        />

        {elementos.map((item) => (
          <Link
            key={item.clave}
            ref={(nodo) => {
              enlacesRef.current[item.clave] = nodo;
            }}
            href={item.href}
            aria-current={item.activo ? 'page' : undefined}
            className={combinarClases(
              'relative z-10 inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors duration-200 sm:px-4 sm:text-sm',
              item.activo ? 'text-white' : 'text-[#44403c] hover:text-[#163832]'
            )}
          >
            {item.icono}
            <span>{item.etiqueta}</span>
            {item.insignia !== undefined ? (
              <span
                className={combinarClases(
                  'rounded-full px-2 py-0.5 text-[11px] leading-none tabular-nums transition-colors duration-200',
                  item.activo ? 'bg-white/20 text-white' : 'bg-white/80 text-[#57534e]'
                )}
              >
                {item.insignia}
              </span>
            ) : null}
          </Link>
        ))}
      </div>
    </nav>
  );
}
