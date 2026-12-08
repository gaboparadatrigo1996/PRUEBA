'use client';

import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import { combinarClases } from '@/librerias/clases';

export interface ElementoPestanaCapsula {
  clave: string;
  href: string;
  etiqueta: string;
  /** Etiqueta compacta opcional para botones en pantallas móviles pequeñas */
  etiquetaCorta?: string;
  activo: boolean;
  icono?: ReactNode;
  insignia?: string | number;
}

interface PropiedadesPestanasCapsula {
  elementos: ElementoPestanaCapsula[];
  etiquetaAccesible: string;
  className?: string;
  /** Cuando es true, la cápsula en escritorio flota como tarjeta semitransparente al desplazarse */
  flotanteAlDeslizar?: boolean;
  /** Nivel vertical cuando flota para evitar superposición entre barra principal y filtros */
  nivelFlotante?: 'primario' | 'secundario';
  /** Clases aplicadas al contenedor sticky exterior (útil para centrar max-w-7xl al nivel del layout) */
  claseContenedorFlotante?: string;
  /** Contenido opcional a la derecha en escritorio */
  accionDerecha?: ReactNode;
}

/**
 * Navegación segmentada responsiva:
 * - Escritorio (`sm+`): cápsula deslizante acelerada en GPU (`translate3d`) con modo flotante
 *   semitransparente sin reflujos de diseño (`transform` + `opacity` sobre capas aisladas).
 * - Móvil (`< sm`): botones seleccionables táctiles con diseño limpio acorde al sistema editorial.
 */
export function PestanasCapsula({
  elementos,
  etiquetaAccesible,
  className,
  flotanteAlDeslizar = false,
  nivelFlotante = 'primario',
  claseContenedorFlotante,
  accionDerecha,
}: PropiedadesPestanasCapsula) {
  const centinelaRef = useRef<HTMLDivElement>(null);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const enlacesRef = useRef<Record<string, HTMLAnchorElement | null>>({});
  const yaMedidoRef = useRef(false);

  const [estaFlotando, setEstaFlotando] = useState(false);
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
        setIndicador((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        return;
      }

      const enlaceActivo = enlacesRef.current[claveActiva];
      const contenedor = contenedorRef.current;
      if (!enlaceActivo || !contenedor) {
        return;
      }

      // Evita cálculos innecesarios cuando la vista de escritorio está oculta en móvil
      const rectContenedor = contenedor.getBoundingClientRect();
      if (rectContenedor.width === 0) {
        return;
      }

      // Usa offsetLeft / offsetWidth para no verse afectado por `transform: scale(...)` del padre
      const desplazamientoX = enlaceActivo.offsetLeft;
      const ancho = enlaceActivo.offsetWidth;
      const animar = permitirAnimacion && yaMedidoRef.current;

      yaMedidoRef.current = true;

      setIndicador((prev) => {
        if (
          prev.visible &&
          Math.abs(prev.x - desplazamientoX) < 0.5 &&
          Math.abs(prev.ancho - ancho) < 0.5 &&
          prev.animar === animar
        ) {
          return prev;
        }
        return {
          x: desplazamientoX,
          ancho,
          visible: true,
          animar,
        };
      });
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

    let rafId = 0;
    const observador = new ResizeObserver(() => {
      if (rafId) {
        return;
      }
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        recalcularIndicador(false);
      });
    });
    observador.observe(contenedor);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      observador.disconnect();
    };
  }, [recalcularIndicador]);

  useEffect(() => {
    if (!flotanteAlDeslizar) {
      setEstaFlotando(false);
      return;
    }

    const centinela = centinelaRef.current;
    if (!centinela || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const margenTop = nivelFlotante === 'primario' ? 14 : 78;
    const observador = new IntersectionObserver(
      (entradas) => {
        const entrada = entradas[0];
        if (!entrada) {
          return;
        }
        const siguiente =
          !entrada.isIntersecting && entrada.boundingClientRect.top < margenTop + 12;
        setEstaFlotando((prev) => (prev === siguiente ? prev : siguiente));
      },
      {
        rootMargin: `-${margenTop}px 0px 0px 0px`,
        threshold: [0, 1],
      }
    );

    observador.observe(centinela);
    return () => {
      observador.disconnect();
    };
  }, [flotanteAlDeslizar, nivelFlotante]);

  const esPrimario = nivelFlotante === 'primario';

  const vistaMovilBotones = (
    <nav
      aria-label={etiquetaAccesible}
      className={combinarClases(
        'sm:hidden',
        esPrimario ? 'grid grid-cols-2 gap-2' : 'flex flex-wrap gap-2',
        className
      )}
    >
      {elementos.map((item) => (
        <Link
          key={`movil-${item.clave}`}
          href={item.href}
          aria-current={item.activo ? 'page' : undefined}
          className={combinarClases(
            'inline-flex items-center justify-center gap-2 rounded-xl border font-semibold transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98]',
            esPrimario
              ? 'min-h-[2.75rem] px-3 py-2 text-xs'
              : 'min-h-[2.35rem] px-3 py-1.5 text-xs',
            item.activo
              ? 'border-[#163832] bg-[#163832] text-white shadow-xs'
              : 'border-[#d6d3cd] bg-white/95 text-[#292524] shadow-[0_1px_2px_rgba(28,25,23,0.04)] hover:border-[#163832]/60 hover:text-[#163832]'
          )}
        >
          {item.icono}
          <span className="truncate">{item.etiquetaCorta ?? item.etiqueta}</span>
          {item.insignia !== undefined ? (
            <span
              className={combinarClases(
                'rounded-full px-1.5 py-0.5 text-[11px] leading-none tabular-nums',
                item.activo ? 'bg-white/20 text-white' : 'bg-[#f1ede4] text-[#57534e]'
              )}
            >
              {item.insignia}
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );

  const vistaEscritorioCapsula = (
    <div className="hidden items-center justify-between gap-3 sm:flex">
      <nav
        aria-label={etiquetaAccesible}
        className={combinarClases(
          'relative max-w-full origin-left rounded-full p-1 transition-transform duration-200 ease-out',
          flotanteAlDeslizar && estaFlotando ? 'scale-[0.965]' : 'scale-100',
          className
        )}
      >
        {/* Capa flotante semitransparente aislada para transicionar solo `opacity` sin reflujos */}
        {flotanteAlDeslizar ? (
          <span
            aria-hidden="true"
            className={combinarClases(
              'pointer-events-none absolute inset-0 rounded-full border border-[#d6d3cd]/85 bg-white/82 shadow-[0_14px_34px_-12px_rgba(22,56,50,0.24)] ring-1 ring-white/75 backdrop-blur-[10px] transition-opacity duration-200 ease-out',
              estaFlotando ? 'opacity-100' : 'opacity-0'
            )}
          />
        ) : null}

        <div
          ref={contenedorRef}
          className={combinarClases(
            'relative inline-flex min-w-max items-center gap-0.5 rounded-full border p-1 transition-colors duration-200',
            flotanteAlDeslizar && estaFlotando
              ? 'border-transparent bg-[#f1ede4]/65'
              : 'border-[#ddd7cb] bg-[#f1ede4] shadow-[inset_0_1px_2px_rgba(28,25,23,0.05)]'
          )}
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
                'relative z-10 inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-150',
                item.activo ? 'text-white' : 'text-[#44403c] hover:text-[#163832]'
              )}
            >
              {item.icono}
              <span>{item.etiqueta}</span>
              {item.insignia !== undefined ? (
                <span
                  className={combinarClases(
                    'rounded-full px-2 py-0.5 text-[11px] leading-none tabular-nums transition-colors duration-150',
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

      {accionDerecha}
    </div>
  );

  if (!flotanteAlDeslizar) {
    return (
      <>
        {vistaMovilBotones}
        {vistaEscritorioCapsula}
      </>
    );
  }

  return (
    <>
      <div ref={centinelaRef} aria-hidden="true" className="pointer-events-none h-px w-full" />
      <div
        className={combinarClases(
          'barra-flotante-gpu sm:sticky',
          esPrimario ? 'sm:top-3 sm:z-30' : 'sm:top-[4.85rem] sm:z-20',
          claseContenedorFlotante
        )}
      >
        {vistaMovilBotones}
        {vistaEscritorioCapsula}
      </div>
    </>
  );
}
