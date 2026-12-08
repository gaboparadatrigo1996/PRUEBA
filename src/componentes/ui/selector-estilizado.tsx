'use client';

import { Check, ChevronDown } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

import { combinarClases } from '@/librerias/clases';

export interface OpcionSelectorEstilizado {
  valor: string;
  etiqueta: string;
  descripcion?: string;
}

interface PropiedadesSelectorEstilizado {
  id: string;
  name?: string;
  valor: string;
  alCambiar: (nuevoValor: string) => void;
  alSalirFoco?: () => void;
  opciones: OpcionSelectorEstilizado[];
  placeholder?: string;
  iconoIzquierdo?: ReactNode;
  invalido?: boolean;
  requerido?: boolean;
  deshabilitado?: boolean;
  ariaDescribedBy?: string;
  etiquetaAccesible?: string;
  claseDisparador?: string;
}

interface GeometriaMenu {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
  haciaArriba: boolean;
}

/**
 * Desplegable de selección accesible y consistente en todos los navegadores,
 * con panel flotante redondeado semitransparente (efecto vidrio esmerilado),
 * posicionamiento consciente del viewport y navegación completa por teclado.
 */
export function SelectorEstilizado({
  id,
  name,
  valor,
  alCambiar,
  alSalirFoco,
  opciones,
  placeholder = 'Selecciona una opción',
  iconoIzquierdo,
  invalido = false,
  requerido = false,
  deshabilitado = false,
  ariaDescribedBy,
  etiquetaAccesible,
  claseDisparador,
}: PropiedadesSelectorEstilizado) {
  const idBase = useId();
  const idLista = `${idBase}-lista`;

  const disparadorRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const opcionesRef = useRef<Array<HTMLButtonElement | null>>([]);
  const busquedaTecladoRef = useRef<{ texto: string; marca: number }>({ texto: '', marca: 0 });

  const [abierto, setAbierto] = useState(false);
  const [montado, setMontado] = useState(false);
  const [geometria, setGeometria] = useState<GeometriaMenu | null>(null);

  const indiceSeleccionado = useMemo(
    () => opciones.findIndex((op) => op.valor === valor),
    [opciones, valor]
  );

  const [indiceActivo, setIndiceActivo] = useState<number>(() =>
    indiceSeleccionado >= 0 ? indiceSeleccionado : 0
  );

  useEffect(() => {
    setMontado(true);
  }, []);

  const opcionSeleccionada = indiceSeleccionado >= 0 ? opciones[indiceSeleccionado] : null;

  const actualizarPosicion = useCallback(() => {
    const disparador = disparadorRef.current;
    if (!disparador) {
      return;
    }

    const rect = disparador.getBoundingClientRect();
    const margenViewport = 12;
    const separacion = 6;
    const espacioAbajo = window.innerHeight - rect.bottom - margenViewport - separacion;
    const espacioArriba = rect.top - margenViewport - separacion;

    const alturaIdeal = Math.min(288, Math.max(120, opciones.length * 46 + 16));
    const haciaArriba = espacioAbajo < Math.min(210, alturaIdeal) && espacioArriba > espacioAbajo;
    const maxHeight = Math.max(140, Math.min(300, haciaArriba ? espacioArriba : espacioAbajo));

    const anchoMenu = Math.min(rect.width, window.innerWidth - margenViewport * 2);
    const leftAjustado = Math.max(
      margenViewport,
      Math.min(rect.left, window.innerWidth - anchoMenu - margenViewport)
    );

    setGeometria({
      top: haciaArriba ? undefined : rect.bottom + separacion,
      bottom: haciaArriba ? window.innerHeight - (rect.top - separacion) : undefined,
      left: leftAjustado,
      width: anchoMenu,
      maxHeight,
      haciaArriba,
    });
  }, [opciones.length]);

  useLayoutEffect(() => {
    if (!abierto) {
      return;
    }
    actualizarPosicion();
  }, [abierto, actualizarPosicion]);

  useEffect(() => {
    if (!abierto) {
      return;
    }

    let rafId = 0;
    const programarActualizacion = () => {
      if (rafId) {
        return;
      }
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        actualizarPosicion();
      });
    };

    const manejarClickExterior = (evento: PointerEvent) => {
      const objetivo = evento.target as Node | null;
      if (!objetivo) {
        return;
      }
      if (disparadorRef.current?.contains(objetivo) || menuRef.current?.contains(objetivo)) {
        return;
      }
      setAbierto(false);
      alSalirFoco?.();
    };

    const manejarTeclaGlobal = (evento: globalThis.KeyboardEvent) => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        setAbierto(false);
        disparadorRef.current?.focus();
      }
    };

    window.addEventListener('resize', programarActualizacion, { passive: true });
    window.addEventListener('scroll', programarActualizacion, { passive: true, capture: true });
    document.addEventListener('pointerdown', manejarClickExterior, true);
    document.addEventListener('keydown', manejarTeclaGlobal);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('resize', programarActualizacion);
      window.removeEventListener('scroll', programarActualizacion, true);
      document.removeEventListener('pointerdown', manejarClickExterior, true);
      document.removeEventListener('keydown', manejarTeclaGlobal);
    };
  }, [abierto, actualizarPosicion, alSalirFoco]);

  useEffect(() => {
    if (!abierto) {
      return;
    }
    const nodoOpcion = opcionesRef.current[indiceActivo];
    if (nodoOpcion) {
      nodoOpcion.scrollIntoView({ block: 'nearest' });
    }
  }, [abierto, indiceActivo]);

  function abrirMenu(indiceInicial?: number): void {
    if (deshabilitado || opciones.length === 0) {
      return;
    }
    const indice =
      typeof indiceInicial === 'number'
        ? Math.max(0, Math.min(opciones.length - 1, indiceInicial))
        : indiceSeleccionado >= 0
          ? indiceSeleccionado
          : 0;
    setIndiceActivo(indice);
    actualizarPosicion();
    setAbierto(true);
  }

  function seleccionarOpcion(opcion: OpcionSelectorEstilizado): void {
    alCambiar(opcion.valor);
    setAbierto(false);
    disparadorRef.current?.focus();
  }

  function buscarPorLetra(caracter: string): void {
    const ahora = Date.now();
    const previa = busquedaTecladoRef.current;
    const texto = ahora - previa.marca < 650 ? `${previa.texto}${caracter}` : caracter;
    busquedaTecladoRef.current = { texto: texto.toLowerCase(), marca: ahora };

    const coincidencia = opciones.findIndex((op) =>
      op.etiqueta.toLowerCase().startsWith(busquedaTecladoRef.current.texto)
    );
    const opcionEncontrada = coincidencia >= 0 ? opciones[coincidencia] : undefined;
    if (opcionEncontrada) {
      setIndiceActivo(coincidencia);
      if (!abierto) {
        alCambiar(opcionEncontrada.valor);
      }
    }
  }

  function manejarTeclado(evento: KeyboardEvent<HTMLButtonElement>): void {
    if (deshabilitado) {
      return;
    }

    switch (evento.key) {
      case 'ArrowDown': {
        evento.preventDefault();
        if (!abierto) {
          abrirMenu(indiceSeleccionado >= 0 ? indiceSeleccionado : 0);
        } else {
          setIndiceActivo((prev) => (prev + 1) % opciones.length);
        }
        break;
      }
      case 'ArrowUp': {
        evento.preventDefault();
        if (!abierto) {
          abrirMenu(indiceSeleccionado >= 0 ? indiceSeleccionado : opciones.length - 1);
        } else {
          setIndiceActivo((prev) => (prev - 1 + opciones.length) % opciones.length);
        }
        break;
      }
      case 'Home': {
        if (abierto) {
          evento.preventDefault();
          setIndiceActivo(0);
        }
        break;
      }
      case 'End': {
        if (abierto) {
          evento.preventDefault();
          setIndiceActivo(opciones.length - 1);
        }
        break;
      }
      case 'Enter':
      case ' ': {
        evento.preventDefault();
        if (!abierto) {
          abrirMenu();
        } else if (opciones[indiceActivo]) {
          seleccionarOpcion(opciones[indiceActivo]);
        }
        break;
      }
      case 'Tab': {
        if (abierto) {
          setAbierto(false);
          alSalirFoco?.();
        }
        break;
      }
      default: {
        if (evento.key.length === 1 && !evento.ctrlKey && !evento.metaKey && !evento.altKey) {
          buscarPorLetra(evento.key);
        }
      }
    }
  }

  const idOpcionActiva =
    abierto && opciones[indiceActivo] ? `${idBase}-op-${indiceActivo}` : undefined;

  return (
    <div className="relative">
      {name ? <input type="hidden" name={name} value={valor} /> : null}

      <button
        ref={disparadorRef}
        id={id}
        type="button"
        role="combobox"
        disabled={deshabilitado}
        aria-expanded={abierto}
        aria-haspopup="listbox"
        aria-controls={idLista}
        aria-activedescendant={idOpcionActiva}
        aria-invalid={invalido ? 'true' : undefined}
        aria-required={requerido ? 'true' : undefined}
        aria-describedby={ariaDescribedBy}
        aria-label={etiquetaAccesible}
        onClick={() => {
          if (abierto) {
            setAbierto(false);
            alSalirFoco?.();
          } else {
            abrirMenu();
          }
        }}
        onBlur={(evento) => {
          const destino = evento.relatedTarget as Node | null;
          if (destino && menuRef.current?.contains(destino)) {
            return;
          }
          if (!abierto) {
            alSalirFoco?.();
          }
        }}
        onKeyDown={manejarTeclado}
        className={combinarClases(
          'flex min-h-[2.65rem] w-full cursor-pointer items-center justify-between gap-2 rounded-xl border bg-white/95 py-2 pr-3 text-left text-sm transition-[border-color,background-color,box-shadow] duration-150 disabled:cursor-not-allowed disabled:opacity-60',
          iconoIzquierdo ? 'pl-10' : 'pl-3.5',
          invalido
            ? 'border-[#b91c1c] bg-[#fef2f2]/45 text-[#1c1917]'
            : abierto
              ? 'border-[#163832] bg-white text-[#1c1917] ring-2 ring-[#163832]/15'
              : 'border-[#78716c]/80 text-[#1c1917] hover:border-[#163832]',
          claseDisparador
        )}
      >
        {iconoIzquierdo ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#57534e]"
          >
            {iconoIzquierdo}
          </span>
        ) : null}

        <span
          className={combinarClases(
            'block truncate',
            opcionSeleccionada ? 'font-medium text-[#1c1917]' : 'text-[#78716c]'
          )}
        >
          {opcionSeleccionada ? opcionSeleccionada.etiqueta : placeholder}
        </span>

        <ChevronDown
          aria-hidden="true"
          className={combinarClases(
            'h-4 w-4 shrink-0 text-[#57534e] transition-transform duration-200 ease-out',
            abierto ? 'rotate-180 text-[#163832]' : ''
          )}
        />
      </button>

      {montado && abierto && geometria
        ? createPortal(
            <div
              ref={menuRef}
              id={idLista}
              role="listbox"
              aria-label={etiquetaAccesible ?? placeholder}
              data-direccion={geometria.haciaArriba ? 'arriba' : 'abajo'}
              style={{
                position: 'fixed',
                top: geometria.top,
                bottom: geometria.bottom,
                left: geometria.left,
                width: geometria.width,
                maxHeight: geometria.maxHeight,
              }}
              className="selector-panel-flotante z-[70] overflow-y-auto overscroll-contain rounded-2xl border border-[#d6d3cd]/85 bg-white/88 p-1.5 shadow-[0_20px_44px_-16px_rgba(22,56,50,0.28)] ring-1 ring-white/80 backdrop-blur-md"
            >
              {opciones.map((opcion, indice) => {
                const seleccionada = opcion.valor === valor;
                const activa = indice === indiceActivo;

                return (
                  <button
                    key={`${opcion.valor}-${indice}`}
                    ref={(nodo) => {
                      opcionesRef.current[indice] = nodo;
                    }}
                    id={`${idBase}-op-${indice}`}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={seleccionada}
                    onMouseEnter={() => setIndiceActivo(indice)}
                    onMouseDown={(evento) => {
                      // Evita perder el foco del disparador antes de seleccionar
                      evento.preventDefault();
                    }}
                    onClick={() => seleccionarOpcion(opcion)}
                    className={combinarClases(
                      'flex min-h-[2.4rem] w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors duration-100',
                      seleccionada
                        ? 'bg-[#163832]/12 font-semibold text-[#163832]'
                        : activa
                          ? 'bg-[#f1ede4]/90 text-[#163832]'
                          : 'text-[#1c1917] hover:bg-[#f1ede4]/80'
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{opcion.etiqueta}</span>
                      {opcion.descripcion ? (
                        <span className="mt-0.5 block truncate text-[11px] font-normal text-[#57534e]">
                          {opcion.descripcion}
                        </span>
                      ) : null}
                    </span>
                    {seleccionada ? (
                      <Check className="h-4 w-4 shrink-0 text-[#163832]" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
