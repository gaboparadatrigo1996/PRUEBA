'use client';

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Images,
  Link2,
  Loader2,
  MessageSquareWarning,
  Plus,
  Save,
  Send,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';

import { ImagenPropiedad } from '@/componentes/ui/imagen-propiedad';
import { NotificacionEstado } from '@/componentes/ui/notificacion-estado';
import {
  SelectorEstilizado,
  type OpcionSelectorEstilizado,
} from '@/componentes/ui/selector-estilizado';
import { combinarClases } from '@/librerias/clases';
import {
  formatearFechaPublicacion,
  formatearPrecioBob,
  formatearPrecioUsd,
} from '@/librerias/formato';
import type {
  CategoriaDto,
  PropiedadGestionDto,
  RespuestaApi,
  VistaPreviaTipoCambioDto,
} from '@/tipos/dominio';
import { esquemaActualizarPropiedad, esquemaCrearPropiedad } from '@/validaciones/propiedades';

interface PropiedadesFormularioPropiedad {
  modo: 'crear' | 'editar';
  categorias: CategoriaDto[];
  tipoCambioInicial: VistaPreviaTipoCambioDto | null;
  propiedadInicial?: PropiedadGestionDto;
}

type NombreCampo =
  'titulo' | 'categoriaId' | 'ciudad' | 'zona' | 'precioUsd' | 'descripcion' | 'imagenPrincipal';

type ErroresFormulario = Partial<Record<NombreCampo, string>>;

interface DatosRespuestaSubida {
  url: string;
  nombreArchivo: string;
  tipoMime: string;
  tamanoBytes: number;
}

const REGEX_RUTA_LOCAL = /^\/api\/archivos\/.+\.(jpg|png|webp)$/i;

function esImagenPrevisualizable(valor: string): boolean {
  const limpio = valor.trim();
  if (!limpio) return false;
  if (REGEX_RUTA_LOCAL.test(limpio)) return true;
  try {
    return new URL(limpio).protocol === 'https:';
  } catch {
    return false;
  }
}

export function FormularioPropiedad({
  modo,
  categorias,
  tipoCambioInicial,
  propiedadInicial,
}: PropiedadesFormularioPropiedad) {
  const router = useRouter();
  const refFormulario = useRef<HTMLFormElement>(null);
  const refArchivo = useRef<HTMLInputElement>(null);
  const refArchivoGaleria = useRef<HTMLInputElement>(null);

  const imagenInicial = propiedadInicial?.imagenPrincipal ?? '';
  const modoImagenPorDefecto: 'archivo' | 'url' =
    imagenInicial && !imagenInicial.startsWith('/api/archivos/') ? 'url' : 'archivo';

  const [titulo, setTitulo] = useState(propiedadInicial?.titulo ?? '');
  const [categoriaId, setCategoriaId] = useState(propiedadInicial?.categoria.id ?? '');
  const [ciudad, setCiudad] = useState(propiedadInicial?.ciudad ?? '');
  const [zona, setZona] = useState(propiedadInicial?.zona ?? '');
  const [precioUsd, setPrecioUsd] = useState(
    propiedadInicial ? String(propiedadInicial.precioUsd) : ''
  );
  const [descripcion, setDescripcion] = useState(propiedadInicial?.descripcion ?? '');
  const [imagenPrincipal, setImagenPrincipal] = useState(imagenInicial);
  const [imagenesGaleria, setImagenesGaleria] = useState<string[]>(
    propiedadInicial?.imagenesGaleria ?? []
  );
  const [nuevaUrlGaleria, setNuevaUrlGaleria] = useState('');
  const [errorGaleria, setErrorGaleria] = useState<string | null>(null);
  const [subiendoGaleria, setSubiendoGaleria] = useState(false);
  const [modoImagen, setModoImagen] = useState<'archivo' | 'url'>(modoImagenPorDefecto);

  const [tipoCambio, setTipoCambio] = useState<VistaPreviaTipoCambioDto | null>(tipoCambioInicial);
  const [cargandoTipoCambio, setCargandoTipoCambio] = useState(tipoCambioInicial === null);

  const [tocados, setTocados] = useState<Partial<Record<NombreCampo, boolean>>>({});
  const [errores, setErrores] = useState<ErroresFormulario>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [errorSubida, setErrorSubida] = useState<string | null>(null);
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const opcionesCategorias = useMemo<OpcionSelectorEstilizado[]>(
    () => [
      { valor: '', etiqueta: 'Selecciona una categoría' },
      ...categorias.map((categoria) => ({
        valor: categoria.id,
        etiqueta: categoria.nombre,
      })),
    ],
    [categorias]
  );

  // Si no llegó tipo de cambio pre-cargado del servidor, consulta la ruta interna /api/tipo-cambio
  useEffect(() => {
    if (tipoCambio !== null) {
      return;
    }
    let cancelado = false;

    async function cargarTipoCambioInterno(): Promise<void> {
      try {
        const respuesta = await fetch('/api/tipo-cambio');
        const cuerpo = (await respuesta.json()) as RespuestaApi<VistaPreviaTipoCambioDto>;
        if (!cancelado && respuesta.ok && cuerpo.exito) {
          setTipoCambio(cuerpo.datos);
        }
      } catch {
        // Si falla la vista previa, el servidor igualmente validará al guardar.
      } finally {
        if (!cancelado) {
          setCargandoTipoCambio(false);
        }
      }
    }

    void cargarTipoCambioInterno();
    return () => {
      cancelado = true;
    };
  }, [tipoCambio]);

  const esquemaActivo = modo === 'crear' ? esquemaCrearPropiedad : esquemaActualizarPropiedad;

  function construirValoresActuales() {
    return {
      titulo,
      categoriaId,
      ciudad,
      zona,
      precioUsd: precioUsd.trim() === '' ? undefined : precioUsd,
      descripcion,
      imagenPrincipal: imagenPrincipal.trim() === '' ? null : imagenPrincipal.trim(),
      imagenesGaleria,
    };
  }

  function validarCampo(campo: NombreCampo, valoresPersonalizados?: Record<string, unknown>): void {
    const valores = valoresPersonalizados ?? construirValoresActuales();
    const resultado = esquemaActivo.safeParse(valores);

    if (resultado.success) {
      setErrores((previo) => ({ ...previo, [campo]: undefined }));
      return;
    }

    const problemaCampo = resultado.error.issues.find((problema) => problema.path[0] === campo);
    setErrores((previo) => ({
      ...previo,
      [campo]: problemaCampo?.message,
    }));
  }

  function marcarTocadoYValidar(campo: NombreCampo): void {
    setTocados((previo) => ({ ...previo, [campo]: true }));
    validarCampo(campo);
  }

  async function manejarSeleccionArchivo(evento: ChangeEvent<HTMLInputElement>): Promise<void> {
    const archivo = evento.target.files?.[0];
    if (!archivo) {
      return;
    }

    setErrorSubida(null);
    setErrores((previo) => ({ ...previo, imagenPrincipal: undefined }));

    if (archivo.size > 5 * 1024 * 1024) {
      setErrorSubida('La imagen supera el máximo permitido de 5 MB.');
      evento.target.value = '';
      return;
    }

    setSubiendoImagen(true);
    try {
      const formulario = new FormData();
      formulario.append('archivo', archivo);

      const respuesta = await fetch('/api/archivos/subir', {
        method: 'POST',
        body: formulario,
      });

      const cuerpo = (await respuesta.json()) as RespuestaApi<DatosRespuestaSubida>;
      if (!respuesta.ok || !cuerpo.exito) {
        setErrorSubida(
          !cuerpo.exito ? cuerpo.error.mensaje : 'No se pudo subir la imagen seleccionada.'
        );
        return;
      }

      setImagenPrincipal(cuerpo.datos.url);
      setTocados((previo) => ({ ...previo, imagenPrincipal: true }));
    } catch {
      setErrorSubida('No se pudo conectar con el servidor para subir la imagen.');
    } finally {
      setSubiendoImagen(false);
      evento.target.value = '';
    }
  }

  async function manejarSubidaGaleria(evento: ChangeEvent<HTMLInputElement>): Promise<void> {
    const archivo = evento.target.files?.[0];
    if (!archivo) {
      return;
    }

    setErrorGaleria(null);
    if (imagenesGaleria.length >= 6) {
      setErrorGaleria('Alcanzaste el máximo de 6 fotografías adicionales en la galería.');
      evento.target.value = '';
      return;
    }
    if (archivo.size > 5 * 1024 * 1024) {
      setErrorGaleria('La imagen supera el máximo permitido de 5 MB.');
      evento.target.value = '';
      return;
    }

    setSubiendoGaleria(true);
    try {
      const formulario = new FormData();
      formulario.append('archivo', archivo);
      const respuesta = await fetch('/api/archivos/subir', { method: 'POST', body: formulario });
      const cuerpo = (await respuesta.json()) as RespuestaApi<DatosRespuestaSubida>;

      if (!respuesta.ok || !cuerpo.exito) {
        setErrorGaleria(!cuerpo.exito ? cuerpo.error.mensaje : 'No se pudo subir la imagen.');
        return;
      }

      setImagenesGaleria((prev) =>
        prev.includes(cuerpo.datos.url) ? prev : [...prev, cuerpo.datos.url]
      );
    } catch {
      setErrorGaleria('Error de conexión al intentar subir la fotografía adicional.');
    } finally {
      setSubiendoGaleria(false);
      evento.target.value = '';
    }
  }

  function agregarUrlAGaleria(): void {
    setErrorGaleria(null);
    const limpia = nuevaUrlGaleria.trim();
    if (!limpia) {
      return;
    }
    if (imagenesGaleria.length >= 6) {
      setErrorGaleria('Alcanzaste el máximo de 6 fotografías adicionales en la galería.');
      return;
    }
    if (!esImagenPrevisualizable(limpia)) {
      setErrorGaleria('Ingresa una URL HTTPS válida para agregar a la galería.');
      return;
    }
    if (imagenesGaleria.includes(limpia) || limpia === imagenPrincipal.trim()) {
      setErrorGaleria('Esta fotografía ya forma parte de la propiedad.');
      return;
    }
    setImagenesGaleria((prev) => [...prev, limpia]);
    setNuevaUrlGaleria('');
  }

  function moverFotoGaleria(indice: number, direccion: -1 | 1): void {
    const destino = indice + direccion;
    if (destino < 0 || destino >= imagenesGaleria.length) {
      return;
    }
    setImagenesGaleria((prev) => {
      const copia = [...prev];
      const actual = copia[indice];
      const objetivo = copia[destino];
      if (actual === undefined || objetivo === undefined) {
        return prev;
      }
      copia[indice] = objetivo;
      copia[destino] = actual;
      return copia;
    });
  }

  function eliminarFotoGaleria(indice: number): void {
    setImagenesGaleria((prev) => prev.filter((_, i) => i !== indice));
  }

  async function guardarPropiedad(reenviarARevisionDespues: boolean): Promise<void> {
    if (guardando || subiendoImagen || subiendoGaleria) {
      return;
    }

    setErrorGeneral(null);
    setTocados({
      titulo: true,
      categoriaId: true,
      ciudad: true,
      zona: true,
      precioUsd: true,
      descripcion: true,
      imagenPrincipal: true,
    });

    const valores = construirValoresActuales();
    const validacion = esquemaActivo.safeParse(valores);

    if (!validacion.success) {
      const nuevosErrores: ErroresFormulario = {};
      let primerCampoInvalido: NombreCampo | null = null;

      for (const problema of validacion.error.issues) {
        const clave = problema.path[0] as NombreCampo | undefined;
        if (clave && !nuevosErrores[clave]) {
          nuevosErrores[clave] = problema.message;
          if (!primerCampoInvalido) {
            primerCampoInvalido = clave;
          }
        }
      }

      setErrores(nuevosErrores);

      if (primerCampoInvalido && refFormulario.current) {
        const elemento = refFormulario.current.querySelector<HTMLElement>(
          `[name="${primerCampoInvalido}"]`
        );
        elemento?.focus();
      }
      return;
    }

    setErrores({});
    setGuardando(true);

    try {
      const rutaApi =
        modo === 'crear' ? '/api/propiedades' : `/api/propiedades/${propiedadInicial?.id}`;
      const metodo = modo === 'crear' ? 'POST' : 'PUT';

      const respuesta = await fetch(rutaApi, {
        method: metodo,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validacion.data),
      });

      const cuerpo = (await respuesta.json()) as RespuestaApi<PropiedadGestionDto>;

      if (!respuesta.ok || !cuerpo.exito) {
        setErrorGeneral(!cuerpo.exito ? cuerpo.error.mensaje : 'No se pudo guardar la propiedad.');
        if (!cuerpo.exito && cuerpo.error.detalles) {
          const mapeados: ErroresFormulario = {};
          for (const [clave, mensajes] of Object.entries(cuerpo.error.detalles)) {
            if (mensajes[0]) {
              mapeados[clave as NombreCampo] = mensajes[0];
            }
          }
          setErrores(mapeados);
        }
        return;
      }

      if (reenviarARevisionDespues) {
        const respReenvio = await fetch(`/api/propiedades/${cuerpo.datos.id}/enviar-revision`, {
          method: 'POST',
        });
        const cuerpoReenvio = (await respReenvio.json()) as RespuestaApi<PropiedadGestionDto>;

        if (!respReenvio.ok || !cuerpoReenvio.exito) {
          setErrorGeneral(
            !cuerpoReenvio.exito
              ? `Cambios guardados, pero no se pudo enviar a revisión: ${cuerpoReenvio.error.mensaje}`
              : 'Los cambios se guardaron, pero ocurrió un error al enviar a revisión.'
          );
          return;
        }

        router.push('/panel/agente?aviso=enviada');
        router.refresh();
        return;
      }

      const avisoDestino =
        modo === 'crear'
          ? 'creada'
          : propiedadInicial?.estado === 'APROBADA'
            ? 'reeditada'
            : 'actualizada';
      router.push(`/panel/agente?aviso=${avisoDestino}`);
      router.refresh();
    } catch {
      setErrorGeneral('No se pudo conectar con el servidor. Intenta nuevamente.');
    } finally {
      setGuardando(false);
    }
  }

  function manejarSubmit(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault();
    void guardarPropiedad(false);
  }

  const precioNumerico = Number(precioUsd);
  const precioValidoParaPreview =
    precioUsd.trim() !== '' && Number.isFinite(precioNumerico) && precioNumerico > 0;
  const equivalenteBobEstimado =
    precioValidoParaPreview && tipoCambio
      ? Math.round(precioNumerico * tipoCambio.valorVenta * 100) / 100
      : null;

  const ultimaObservacion =
    propiedadInicial?.estado === 'DEVUELTA'
      ? propiedadInicial.revisiones.find((rev) => rev.decision === 'DEVUELTA')
      : undefined;

  const previsualizacionValida = esImagenPrevisualizable(imagenPrincipal);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/panel/agente"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534e] transition hover:text-[#163832]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver a mis propiedades</span>
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1c1917]">
            {modo === 'crear' ? 'Registrar nueva propiedad' : 'Editar propiedad'}
          </h1>
          <p className="mt-1 text-sm text-[#57534e]">
            {modo === 'crear'
              ? 'La propiedad se creará en estado Borrador y el servidor calculará su equivalente oficial en bolivianos.'
              : 'Actualiza los datos necesarios y envía la propiedad a revisión cuando esté lista.'}
          </p>
        </div>
      </div>

      {/* Aviso editorial cuando se edita una propiedad actualmente APROBADA */}
      {modo === 'editar' && propiedadInicial?.estado === 'APROBADA' ? (
        <section
          aria-label="Aviso de edición de propiedad publicada"
          className="rounded-2xl border border-[#fcd34d] bg-[#fffbeb] p-5 text-[#92400e] shadow-xs"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#b45309]" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold tracking-wider uppercase">
                Propiedad publicada actualmente en el portal
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[#78350f]">
                Por control editorial, al guardar cambios esta propiedad pasará a estado{' '}
                <strong>Borrador</strong> (retirándose temporalmente del portal público) hasta que
                un supervisor apruebe las modificaciones. También puedes usar{' '}
                <strong>Guardar y enviar a revisión</strong> para remitirla de inmediato.
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {/* Observaciones destacadas cuando la propiedad fue DEVUELTA */}
      {ultimaObservacion ? (
        <section
          aria-label="Observaciones del supervisor"
          className="rounded-2xl border-2 border-[#fdba74] bg-[#fff7ed] p-5 text-[#9a3412] shadow-xs"
        >
          <div className="flex items-start gap-3">
            <MessageSquareWarning
              className="mt-0.5 h-5 w-5 shrink-0 text-[#c2410c]"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-bold tracking-wider uppercase">
                Observaciones de supervisión pendientes de corregir
              </p>
              <p className="mt-1.5 text-sm leading-relaxed font-medium text-[#7c2d12]">
                {ultimaObservacion.observaciones}
              </p>
              <p className="mt-2 text-xs text-[#9a3412]">
                Revisado por <strong>{ultimaObservacion.supervisor.nombreCompleto}</strong> el{' '}
                {formatearFechaPublicacion(ultimaObservacion.creadoEn)}.
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {errorGeneral ? (
        <NotificacionEstado
          tipo="error"
          titulo="No se pudo completar la operación"
          mensaje={errorGeneral}
          onCerrar={() => setErrorGeneral(null)}
        />
      ) : null}

      <form
        ref={refFormulario}
        onSubmit={manejarSubmit}
        noValidate
        className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start"
      >
        {/* Columna izquierda: campos principales */}
        <div className="space-y-6 rounded-3xl border border-[#d6d3cd] bg-white p-6 shadow-xs sm:p-8 lg:col-span-8">
          <p className="text-xs text-[#57534e]">
            Los campos marcados con{' '}
            <span aria-hidden="true" className="font-bold text-[#9a4a1c]">
              *
            </span>{' '}
            son obligatorios.
          </p>

          {/* Título */}
          <div className="space-y-1.5">
            <label htmlFor="titulo" className="block text-sm font-semibold text-[#1c1917]">
              Título de la propiedad{' '}
              <span aria-hidden="true" className="text-[#9a4a1c]">
                *
              </span>
            </label>
            <input
              id="titulo"
              name="titulo"
              type="text"
              required
              maxLength={180}
              value={titulo}
              onChange={(evento) => {
                const valor = evento.target.value;
                setTitulo(valor);
                if (tocados.titulo) {
                  validarCampo('titulo', { ...construirValoresActuales(), titulo: valor });
                }
              }}
              onBlur={() => marcarTocadoYValidar('titulo')}
              aria-invalid={tocados.titulo && errores.titulo ? 'true' : 'false'}
              aria-describedby={tocados.titulo && errores.titulo ? 'error-titulo' : undefined}
              placeholder="Ej. Casa minimalista con jardín interior en Calacoto"
              className={combinarClases(
                'block w-full min-h-[2.875rem] rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1c1917] placeholder:text-[#78716c]',
                tocados.titulo && errores.titulo
                  ? 'border-[#b91c1c] bg-[#fef2f2]/40'
                  : 'border-[#78716c] hover:border-[#163832]'
              )}
            />
            {tocados.titulo && errores.titulo ? (
              <p id="error-titulo" className="flex items-center gap-1.5 text-sm text-[#b91c1c]">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Error: {errores.titulo}</span>
              </p>
            ) : null}
          </div>

          {/* Categoría y Precio USD */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="categoriaId" className="block text-sm font-semibold text-[#1c1917]">
                Categoría{' '}
                <span aria-hidden="true" className="text-[#9a4a1c]">
                  *
                </span>
              </label>
              <SelectorEstilizado
                id="categoriaId"
                name="categoriaId"
                requerido
                valor={categoriaId}
                alCambiar={(valor) => {
                  setCategoriaId(valor);
                  setTocados((previo) => ({ ...previo, categoriaId: true }));
                  validarCampo('categoriaId', {
                    ...construirValoresActuales(),
                    categoriaId: valor,
                  });
                }}
                alSalirFoco={() => marcarTocadoYValidar('categoriaId')}
                opciones={opcionesCategorias}
                placeholder="Selecciona una categoría"
                invalido={Boolean(tocados.categoriaId && errores.categoriaId)}
                ariaDescribedBy={
                  tocados.categoriaId && errores.categoriaId ? 'error-categoriaId' : undefined
                }
                claseDisparador="min-h-[2.875rem] bg-white py-2.5"
              />
              {tocados.categoriaId && errores.categoriaId ? (
                <p
                  id="error-categoriaId"
                  className="flex items-center gap-1.5 text-sm text-[#b91c1c]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Error: {errores.categoriaId}</span>
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="precioUsd" className="block text-sm font-semibold text-[#1c1917]">
                Precio en dólares (USD){' '}
                <span aria-hidden="true" className="text-[#9a4a1c]">
                  *
                </span>
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-[#57534e]">
                  USD
                </span>
                <input
                  id="precioUsd"
                  name="precioUsd"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="1"
                  required
                  value={precioUsd}
                  onChange={(evento) => {
                    const valor = evento.target.value;
                    setPrecioUsd(valor);
                    if (tocados.precioUsd) {
                      validarCampo('precioUsd', {
                        ...construirValoresActuales(),
                        precioUsd: valor.trim() === '' ? undefined : valor,
                      });
                    }
                  }}
                  onBlur={() => marcarTocadoYValidar('precioUsd')}
                  aria-invalid={tocados.precioUsd && errores.precioUsd ? 'true' : 'false'}
                  aria-describedby={
                    tocados.precioUsd && errores.precioUsd ? 'error-precioUsd' : undefined
                  }
                  placeholder="145000.00"
                  className={combinarClases(
                    'block w-full min-h-[2.875rem] rounded-xl border bg-white py-2.5 pr-3.5 pl-14 text-sm text-[#1c1917] tabular-nums placeholder:text-[#78716c]',
                    tocados.precioUsd && errores.precioUsd
                      ? 'border-[#b91c1c] bg-[#fef2f2]/40'
                      : 'border-[#78716c] hover:border-[#163832]'
                  )}
                />
              </div>
              {tocados.precioUsd && errores.precioUsd ? (
                <p
                  id="error-precioUsd"
                  className="flex items-center gap-1.5 text-sm text-[#b91c1c]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Error: {errores.precioUsd}</span>
                </p>
              ) : null}
            </div>
          </div>

          {/* Ubicación: Ciudad y Zona */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="ciudad" className="block text-sm font-semibold text-[#1c1917]">
                Ciudad{' '}
                <span aria-hidden="true" className="text-[#9a4a1c]">
                  *
                </span>
              </label>
              <input
                id="ciudad"
                name="ciudad"
                type="text"
                required
                maxLength={100}
                value={ciudad}
                onChange={(evento) => {
                  const valor = evento.target.value;
                  setCiudad(valor);
                  if (tocados.ciudad) {
                    validarCampo('ciudad', { ...construirValoresActuales(), ciudad: valor });
                  }
                }}
                onBlur={() => marcarTocadoYValidar('ciudad')}
                aria-invalid={tocados.ciudad && errores.ciudad ? 'true' : 'false'}
                aria-describedby={tocados.ciudad && errores.ciudad ? 'error-ciudad' : undefined}
                placeholder="Ej. La Paz, Santa Cruz de la Sierra, Cochabamba"
                className={combinarClases(
                  'block w-full min-h-[2.875rem] rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1c1917] placeholder:text-[#78716c]',
                  tocados.ciudad && errores.ciudad
                    ? 'border-[#b91c1c] bg-[#fef2f2]/40'
                    : 'border-[#78716c] hover:border-[#163832]'
                )}
              />
              {tocados.ciudad && errores.ciudad ? (
                <p id="error-ciudad" className="flex items-center gap-1.5 text-sm text-[#b91c1c]">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Error: {errores.ciudad}</span>
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="zona" className="block text-sm font-semibold text-[#1c1917]">
                Zona o barrio{' '}
                <span aria-hidden="true" className="text-[#9a4a1c]">
                  *
                </span>
              </label>
              <input
                id="zona"
                name="zona"
                type="text"
                required
                maxLength={120}
                value={zona}
                onChange={(evento) => {
                  const valor = evento.target.value;
                  setZona(valor);
                  if (tocados.zona) {
                    validarCampo('zona', { ...construirValoresActuales(), zona: valor });
                  }
                }}
                onBlur={() => marcarTocadoYValidar('zona')}
                aria-invalid={tocados.zona && errores.zona ? 'true' : 'false'}
                aria-describedby={tocados.zona && errores.zona ? 'error-zona' : undefined}
                placeholder="Ej. Calacoto, Equipetrol Norte, Cala Cala"
                className={combinarClases(
                  'block w-full min-h-[2.875rem] rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1c1917] placeholder:text-[#78716c]',
                  tocados.zona && errores.zona
                    ? 'border-[#b91c1c] bg-[#fef2f2]/40'
                    : 'border-[#78716c] hover:border-[#163832]'
                )}
              />
              {tocados.zona && errores.zona ? (
                <p id="error-zona" className="flex items-center gap-1.5 text-sm text-[#b91c1c]">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Error: {errores.zona}</span>
                </p>
              ) : null}
            </div>
          </div>

          {/* Imagen principal: archivo o URL */}
          <fieldset className="space-y-3 rounded-2xl border border-[#e7e2d9] bg-[#faf8f4] p-4 sm:p-5">
            <legend className="px-1 text-sm font-semibold text-[#1c1917]">
              Imagen principal (opcional)
            </legend>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setModoImagen('archivo')}
                aria-pressed={modoImagen === 'archivo'}
                className={combinarClases(
                  'inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition',
                  modoImagen === 'archivo'
                    ? 'border-[#163832] bg-[#163832] text-white'
                    : 'border-[#d6d3cd] bg-white text-[#44403c] hover:border-[#163832]'
                )}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Subir archivo</span>
              </button>
              <button
                type="button"
                onClick={() => setModoImagen('url')}
                aria-pressed={modoImagen === 'url'}
                className={combinarClases(
                  'inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition',
                  modoImagen === 'url'
                    ? 'border-[#163832] bg-[#163832] text-white'
                    : 'border-[#d6d3cd] bg-white text-[#44403c] hover:border-[#163832]'
                )}
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ingresar URL HTTPS</span>
              </button>

              {imagenPrincipal ? (
                <button
                  type="button"
                  onClick={() => {
                    setImagenPrincipal('');
                    setErrorSubida(null);
                    setErrores((previo) => ({ ...previo, imagenPrincipal: undefined }));
                  }}
                  className="ml-auto inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl border border-[#b91c1c]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#b91c1c] transition hover:bg-[#fef2f2]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Quitar imagen</span>
                </button>
              ) : null}
            </div>

            {modoImagen === 'archivo' ? (
              <div className="space-y-2">
                <input
                  ref={refArchivo}
                  id="archivo-imagen"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={manejarSeleccionArchivo}
                  disabled={subiendoImagen}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => refArchivo.current?.click()}
                  disabled={subiendoImagen}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#78716c] bg-white px-4 py-5 text-sm font-semibold text-[#163832] transition hover:border-[#163832] hover:bg-[#f1ede4] disabled:opacity-65"
                >
                  {subiendoImagen ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Subiendo y validando imagen...</span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="h-5 w-5 text-[#9a4a1c]" aria-hidden="true" />
                      <span>Seleccionar fotografía (JPG, PNG o WebP · máx. 5 MB)</span>
                    </>
                  )}
                </button>
                {errorSubida ? (
                  <p role="alert" className="flex items-center gap-1.5 text-sm text-[#b91c1c]">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Error: {errorSubida}</span>
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="space-y-1.5">
                <label
                  htmlFor="imagenPrincipal"
                  className="block text-xs font-semibold text-[#44403c]"
                >
                  URL pública de la fotografía (HTTPS)
                </label>
                <input
                  id="imagenPrincipal"
                  name="imagenPrincipal"
                  type="url"
                  value={imagenPrincipal}
                  onChange={(evento) => {
                    const valor = evento.target.value;
                    setImagenPrincipal(valor);
                    if (tocados.imagenPrincipal) {
                      validarCampo('imagenPrincipal', {
                        ...construirValoresActuales(),
                        imagenPrincipal: valor.trim() === '' ? null : valor.trim(),
                      });
                    }
                  }}
                  onBlur={() => marcarTocadoYValidar('imagenPrincipal')}
                  aria-invalid={
                    tocados.imagenPrincipal && errores.imagenPrincipal ? 'true' : 'false'
                  }
                  aria-describedby={
                    tocados.imagenPrincipal && errores.imagenPrincipal
                      ? 'error-imagenPrincipal'
                      : undefined
                  }
                  placeholder="https://images.unsplash.com/..."
                  className={combinarClases(
                    'block w-full min-h-[2.75rem] rounded-xl border bg-white px-3.5 py-2 text-sm text-[#1c1917] placeholder:text-[#78716c]',
                    tocados.imagenPrincipal && errores.imagenPrincipal
                      ? 'border-[#b91c1c] bg-[#fef2f2]/40'
                      : 'border-[#78716c] hover:border-[#163832]'
                  )}
                />
                {tocados.imagenPrincipal && errores.imagenPrincipal ? (
                  <p
                    id="error-imagenPrincipal"
                    className="flex items-center gap-1.5 text-sm text-[#b91c1c]"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Error: {errores.imagenPrincipal}</span>
                  </p>
                ) : null}
              </div>
            )}

            {/* Vista previa inmediata de la imagen */}
            <div className="overflow-hidden rounded-xl border border-[#d6d3cd] bg-white">
              <ImagenPropiedad
                src={previsualizacionValida ? imagenPrincipal.trim() : null}
                alt="Vista previa de la imagen principal de la propiedad"
                sizes="(max-width: 1024px) 100vw, 60vw"
                etiquetaSinImagen="Sin imagen principal seleccionada"
              />
            </div>

            {/* Galería adicional ordenable (hasta 6 fotos) */}
            <div className="space-y-3 border-t border-[#e7e2d9] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#44403c] uppercase">
                  <Images className="h-4 w-4 text-[#163832]" aria-hidden="true" />
                  <span>Galería adicional opcional ({imagenesGaleria.length} / 6)</span>
                </p>
                <div className="flex items-center gap-2">
                  <input
                    ref={refArchivoGaleria}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(evento) => void manejarSubidaGaleria(evento)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={subiendoGaleria || imagenesGaleria.length >= 6}
                    onClick={() => refArchivoGaleria.current?.click()}
                    className="inline-flex min-h-[2.25rem] items-center gap-1.5 rounded-xl border border-[#78716c] bg-white px-3 py-1.5 text-xs font-semibold text-[#1c1917] transition hover:border-[#163832] hover:bg-[#f1ede4] disabled:opacity-55"
                  >
                    {subiendoGaleria ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Subir foto</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="url"
                  aria-label="URL HTTPS de fotografía adicional"
                  value={nuevaUrlGaleria}
                  onChange={(e) => setNuevaUrlGaleria(e.target.value)}
                  disabled={imagenesGaleria.length >= 6}
                  placeholder="O pega una URL HTTPS adicional (ej. cocina, dormitorio, vista)..."
                  className="min-h-[2.45rem] flex-1 rounded-xl border border-[#78716c] bg-white px-3 py-1.5 text-xs text-[#1c1917] placeholder:text-[#78716c] disabled:opacity-60"
                />
                <button
                  type="button"
                  disabled={imagenesGaleria.length >= 6 || nuevaUrlGaleria.trim().length === 0}
                  onClick={agregarUrlAGaleria}
                  className="inline-flex min-h-[2.45rem] items-center justify-center gap-1.5 rounded-xl bg-[#163832] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0f2924] disabled:opacity-55"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Agregar URL</span>
                </button>
              </div>

              {errorGaleria ? (
                <p role="alert" className="text-xs font-medium text-[#b91c1c]">
                  {errorGaleria}
                </p>
              ) : null}

              {imagenesGaleria.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {imagenesGaleria.map((url, indice) => {
                    const esLocal = url.startsWith('/api/archivos/');
                    return (
                      <div
                        key={`${url}-${indice}`}
                        className="overflow-hidden rounded-xl border border-[#d6d3cd] bg-white"
                      >
                        <div className="relative aspect-[16/10] w-full bg-[#ebe6dc]">
                          <Image
                            src={url}
                            alt={`Fotografía adicional ${indice + 1}`}
                            fill
                            sizes="220px"
                            unoptimized={esLocal}
                            className="object-cover"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-1 border-t border-[#ece7de] px-2 py-1.5">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={indice === 0}
                              onClick={() => moverFotoGaleria(indice, -1)}
                              aria-label={`Mover fotografía ${indice + 1} a la izquierda`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#44403c] hover:bg-[#f1ede4] disabled:opacity-35"
                            >
                              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={indice === imagenesGaleria.length - 1}
                              onClick={() => moverFotoGaleria(indice, 1)}
                              aria-label={`Mover fotografía ${indice + 1} a la derecha`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#44403c] hover:bg-[#f1ede4] disabled:opacity-35"
                            >
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => eliminarFotoGaleria(indice)}
                            aria-label={`Quitar fotografía adicional ${indice + 1}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#b91c1c] hover:bg-[#fef2f2]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </fieldset>

          {/* Descripción completa */}
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="descripcion" className="block text-sm font-semibold text-[#1c1917]">
                Descripción completa{' '}
                <span aria-hidden="true" className="text-[#9a4a1c]">
                  *
                </span>
              </label>
              <span className="text-xs text-[#57534e] tabular-nums">
                {descripcion.trim().length} / 4000
              </span>
            </div>
            <textarea
              id="descripcion"
              name="descripcion"
              rows={6}
              required
              maxLength={4000}
              value={descripcion}
              onChange={(evento) => {
                const valor = evento.target.value;
                setDescripcion(valor);
                if (tocados.descripcion) {
                  validarCampo('descripcion', {
                    ...construirValoresActuales(),
                    descripcion: valor,
                  });
                }
              }}
              onBlur={() => marcarTocadoYValidar('descripcion')}
              aria-invalid={tocados.descripcion && errores.descripcion ? 'true' : 'false'}
              aria-describedby={
                tocados.descripcion && errores.descripcion ? 'error-descripcion' : undefined
              }
              placeholder="Detalla superficie en m², cantidad de ambientes, servicios básicos, parqueo, orientación y referencias de ubicación..."
              className={combinarClases(
                'block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#1c1917] placeholder:text-[#78716c]',
                tocados.descripcion && errores.descripcion
                  ? 'border-[#b91c1c] bg-[#fef2f2]/40'
                  : 'border-[#78716c] hover:border-[#163832]'
              )}
            />
            {tocados.descripcion && errores.descripcion ? (
              <p
                id="error-descripcion"
                className="flex items-center gap-1.5 text-sm text-[#b91c1c]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Error: {errores.descripcion}</span>
              </p>
            ) : null}
          </div>
        </div>

        {/* Columna derecha: vista previa del tipo de cambio y acciones */}
        <aside className="space-y-5 lg:sticky lg:top-32 lg:col-span-4">
          <section
            aria-label="Vista previa de conversión a bolivianos"
            className="rounded-3xl border border-[#d6d3cd] bg-white p-6 shadow-xs"
          >
            <p className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#9a4a1c] uppercase">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
              <span>Cálculo oficial en bolivianos</span>
            </p>

            <div className="mt-4 rounded-2xl border border-[#e7e2d9] bg-[#faf8f4] p-4">
              <p className="text-xs text-[#57534e]">Precio ingresado (USD)</p>
              <p className="mt-0.5 font-serif text-2xl font-bold text-[#163832] tabular-nums">
                {precioValidoParaPreview ? formatearPrecioUsd(precioNumerico) : 'USD 0,00'}
              </p>

              <div className="mt-3 border-t border-[#e7e2d9] pt-3">
                <p className="text-xs text-[#57534e]">Equivalente estimado (BOB)</p>
                {cargandoTipoCambio ? (
                  <p className="mt-1 flex items-center gap-2 text-sm text-[#57534e]">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Consultando BCB...</span>
                  </p>
                ) : equivalenteBobEstimado !== null ? (
                  <p className="mt-0.5 text-2xl font-bold text-[#9a4a1c] tabular-nums">
                    {formatearPrecioBob(equivalenteBobEstimado)}
                  </p>
                ) : (
                  <p className="mt-0.5 text-lg font-semibold text-[#78716c]">
                    Ingresa un precio en USD
                  </p>
                )}
              </div>
            </div>

            {tipoCambio ? (
              <div className="mt-4 space-y-1.5 text-xs text-[#57534e]">
                <p>
                  Cotización oficial BCB:{' '}
                  <strong className="font-semibold text-[#1c1917] tabular-nums">
                    1 USD = Bs {tipoCambio.valorVenta.toFixed(4)}
                  </strong>
                </p>
                <p>
                  Referencia: {formatearFechaPublicacion(tipoCambio.fechaReferencia)} ·{' '}
                  {tipoCambio.fuente}
                </p>
                {tipoCambio.aviso ? (
                  <p className="rounded-lg bg-[#fff7ed] p-2 text-[#9a3412]">{tipoCambio.aviso}</p>
                ) : null}
              </div>
            ) : null}

            <p className="mt-4 border-t border-[#ece7de] pt-3 text-xs leading-relaxed text-[#57534e]">
              {modo === 'crear'
                ? 'Al guardar, el servidor consultará el tipo de cambio oficial del BCB y registrará el cálculo exacto en base de datos.'
                : 'Si modificas el precio en USD, el servidor consultará el tipo de cambio oficial vigente para recalcular el monto en bolivianos.'}
            </p>
          </section>

          <div className="space-y-2.5 rounded-3xl border border-[#d6d3cd] bg-white p-5 shadow-xs">
            <button
              type="submit"
              disabled={guardando || subiendoImagen}
              className="inline-flex w-full min-h-[3rem] items-center justify-center gap-2 rounded-xl bg-[#163832] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0f2924] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {guardando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Guardando cambios...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>{modo === 'crear' ? 'Guardar borrador' : 'Guardar cambios'}</span>
                </>
              )}
            </button>

            {modo === 'editar' &&
            (propiedadInicial?.estado === 'DEVUELTA' || propiedadInicial?.estado === 'APROBADA') ? (
              <button
                type="button"
                disabled={guardando || subiendoImagen}
                onClick={() => void guardarPropiedad(true)}
                className="inline-flex w-full min-h-[2.875rem] items-center justify-center gap-2 rounded-xl border border-[#9a4a1c] bg-[#fef3eb] px-5 py-2.5 text-sm font-semibold text-[#9a4a1c] transition hover:bg-[#fde6d5] disabled:cursor-not-allowed disabled:opacity-70"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>
                  {propiedadInicial.estado === 'APROBADA'
                    ? 'Guardar y enviar a revisión'
                    : 'Guardar y reenviar a revisión'}
                </span>
              </button>
            ) : null}

            <Link
              href="/panel/agente"
              className="inline-flex w-full min-h-[2.625rem] items-center justify-center rounded-xl border border-[#d6d3cd] bg-white px-4 py-2 text-sm font-semibold text-[#44403c] transition hover:bg-[#f1ede4]"
            >
              Cancelar
            </Link>
          </div>
        </aside>
      </form>
    </div>
  );
}
